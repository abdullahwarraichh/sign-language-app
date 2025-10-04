"""
Transcript endpoints
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.schemas.transcript import Transcript, TranscriptCreate, TranscriptUpdate, TranscriptList
from app.schemas.user import User
from app.services.transcript import TranscriptService
from app.services.auth import AuthService

router = APIRouter()

@router.get("/", response_model=List[TranscriptList])
async def get_transcripts(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(AuthService().get_current_user),
    db: Session = Depends(get_db)
):
    """Get user's transcripts"""
    transcript_service = TranscriptService(db)
    transcripts = transcript_service.get_user_transcripts(
        user_id=current_user.id,
        skip=skip,
        limit=limit
    )
    return transcripts

@router.get("/{transcript_id}", response_model=Transcript)
async def get_transcript(
    transcript_id: int,
    current_user: User = Depends(AuthService().get_current_user),
    db: Session = Depends(get_db)
):
    """Get a specific transcript"""
    transcript_service = TranscriptService(db)
    transcript = transcript_service.get_transcript(transcript_id)
    
    if not transcript:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transcript not found"
        )
    
    if transcript.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    return transcript

@router.post("/", response_model=Transcript)
async def create_transcript(
    transcript_data: TranscriptCreate,
    current_user: User = Depends(AuthService().get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new transcript"""
    transcript_service = TranscriptService(db)
    transcript = transcript_service.create_transcript(
        user_id=current_user.id,
        **transcript_data.dict()
    )
    return transcript

@router.put("/{transcript_id}", response_model=Transcript)
async def update_transcript(
    transcript_id: int,
    transcript_data: TranscriptUpdate,
    current_user: User = Depends(AuthService().get_current_user),
    db: Session = Depends(get_db)
):
    """Update a transcript"""
    transcript_service = TranscriptService(db)
    transcript = transcript_service.get_transcript(transcript_id)
    
    if not transcript:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transcript not found"
        )
    
    if transcript.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    updated_transcript = transcript_service.update_transcript(
        transcript_id=transcript_id,
        **transcript_data.dict(exclude_unset=True)
    )
    return updated_transcript

@router.delete("/{transcript_id}")
async def delete_transcript(
    transcript_id: int,
    current_user: User = Depends(AuthService().get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a transcript"""
    transcript_service = TranscriptService(db)
    transcript = transcript_service.get_transcript(transcript_id)
    
    if not transcript:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transcript not found"
        )
    
    if transcript.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    transcript_service.delete_transcript(transcript_id)
    return {"message": "Transcript deleted successfully"}

@router.get("/{transcript_id}/export/{format}")
async def export_transcript(
    transcript_id: int,
    format: str,
    current_user: User = Depends(AuthService().get_current_user),
    db: Session = Depends(get_db)
):
    """Export transcript in specified format"""
    transcript_service = TranscriptService(db)
    transcript = transcript_service.get_transcript(transcript_id)
    
    if not transcript:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transcript not found"
        )
    
    if transcript.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    if format not in ["txt", "srt", "json"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid format. Supported formats: txt, srt, json"
        )
    
    export_data = transcript_service.export_transcript(transcript, format)
    
    return {
        "content": export_data,
        "format": format,
        "filename": f"transcript_{transcript_id}.{format}"
    }
