from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional, List
from datetime import datetime, date, timedelta
from pydantic import BaseModel
import io
from openpyxl import Workbook
from openpyxl.styles import PatternFill, Font, Alignment
from fastapi.responses import StreamingResponse

from database import get_db

router = APIRouter(prefix="/api", tags=["reports"])

class DashboardStats(BaseModel):
    total_students: int
    total_classes: int
    total_attendance: int
    today_present: int
    today_late: int
    today_absent: int

@router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(db = Depends(get_db)):
    """Get dashboard statistics."""
    try:
        # Total students
        students_resp = db.table("students").select("id", count="exact").execute()
        total_students = students_resp.count or 0
        
        # Total classes
        classes_resp = db.table("classes").select("id", count="exact").execute()
        total_classes = classes_resp.count or 0
        
        # Total attendance records
        attendance_resp = db.table("attendance_records").select("id", count="exact").execute()
        total_attendance = attendance_resp.count or 0
        
        # Today's stats
        today = date.today().isoformat()
        today_present = db.table("attendance_records").select("id", count="exact").eq("check_date", today).eq("status", "present").execute()
        today_late = db.table("attendance_records").select("id", count="exact").eq("check_date", today).eq("status", "late").execute()
        today_absent = db.table("attendance_records").select("id", count="exact").eq("check_date", today).eq("status", "absent").execute()
        
        return DashboardStats(
            total_students=total_students,
            total_classes=total_classes,
            total_attendance=total_attendance,
            today_present=today_present.count or 0,
            today_late=today_late.count or 0,
            today_absent=today_absent.count or 0
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/reports/attendance")
async def get_attendance_report(
    class_id: Optional[int] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    db = Depends(get_db)
):
    """Get attendance report with optional filters."""
    try:
        query = db.table("attendance_records").select(
            "id, students(student_id, student_name), classes(class_name), check_date, check_in_time, status, confidence"
        )
        
        if class_id:
            query = query.eq("class_id", class_id)
        
        if date_from:
            query = query.gte("check_date", date_from)
        
        if date_to:
            query = query.lte("check_date", date_to)
        
        response = query.order("check_date", desc=True).execute()
        return response.data or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/reports/export-excel")
async def export_attendance_excel(
    class_id: Optional[int] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    db = Depends(get_db)
):
    """Export attendance report as Excel file."""
    try:
        # Get attendance data
        query = db.table("attendance_records").select(
            "id, students(student_id, student_name), classes(class_name), check_date, check_in_time, status, confidence"
        )
        
        if class_id:
            query = query.eq("class_id", class_id)
        
        if date_from:
            query = query.gte("check_date", date_from)
        
        if date_to:
            query = query.lte("check_date", date_to)
        
        records = query.order("check_date", desc=True).execute().data or []
        
        # Create Excel workbook
        wb = Workbook()
        ws = wb.active
        ws.title = "Attendance Report"
        
        # Define styles
        header_fill = PatternFill(start_color="1976a2", end_color="1976a2", fill_type="solid")
        header_font = Font(bold=True, color="FFFFFF")
        
        # Write headers
        headers = ["#", "Student ID", "Student Name", "Class", "Date", "Check-In Time", "Status", "Confidence"]
        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col, value=header)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal="center", vertical="center")
        
        # Write data
        for row_idx, record in enumerate(records, 2):
            check_time = record.get("check_in_time", "-")
            # Format time: remove microseconds (01:53:17.011934 -> 01:53:17)
            if check_time and isinstance(check_time, str) and '.' in check_time:
                check_time = check_time.split('.')[0]
            
            ws.cell(row=row_idx, column=1, value=row_idx - 1)
            ws.cell(row=row_idx, column=2, value=record.get("students", {}).get("student_id", "-"))
            ws.cell(row=row_idx, column=3, value=record.get("students", {}).get("student_name", "-"))
            ws.cell(row=row_idx, column=4, value=record.get("classes", {}).get("class_name", "-"))
            ws.cell(row=row_idx, column=5, value=record.get("check_date", "-"))
            ws.cell(row=row_idx, column=6, value=check_time)
            ws.cell(row=row_idx, column=7, value=record.get("status", "-"))
            ws.cell(row=row_idx, column=8, value=f"{(record.get('confidence', 0) * 100):.1f}%")
        
        # Adjust column widths
        ws.column_dimensions['A'].width = 5
        ws.column_dimensions['B'].width = 15
        ws.column_dimensions['C'].width = 20
        ws.column_dimensions['D'].width = 15
        ws.column_dimensions['E'].width = 12
        ws.column_dimensions['F'].width = 15
        ws.column_dimensions['G'].width = 12
        ws.column_dimensions['H'].width = 12
        
        # Save to bytes
        output = io.BytesIO()
        wb.save(output)
        output.seek(0)
        
        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=attendance_report.xlsx"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
