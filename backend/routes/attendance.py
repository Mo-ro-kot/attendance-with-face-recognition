from fastapi import APIRouter, Depends, Query
from datetime import datetime, date, timedelta
from typing import List, Optional
from pydantic import BaseModel

from database import get_db
from schemas import AttendanceLogResponse

router = APIRouter(prefix="/api", tags=["attendance"])

def parse_datetime(dt_string):
    """Parse datetime string from Supabase, handling microseconds."""
    if not dt_string:
        return None
    if isinstance(dt_string, datetime):
        return dt_string
    try:
        return datetime.fromisoformat(dt_string.replace('Z', '+00:00'))
    except:
        try:
            return datetime.fromisoformat(dt_string.split('.')[0])
        except:
            return None

# Request body schema
class AttendanceRequest(BaseModel):
    user_id: int
    confidence: float
    image_path: Optional[str] = None

@router.post("/attendance")
async def log_attendance(
    request: AttendanceRequest,
    db = Depends(get_db)
):
    """Log attendance for recognized user."""
    
    # Check user exists
    user_response = db.table("users").select("id").eq("id", request.user_id).execute()
    if not user_response.data:
        return {"error": "User not found"}
    
    # Create attendance log
    log_data = {
        "user_id": request.user_id,
        "confidence": request.confidence,
        "image_path": request.image_path,
        "detected_time": datetime.utcnow().isoformat()
    }
    
    db.table("attendance_logs").insert(log_data).execute()
    
    return {"status": "logged", "user_id": request.user_id}

@router.get("/attendance", response_model=List[AttendanceLogResponse])
async def get_attendance(
    user_id: int = Query(None),
    date_from: str = Query(None),
    date_to: str = Query(None),
    db = Depends(get_db)
):
    """
    Get attendance logs with optional filters.
    
    Query params:
        user_id: Filter by specific user
        date_from: Start date (YYYY-MM-DD)
        date_to: End date (YYYY-MM-DD)
    """
    
    # Get all attendance logs
    response = db.table("attendance_logs").select("id, user_id, detected_time, confidence, image_path").execute()
    
    if not response.data:
        return []
    
    logs = response.data
    
    # Apply filters
    if user_id:
        logs = [log for log in logs if log['user_id'] == user_id]
    
    if date_from:
        date_from_dt = datetime.fromisoformat(date_from)
        logs = [log for log in logs if datetime.fromisoformat(log['detected_time']) >= date_from_dt]
    
    if date_to:
        date_to_dt = datetime.fromisoformat(date_to)
        logs = [log for log in logs if datetime.fromisoformat(log['detected_time']) <= date_to_dt]
    
    # Sort by detected_time descending
    logs.sort(key=lambda x: x['detected_time'], reverse=True)
    
    # Get user names
    result = []
    for log in logs:
        user_resp = db.table("users").select("name").eq("id", log['user_id']).execute()
        if user_resp.data:
            user_name = user_resp.data[0]['name']
            result.append(
                AttendanceLogResponse(
                    id=log['id'],
                    user_id=log['user_id'],
                    user_name=user_name,
                    detected_time=parse_datetime(log['detected_time']),
                    confidence=log['confidence']
                )
            )
    
    return result

