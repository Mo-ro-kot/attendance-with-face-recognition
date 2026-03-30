from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel
import os
import shutil
import json
import numpy as np

from database import get_db
from face_recognition.detector import detect_faces
from face_recognition.embedder import extract_embedding

router = APIRouter(prefix="/api", tags=["students"])

# Ensure uploads directory exists
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

def parse_datetime(dt_string):
    """Parse datetime string from Supabase, handling microseconds and various formats."""
    if not dt_string:
        return None
    if isinstance(dt_string, datetime):
        return dt_string
    
    try:
        # Try parsing as-is first (ISO format with Z)
        if isinstance(dt_string, str):
            dt_string = dt_string.strip()
            # Remove 'Z' and replace with +00:00 if present
            if dt_string.endswith('Z'):
                dt_string = dt_string[:-1] + '+00:00'
            
            # Try with timezone
            try:
                return datetime.fromisoformat(dt_string)
            except:
                pass
            
            # Try stripping microseconds
            if '.' in dt_string:
                base_time = dt_string.split('.')[0]
                # Check if there's timezone info after the dot
                if '+' in dt_string or dt_string.count('-') > 2:  # Has timezone
                    tz_part = dt_string.split('.')[1]
                    if '+' in tz_part:
                        tz_part = '+' + tz_part.split('+')[1]
                        return datetime.fromisoformat(base_time + tz_part)
                    elif tz_part.count('-') > 0:
                        tz_part = '-' + tz_part.split('-')[-1]
                        return datetime.fromisoformat(base_time + tz_part)
                return datetime.fromisoformat(base_time)
            
            # Try as-is without modification
            return datetime.fromisoformat(dt_string)
    except Exception as e:
        print(f"[WARNING] Could not parse datetime '{dt_string}': {e}")
        return None

class StudentCreate(BaseModel):
    student_id: str
    student_name: str
    class_id: int

class StudentResponse(BaseModel):
    id: int
    student_id: str
    student_name: str
    class_id: int
    class_name: str
    face_image: Optional[str] = None
    enrolled_date: Optional[datetime] = None

@router.get("/students")
async def list_students(
    class_id: Optional[int] = None,
    db = Depends(get_db)
):
    """Get all students or filter by class."""
    try:
        query = db.table("students").select(
            "id, student_id, student_name, class_id, face_image, enrolled_date, classes(class_name)"
        )
        
        if class_id:
            query = query.eq("class_id", class_id)
        
        response = query.order("enrolled_date", desc=True).execute()
        
        students = []
        for student in (response.data or []):
            class_name = ""
            if isinstance(student.get('classes'), list) and student['classes']:
                class_name = student['classes'][0].get('class_name', '')
            elif isinstance(student.get('classes'), dict):
                class_name = student['classes'].get('class_name', '')
            
            # Safely parse enrolled_date
            enrolled_dt = None
            try:
                enrolled_dt = parse_datetime(student.get('enrolled_date'))
            except Exception as e:
                print(f"[WARNING] Failed to parse enrolled_date: {e}")
                enrolled_dt = None
            
            students.append(
                StudentResponse(
                    id=student['id'],
                    student_id=student['student_id'],
                    student_name=student['student_name'],
                    class_id=student['class_id'],
                    class_name=class_name,
                    face_image=student.get('face_image'),
                    enrolled_date=enrolled_dt
                )
            )
        return students
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/students")
async def create_student(
    student_id: str = Form(...),
    student_name: str = Form(...),
    class_id: int = Form(...),
    face_image: UploadFile = File(None),
    db = Depends(get_db)
):
    """Create a new student with face embedding extraction."""
    temp_path = None
    try:
        # Check if class exists
        class_check = db.table("classes").select("class_name").eq("id", class_id).execute()
        if not class_check.data:
            raise HTTPException(status_code=404, detail="Class not found")
        
        # Check if student_id already exists
        existing = db.table("students").select("id").eq("student_id", student_id).execute()
        if existing.data:
            raise HTTPException(status_code=400, detail="Student ID already exists")
        
        # Create student record first (before embedding processing)
        student_response = db.table("students").insert({
            "student_id": student_id,
            "student_name": student_name,
            "class_id": class_id,
            "face_image": None  # Will update after processing
        }).execute()
        
        if not student_response.data:
            raise HTTPException(status_code=400, detail="Failed to create student")
        
        student_record = student_response.data[0]
        student_db_id = student_record['id']
        
        # Save face image if provided
        face_image_path = None
        if face_image:
            # Create unique filename
            filename = f"{student_id}_{datetime.now().timestamp()}.jpg"
            face_image_path = os.path.join(UPLOAD_DIR, filename)
            
            # Save file
            with open(face_image_path, "wb") as buffer:
                shutil.copyfileobj(face_image.file, buffer)
            
            # Extract embedding from face
            try:
                temp_path = f"temp_{student_id}.jpg"
                shutil.copy(face_image_path, temp_path)
                
                faces, image = detect_faces(temp_path)
                
                if len(faces) == 0:
                    raise HTTPException(status_code=400, detail="No face detected in student image")
                
                if len(faces) > 1:
                    raise HTTPException(status_code=400, detail="Multiple faces detected. Please provide image with single face")
                
                # Extract embedding from first face
                embedding = extract_embedding(faces[0])
                
                # Store embedding directly in face_embeddings table with student_id
                embedding_data = {
                    "student_id": student_db_id,
                    "embedding": embedding.tolist(),  # Store as list of floats
                    "image_path": face_image_path,
                    "captured_date": datetime.utcnow().isoformat()
                }
                
                db.table("face_embeddings").insert(embedding_data).execute()
                
            except HTTPException:
                raise
            except Exception as e:
                raise HTTPException(status_code=500, detail=f"Face processing error: {str(e)}")
            finally:
                if temp_path and os.path.exists(temp_path):
                    os.remove(temp_path)
            
            # Update student record with face image path
            db.table("students").update({"face_image": face_image_path}).eq("id", student_db_id).execute()
        
        # Safely parse enrolled_date
        enrolled_dt = None
        try:
            enrolled_dt = parse_datetime(student_record.get('enrolled_date'))
        except Exception as e:
            print(f"[WARNING] Failed to parse enrolled_date during creation: {e}")
            enrolled_dt = None
        
        return StudentResponse(
            id=student_record['id'],
            student_id=student_record['student_id'],
            student_name=student_record['student_name'],
            class_id=student_record['class_id'],
            class_name=class_check.data[0]['class_name'],
            face_image=face_image_path,
            enrolled_date=enrolled_dt
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)

@router.delete("/students/{student_id}")
async def delete_student(
    student_id: int,
    db = Depends(get_db)
):
    """Delete a student."""
    try:
        # Get student to find face image
        student = db.table("students").select("id, face_image").eq("id", student_id).execute()
        
        if not student.data:
            raise HTTPException(status_code=404, detail="Student not found")
        
        # Delete face image file if exists
        if student.data[0]["face_image"]:
            try:
                os.remove(student.data[0]["face_image"])
            except:
                pass  # Ignore if file doesn't exist
        
        # Delete student record by numeric id
        db.table("students").delete().eq("id", student_id).execute()
        
        return {"status": "deleted", "student_id": student_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
