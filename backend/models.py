from pydantic import BaseModel, field_validator
from datetime import datetime
from typing import Optional, List

def parse_datetime(dt_value):
    """Parse datetime from various formats."""
    if not dt_value:
        return None
    if isinstance(dt_value, datetime):
        return dt_value
    if isinstance(dt_value, str):
        try:
            return datetime.fromisoformat(dt_value.replace('Z', '+00:00'))
        except:
            try:
                return datetime.fromisoformat(dt_value.split('.')[0])
            except:
                return None
    return dt_value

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
    enrollment_date: Optional[datetime] = None
    created_at: Optional[datetime] = None
    
    @field_validator('enrollment_date', 'created_at', mode='before')
    def parse_dates(cls, v):
        return parse_datetime(v)

# Face Embedding schema
class FaceEmbeddingCreate(BaseModel):
    user_id: int
    embedding: List[float]  # 512-dim ArcFace vector
    image_path: str

class FaceEmbeddingResponse(BaseModel):
    id: int
    user_id: int
    embedding: List[float]
    captured_date: Optional[datetime] = None
    image_path: str
    
    @field_validator('captured_date', mode='before')
    def parse_date(cls, v):
        return parse_datetime(v)

# Attendance Log schema
class AttendanceLogCreate(BaseModel):
    user_id: int
    confidence: float  # 0-1 cosine similarity
    image_path: str

class AttendanceLogResponse(BaseModel):
    id: int
    user_id: int
    detected_time: Optional[datetime] = None
    confidence: float
    image_path: Optional[str] = None
    
    @field_validator('detected_time', mode='before')
    def parse_date(cls, v):
        return parse_datetime(v)

# Enrollment Image schema
class EnrollmentImageCreate(BaseModel):
    user_id: int
    image_path: str

class EnrollmentImageResponse(BaseModel):
    id: int
    user_id: int
    image_path: str
    uploaded_at: Optional[datetime] = None
    
    @field_validator('uploaded_at', mode='before')
    def parse_date(cls, v):
        return parse_datetime(v)

# Recognition response schemas
class RecognitionResult(BaseModel):
    student_id: int
    student_name: str
    confidence: float

class RecognitionResponse(BaseModel):
    faces_detected: int
    matches: List[RecognitionResult]
