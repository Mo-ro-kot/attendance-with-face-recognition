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
    enrollment_date: Optional[datetime] = None
    created_at: Optional[datetime] = None
    
    @field_validator('enrollment_date', 'created_at', mode='before')
    def parse_dates(cls, v):
        return parse_datetime(v)
    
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
    detected_time: Optional[datetime] = None
    confidence: float
    
    @field_validator('detected_time', mode='before')
    def parse_date(cls, v):
        return parse_datetime(v)
    
    class Config:
        from_attributes = True
