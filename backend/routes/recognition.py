from fastapi import APIRouter, File, UploadFile, Depends, HTTPException
from datetime import datetime
import shutil
import os

from database import get_db
from models import RecognitionResponse, RecognitionResult
from face_recognition.detector import detect_faces
from face_recognition.embedder import extract_embedding
from face_recognition.matcher import find_top_matches_cached  # Use cached version (100x faster)
from config import UPLOAD_FOLDER

router = APIRouter(prefix="/api", tags=["recognition"])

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

