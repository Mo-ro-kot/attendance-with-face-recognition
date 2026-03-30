from fastapi import APIRouter, Depends, HTTPException
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel

from database import get_db

router = APIRouter(prefix="/api", tags=["classes"])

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

class ClassCreate(BaseModel):
    class_name: str

class ClassResponse(BaseModel):
    id: int
    class_name: str
    created_at: Optional[datetime] = None

@router.get("/classes", response_model=List[ClassResponse])
async def list_classes(db = Depends(get_db)):
    """Get all classes."""
    try:
        response = db.table("classes").select("*").order("created_at", desc=False).execute()
        
        classes = []
        for cls in (response.data or []):
            classes.append(
                ClassResponse(
                    id=cls['id'],
                    class_name=cls['class_name'],
                    created_at=parse_datetime(cls.get('created_at'))
                )
            )
        return classes
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching classes: {str(e)}")

@router.post("/classes", response_model=ClassResponse)
async def create_class(
    class_data: ClassCreate,
    db = Depends(get_db)
):
    """Create a new class."""
    try:
        response = db.table("classes").insert({
            "class_name": class_data.class_name
        }).execute()
        
        if not response.data:
            raise HTTPException(status_code=400, detail="Failed to create class")
        
        cls = response.data[0]
        return ClassResponse(
            id=cls['id'],
            class_name=cls['class_name'],
            created_at=parse_datetime(cls.get('created_at'))
        )
    except HTTPException:
        raise
    except Exception as e:
        if "duplicate" in str(e).lower():
            raise HTTPException(status_code=400, detail="Class name already exists")
        raise HTTPException(status_code=500, detail=f"Error creating class: {str(e)}")

@router.delete("/classes/{class_id}")
async def delete_class(
    class_id: int,
    db = Depends(get_db)
):
    """Delete a class."""
    try:
        # Check if class exists
        check = db.table("classes").select("id").eq("id", class_id).execute()
        if not check.data:
            raise HTTPException(status_code=404, detail="Class not found")
        
        # Delete class (cascade will delete schedules and students)
        db.table("classes").delete().eq("id", class_id).execute()
        
        return {"status": "deleted", "class_id": class_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
