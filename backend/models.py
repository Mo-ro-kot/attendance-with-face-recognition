from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List

# User schema
class UserCreate(BaseModel):
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None

class UserResponse(BaseModel):
    id: int
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    enrollment_date: datetime
    created_at: datetime

# Face Embedding schema
class FaceEmbeddingCreate(BaseModel):
    user_id: int
    embedding: List[float]  # 512-dim ArcFace vector
    image_path: str

class FaceEmbeddingResponse(BaseModel):
    id: int
    user_id: int
    embedding: List[float]
    captured_date: datetime
    image_path: str

# Attendance Log schema
class AttendanceLogCreate(BaseModel):
    user_id: int
    confidence: float  # 0-1 cosine similarity
    image_path: str

class AttendanceLogResponse(BaseModel):
    id: int
    user_id: int
    detected_time: datetime
    confidence: float
    image_path: str

# Enrollment Image schema
class EnrollmentImageCreate(BaseModel):
    user_id: int
    image_path: str

class EnrollmentImageResponse(BaseModel):
    id: int
    user_id: int
    image_path: str
    uploaded_at: datetime

# Recognition response schemas
class RecognitionResult(BaseModel):
    user_id: int
    user_name: str
    confidence: float

class RecognitionResponse(BaseModel):
    faces_detected: int
    matches: List[RecognitionResult]
