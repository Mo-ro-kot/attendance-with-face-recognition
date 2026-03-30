from fastapi import APIRouter, File, UploadFile, Depends, HTTPException, Form
from datetime import datetime, time, timedelta
import shutil
import os

from database import get_db
from models import RecognitionResponse, RecognitionResult
from face_recognition.detector import detect_faces
from face_recognition.embedder import extract_embedding
from face_recognition.matcher import find_top_matches_cached, init_embedding_cache  # Use cached version (100x faster)
from config import UPLOAD_FOLDER

router = APIRouter(prefix="/api", tags=["recognition"])

# Global cache for class rosters (student_id -> class_id)
class_rosters = {}  # {class_id: {student_id, student_id, ...}}

def cache_class_roster(db, class_id):
    """Cache which students belong to a class."""
    global class_rosters
    if class_id not in class_rosters:
        try:
            response = db.table("students").select("id").eq("class_id", class_id).execute()
            class_rosters[class_id] = {row['id'] for row in (response.data or [])}
        except:
            class_rosters[class_id] = set()
    return class_rosters[class_id]

@router.post("/recognize/image", response_model=RecognitionResponse)
async def recognize_from_image(
    image_file: UploadFile = File(...),
    db = Depends(get_db)
):
    """
    Recognize faces from uploaded image.
    Returns matched users with confidence scores.
    """
    
    temp_path = f"temp_{image_file.filename}"
    try:
        # Save and detect faces
        with open(temp_path, "wb") as f:
            shutil.copyfileobj(image_file.file, f)
        
        faces, image = detect_faces(temp_path)
        
        if len(faces) == 0:
            return RecognitionResponse(faces_detected=0, matches=[])
        
        # Find matches for each face using cached embeddings (100x faster)
        all_matches = []
        for face in faces:
            embedding = extract_embedding(face)
            matches = find_top_matches_cached(embedding, top_k=3)
            all_matches.extend(matches)
        
        # Remove duplicates, keep highest confidence
        unique_matches = {}
        for match in all_matches:
            user_id = match['user_id']
            if user_id not in unique_matches or match['confidence'] > unique_matches[user_id]['confidence']:
                unique_matches[user_id] = match
        
        matches = [RecognitionResult(**m) for m in unique_matches.values()]
        
        return RecognitionResponse(
            faces_detected=len(faces),
            matches=matches
        )
    
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

@router.post("/recognize/video", response_model=RecognitionResponse)
async def recognize_from_frame(
    image_file: UploadFile = File(...),
    db = Depends(get_db)
):
    """
    Recognize from video frame (same as image, but optimized for streaming).
    Client sends frames captured via getUserMedia/Canvas.
    """
    # Same logic as image recognition
    return await recognize_from_image(image_file, db)

@router.post("/recognize/attendance")
async def mark_attendance_by_face(
    file: UploadFile = File(...),
    class_id: int = Form(...),
    db = Depends(get_db)
):
    """
    Mark attendance for a student using face recognition.
    Automatically determines Present/Late/Absent based on class schedule.
    """
    temp_path = f"temp_{file.filename}"
    try:
        # DON'T reload cache on every request - it's already loaded at startup
        # Only use: init_embedding_cache(db) once at app startup in main.py
        
        # Save and detect faces
        with open(temp_path, "wb") as f:
            shutil.copyfileobj(file.file, f)
        
        faces, image = detect_faces(temp_path)
        
        if len(faces) == 0:
            raise HTTPException(status_code=400, detail="No face detected in image")
        
        # Get best face match
        best_match = None
        best_face_bbox = None
        student_record = None
        
        for face in faces:
            embedding = extract_embedding(face)
            matches = find_top_matches_cached(embedding, top_k=1)
            
            if matches:
                match = matches[0]
                student_id = match['student_id']
                student_name = match['student_name']
                
                # Check if student is in this class (using cached roster - no DB hit!)
                class_roster = cache_class_roster(db, class_id)
                if student_id in class_roster:
                    best_match = {
                        'student_id': student_id,
                        'student_name': student_name,
                        'confidence': match['confidence']
                    }
                    # Store bounding box (InsightFace format: [x1, y1, x2, y2])
                    if hasattr(face, 'bbox'):
                        best_face_bbox = face.bbox.tolist() if hasattr(face.bbox, 'tolist') else list(face.bbox)
                    break
        
        if not best_match:
            raise HTTPException(status_code=404, detail="Face not recognized or student not in this class")
        
        # Check if student already checked in today
        today = datetime.now().date().isoformat()
        existing_record = db.table("attendance_records").select("id, status").eq(
            "student_id", best_match['student_id']
        ).eq("class_id", class_id).eq("check_date", today).execute()
        
        if existing_record.data:
            # Already checked in today
            existing_status = existing_record.data[0]['status']
            raise HTTPException(
                status_code=409,
                detail=f"⏹️ {best_match['student_name']} already checked in today as {existing_status.upper()}"
            )
        
        # Get class schedule to determine Present/Late/Absent
        schedule_response = db.table("class_schedules").select(
            "start_time, close_time, present_until_min, late_until_min"
        ).eq("class_id", class_id).execute()
        
        if not schedule_response.data:
            raise HTTPException(status_code=404, detail="Class schedule not found")
        
        schedule = schedule_response.data[0]
        
        # Determine attendance status based on current time
        current_time = datetime.now().time()
        
        # Parse times
        start_time_str = schedule['start_time']
        if isinstance(start_time_str, str):
            start_time = datetime.strptime(start_time_str.split('.')[0], "%H:%M:%S").time() if '.' in start_time_str else datetime.strptime(start_time_str, "%H:%M:%S").time()
        else:
            start_time = start_time_str
        
        # Calculate deadlines based on grace periods
        start_dt = datetime.combine(datetime.today(), start_time)
        present_deadline_dt = start_dt + timedelta(minutes=schedule['present_until_min'])
        late_deadline_dt = start_dt + timedelta(minutes=schedule['late_until_min'])
        
        current_dt = datetime.combine(datetime.today(), current_time)
        
        if current_dt <= present_deadline_dt:
            status = "present"
        elif current_dt <= late_deadline_dt:
            status = "late"
        else:
            status = "absent"
        
        # Record attendance
        attendance_data = {
            "student_id": best_match['student_id'],
            "class_id": class_id,
            "check_date": datetime.now().date().isoformat(),
            "check_in_time": current_time.isoformat(),
            "status": status,
            "confidence": best_match['confidence']
        }
        
        db.table("attendance_records").insert(attendance_data).execute()
        
        return {
            "success": True,
            "student_name": best_match['student_name'],
            "student_id": best_match['student_id'],
            "status": status,
            "confidence": round(best_match['confidence'], 3),
            "time": current_time.isoformat(),
            "face_bbox": best_face_bbox,  # [x1, y1, x2, y2] in original image coordinates
            "message": f"✅ {best_match['student_name']} marked as {status.upper()}"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing attendance: {str(e)}")
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

