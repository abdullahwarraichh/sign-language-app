"""
Transcript schemas for API validation
"""

from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime

class TranscriptTokenBase(BaseModel):
    """Base transcript token schema"""
    token_text: str
    confidence: float
    start_time: Optional[float] = None
    end_time: Optional[float] = None
    position: Optional[int] = None

class TranscriptTokenCreate(TranscriptTokenBase):
    """Schema for creating transcript tokens"""
    pass

class TranscriptToken(TranscriptTokenBase):
    """Schema for transcript token responses"""
    id: int
    transcript_id: int

    class Config:
        from_attributes = True

class TranscriptBase(BaseModel):
    """Base transcript schema"""
    title: str
    content: str
    confidence_scores: Optional[Dict[str, Any]] = None
    duration_seconds: Optional[float] = None
    word_count: Optional[int] = None

class TranscriptCreate(TranscriptBase):
    """Schema for creating transcripts"""
    pass

class TranscriptUpdate(BaseModel):
    """Schema for updating transcripts"""
    title: Optional[str] = None
    content: Optional[str] = None
    confidence_scores: Optional[Dict[str, Any]] = None

class Transcript(TranscriptBase):
    """Schema for transcript responses"""
    id: int
    user_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    tokens: List[TranscriptToken] = []

    class Config:
        from_attributes = True

class TranscriptList(BaseModel):
    """Schema for transcript list responses"""
    id: int
    title: str
    word_count: int
    duration_seconds: Optional[float] = None
    created_at: datetime

    class Config:
        from_attributes = True
