"""
File upload endpoints
"""

from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
import uuid
import os
from typing import Dict, Any

from app.core.database import get_db
from app.core.config import settings
from app.schemas.user import User
from app.services.upload import UploadService
from app.services.auth import AuthService

router = APIRouter()

@router.post("/video")
async def upload_video(
    file: UploadFile = File(...),
    current_user: User = Depends(AuthService().get_current_user),
    db: Session = Depends(get_db)
):
    """Upload a video file for processing"""
    
    # Validate file type
    if not file.content_type.startswith("video/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be a video"
        )
    
    # Validate file size
    file_size = 0
    content = await file.read()
    file_size = len(content)
    
    if file_size > settings.MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large. Maximum size: {settings.MAX_FILE_SIZE} bytes"
        )
    
    # Generate unique filename
    file_extension = os.path.splitext(file.filename)[1]
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    
    # Save file
    upload_dir = settings.UPLOAD_DIR
    os.makedirs(upload_dir, exist_ok=True)
    file_path = os.path.join(upload_dir, unique_filename)
    
    with open(file_path, "wb") as buffer:
        buffer.write(content)
    
    # Create upload job
    upload_service = UploadService(db)
    job = upload_service.create_upload_job(
        user_id=current_user.id,
        filename=file.filename,
        file_path=file_path,
        file_size=file_size
    )
    
    # Queue processing job (in production, this would use Celery/Redis)
    # For now, we'll simulate immediate processing
    try:
        result = await upload_service.process_video(job.id)
        return {
            "job_id": job.id,
            "status": "completed",
            "transcript_id": result.get("transcript_id"),
            "message": "Video processed successfully"
        }
    except Exception as e:
        return {
            "job_id": job.id,
            "status": "failed",
            "error": str(e)
        }

@router.get("/status/{job_id}")
async def get_upload_status(
    job_id: str,
    current_user: User = Depends(AuthService().get_current_user),
    db: Session = Depends(get_db)
):
    """Get upload job status"""
    upload_service = UploadService(db)
    job = upload_service.get_job(job_id)
    
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )
    
    if job.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    return {
        "job_id": job.id,
        "status": job.status,
        "filename": job.filename,
        "created_at": job.created_at,
        "completed_at": job.completed_at,
        "error": job.error_message
    }
