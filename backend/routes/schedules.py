from fastapi import APIRouter, Depends, HTTPException
from typing import List, Optional
from datetime import datetime, time
from pydantic import BaseModel

from database import get_db

router = APIRouter(prefix="/api", tags=["schedules"])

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

class ScheduleCreate(BaseModel):
    class_id: int
    start_time: str = "09:00:00"
    close_time: str = "17:00:00"
    present_until_min: int = 5
    late_until_min: int = 30

class ScheduleResponse(BaseModel):
    id: int
    class_id: int
    start_time: str
    close_time: str
    present_until_min: int
    late_until_min: int
    updated_at: Optional[datetime] = None

@router.get("/schedules")
async def list_schedules(
    class_id: Optional[int] = None,
    db = Depends(get_db)
):
    """Get all schedules or filter by class."""
    try:
        query = db.table("class_schedules").select("*")
        
        if class_id:
            query = query.eq("class_id", class_id)
        
        response = query.execute()
        
        schedules = []
        for sched in (response.data or []):
            schedules.append(
                ScheduleResponse(
                    id=sched['id'],
                    class_id=sched['class_id'],
                    start_time=sched['start_time'],
                    close_time=sched['close_time'],
                    present_until_min=sched['present_until_min'],
                    late_until_min=sched['late_until_min'],
                    updated_at=parse_datetime(sched.get('updated_at'))
                )
            )
        return schedules
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/schedules", response_model=ScheduleResponse)
async def create_schedule(
    schedule_data: ScheduleCreate,
    db = Depends(get_db)
):
    """Create or update schedule for a class."""
    try:
        # Check if class exists
        class_check = db.table("classes").select("id").eq("id", schedule_data.class_id).execute()
        if not class_check.data:
            raise HTTPException(status_code=404, detail="Class not found")
        
        # Check if schedule already exists
        existing = db.table("class_schedules").select("id").eq("class_id", schedule_data.class_id).execute()
        
        if existing.data:
            # Update existing schedule
            response = db.table("class_schedules").update({
                "start_time": schedule_data.start_time,
                "close_time": schedule_data.close_time,
                "present_until_min": schedule_data.present_until_min,
                "late_until_min": schedule_data.late_until_min,
                "updated_at": datetime.utcnow().isoformat()
            }).eq("class_id", schedule_data.class_id).execute()
        else:
            # Create new schedule
            response = db.table("class_schedules").insert({
                "class_id": schedule_data.class_id,
                "start_time": schedule_data.start_time,
                "close_time": schedule_data.close_time,
                "present_until_min": schedule_data.present_until_min,
                "late_until_min": schedule_data.late_until_min
            }).execute()
        
        if not response.data:
            raise HTTPException(status_code=400, detail="Failed to save schedule")
        
        sched = response.data[0]
        return ScheduleResponse(
            id=sched['id'],
            class_id=sched['class_id'],
            start_time=sched['start_time'],
            close_time=sched['close_time'],
            present_until_min=sched['present_until_min'],
            late_until_min=sched['late_until_min'],
            updated_at=parse_datetime(sched.get('updated_at'))
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/schedules/{class_id}", response_model=ScheduleResponse)
async def get_schedule(
    class_id: int,
    db = Depends(get_db)
):
    """Get schedule for a specific class."""
    try:
        response = db.table("class_schedules").select("*").eq("class_id", class_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Schedule not found")
        
        sched = response.data[0]
        return ScheduleResponse(
            id=sched['id'],
            class_id=sched['class_id'],
            start_time=sched['start_time'],
            close_time=sched['close_time'],
            present_until_min=sched['present_until_min'],
            late_until_min=sched['late_until_min'],
            updated_at=parse_datetime(sched.get('updated_at'))
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
