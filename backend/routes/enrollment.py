from fastapi import APIRouter, File, UploadFile, Form, Depends, HTTPException
from datetime import datetime
import os
import shutil
import json

from database import get_db
from models import UserResponse
from face_recognition.detector import detect_faces
from face_recognition.embedder import extract_embedding
from config import UPLOAD_FOLDER

router = APIRouter(prefix="/api", tags=["enrollment"])

@router.post("/enroll", response_model=UserResponse)
async def enroll_user(
    name: str = Form(...),
    email: str = Form(None),
    phone: str = Form(None),
    image_file: UploadFile = File(...),
    db = Depends(get_db)
):
    """
    Enroll a new user with face image.
    Extracts face embedding and stores in Supabase.
    """
    
    # Save uploaded image temporarily
    temp_path = f"temp_{image_file.filename}"
    try:
        with open(temp_path, "wb") as f:
            shutil.copyfileobj(image_file.file, f)
        
        # Detect faces
        faces, image = detect_faces(temp_path)
        
        if len(faces) == 0:
            raise HTTPException(status_code=400, detail="No face detected in image")
        
        if len(faces) > 1:
            raise HTTPException(status_code=400, detail="Multiple faces detected. Please provide image with single face")
        
        # Extract embedding from first face
        face = faces[0]
        embedding = extract_embedding(face)
        
        # Create user in Supabase
        user_data = {
            "name": name,
            "email": email,
            "phone": phone,
            "enrollment_date": datetime.utcnow().isoformat(),
            "created_at": datetime.utcnow().isoformat()
        }
        
        response = db.table("users").insert(user_data).execute()
        
        if not response.data:
            raise HTTPException(status_code=500, detail="Failed to create user")
        
        user_id = response.data[0]["id"]
        
        # Create permanent image path
        os.makedirs(UPLOAD_FOLDER, exist_ok=True)
        permanent_path = os.path.join(UPLOAD_FOLDER, f"user_{user_id}_enrollment.jpg")
        shutil.move(temp_path, permanent_path)
        
        # Store embedding in Supabase
        embedding_data = {
            "user_id": user_id,
            "embedding": json.dumps(embedding.tolist()),  # Serialize as JSON string
            "image_path": permanent_path,
            "captured_date": datetime.utcnow().isoformat()
        }
        
        db.table("face_embeddings").insert(embedding_data).execute()
        
        # Store enrollment image reference
        image_data = {
            "user_id": user_id,
            "image_path": permanent_path,
            "uploaded_at": datetime.utcnow().isoformat()
        }
        
        db.table("enrollment_images").insert(image_data).execute()
        
        # Return enrolled user
        return UserResponse(
            id=user_id,
            name=name,
            email=email,
            phone=phone,
            enrollment_date=datetime.utcnow(),
            created_at=datetime.utcnow()
        )
    
    finally:
        # Clean up temp file
        if os.path.exists(temp_path):
            os.remove(temp_path)
