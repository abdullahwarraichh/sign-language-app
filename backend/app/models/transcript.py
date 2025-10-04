"""
Transcript and session models
"""

from sqlalchemy import Column, Integer, String, Text, DateTime, Float, ForeignKey, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base

class Transcript(Base):
    """Transcript model for storing sign language sessions"""
    __tablename__ = "transcripts"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    confidence_scores = Column(JSON)  # Store confidence scores for each token
    duration_seconds = Column(Float)
    word_count = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="transcripts")

class TranscriptToken(Base):
    """Individual tokens within a transcript"""
    __tablename__ = "transcript_tokens"
    
    id = Column(Integer, primary_key=True, index=True)
    transcript_id = Column(Integer, ForeignKey("transcripts.id"), nullable=False)
    token_text = Column(String, nullable=False)
    confidence = Column(Float, nullable=False)
    start_time = Column(Float)  # Start time in seconds
    end_time = Column(Float)    # End time in seconds
    position = Column(Integer)  # Position in transcript
    
    # Relationships
    transcript = relationship("Transcript", back_populates="tokens")

# Add relationships to Transcript model
Transcript.tokens = relationship("TranscriptToken", back_populates="transcript", cascade="all, delete-orphan")
