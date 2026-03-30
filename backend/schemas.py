from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List

# User schemas
class UserCreate(BaseModel):
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None

class UserResponse(BaseModel):
    id: int
    name: str
    email: Optional[str]
    phone: Optional[str]
    enrollment_date: datetime
    created_at: datetime
    
    class Config:
        from_attributes = True

# Recognition schemas
class RecognitionResult(BaseModel):
    user_id: int
    user_name: str
    confidence: float  # 0-1

class RecognitionResponse(BaseModel):
    faces_detected: int
    matches: List[RecognitionResult]

# Attendance schemas
class AttendanceLogResponse(BaseModel):
    id: int
    user_id: int
    user_name: str
    detected_time: datetime
    confidence: float
    
    class Config:
        from_attributes = True
