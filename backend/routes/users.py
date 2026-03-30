from fastapi import APIRouter, Depends, HTTPException
from typing import List
from datetime import datetime

from database import get_db
from schemas import UserResponse, UserCreate

router = APIRouter(prefix="/api", tags=["users"])

def parse_datetime(dt_string):
    """Parse datetime string from Supabase, handling microseconds."""
    if not dt_string:
        return None
    if isinstance(dt_string, datetime):
        return dt_string
    try:
        # Try parsing with full datetime string
        return datetime.fromisoformat(dt_string.replace('Z', '+00:00'))
    except:
        try:
            # Try stripping microseconds if they cause issues
            return datetime.fromisoformat(dt_string.split('.')[0])
        except:
            return None

@router.get("/users", response_model=List[UserResponse])
async def list_users(db = Depends(get_db)):
    """Get all enrolled users."""
    try:
        response = db.table("users").select("*").execute()
        
        if not response.data:
            return []
        
        users = []
        for user in response.data:
            users.append(
                UserResponse(
                    id=user['id'],
                    name=user['name'],
                    email=user.get('email'),
                    phone=user.get('phone'),
                    enrollment_date=parse_datetime(user['enrollment_date']),
                    created_at=parse_datetime(user['created_at'])
                )
            )
        
        return users
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching users: {str(e)}")

@router.get("/users/{user_id}", response_model=UserResponse)
async def get_user(user_id: int, db = Depends(get_db)):
    """Get specific user by ID."""
    try:
        response = db.table("users").select("*").eq("id", user_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="User not found")
        
        user = response.data[0]
        
        return UserResponse(
            id=user['id'],
            name=user['name'],
            email=user.get('email'),
            phone=user.get('phone'),
            enrollment_date=parse_datetime(user['enrollment_date']),
            created_at=parse_datetime(user['created_at'])
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching user: {str(e)}")

@router.put("/users/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: int,
    update_data: UserCreate,
    db = Depends(get_db)
):
    """Update user information."""
    # Check user exists
    response = db.table("users").select("*").eq("id", user_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Update user
    update_dict = {}
    if update_data.name:
        update_dict['name'] = update_data.name
    if update_data.email:
        update_dict['email'] = update_data.email
    if update_data.phone:
        update_dict['phone'] = update_data.phone
    
    if update_dict:
        db.table("users").update(update_dict).eq("id", user_id).execute()
    
    # Get updated user
    response = db.table("users").select("*").eq("id", user_id).execute()
    user = response.data[0]
    
    return UserResponse(
        id=user['id'],
        name=user['name'],
        email=user.get('email'),
        phone=user.get('phone'),
        enrollment_date=parse_datetime(user['enrollment_date']),
        created_at=parse_datetime(user['created_at'])
    )

@router.delete("/users/{user_id}")
async def delete_user(user_id: int, db = Depends(get_db)):
    """Delete user and all associated data."""
    # Check user exists
    response = db.table("users").select("id").eq("id", user_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Delete related data first (cascade delete not available in Supabase API)
    db.table("enrollment_images").delete().eq("user_id", user_id).execute()
    db.table("face_embeddings").delete().eq("user_id", user_id).execute()
    db.table("attendance_logs").delete().eq("user_id", user_id).execute()
    
    # Delete user
    db.table("users").delete().eq("id", user_id).execute()
    
    return {"status": "deleted", "user_id": user_id}

