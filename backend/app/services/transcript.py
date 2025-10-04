"""
Transcript service
"""

from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
from app.models.transcript import Transcript, TranscriptToken
from app.schemas.transcript import TranscriptCreate, TranscriptUpdate

class TranscriptService:
    """Transcript service for transcript management operations"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def get_transcript(self, transcript_id: int) -> Optional[Transcript]:
        """Get transcript by ID"""
        return self.db.query(Transcript).filter(Transcript.id == transcript_id).first()
    
    def get_user_transcripts(self, user_id: int, skip: int = 0, limit: int = 100) -> List[Transcript]:
        """Get user's transcripts"""
        return (
            self.db.query(Transcript)
            .filter(Transcript.user_id == user_id)
            .offset(skip)
            .limit(limit)
            .all()
        )
    
    def create_transcript(self, user_id: int, **kwargs) -> Transcript:
        """Create a new transcript"""
        db_transcript = Transcript(user_id=user_id, **kwargs)
        self.db.add(db_transcript)
        self.db.commit()
        self.db.refresh(db_transcript)
        return db_transcript
    
    def update_transcript(self, transcript_id: int, **kwargs) -> Optional[Transcript]:
        """Update transcript"""
        transcript = self.get_transcript(transcript_id)
        if not transcript:
            return None
        
        for key, value in kwargs.items():
            if hasattr(transcript, key):
                setattr(transcript, key, value)
        
        self.db.commit()
        self.db.refresh(transcript)
        return transcript
    
    def delete_transcript(self, transcript_id: int) -> bool:
        """Delete transcript"""
        transcript = self.get_transcript(transcript_id)
        if not transcript:
            return False
        
        self.db.delete(transcript)
        self.db.commit()
        return True
    
    def add_token(self, transcript_id: int, token_data: Dict[str, Any]) -> TranscriptToken:
        """Add a token to a transcript"""
        db_token = TranscriptToken(transcript_id=transcript_id, **token_data)
        self.db.add(db_token)
        self.db.commit()
        self.db.refresh(db_token)
        return db_token
    
    def export_transcript(self, transcript: Transcript, format: str) -> str:
        """Export transcript in specified format"""
        if format == "txt":
            return transcript.content
        elif format == "json":
            import json
            return json.dumps({
                "id": transcript.id,
                "title": transcript.title,
                "content": transcript.content,
                "word_count": transcript.word_count,
                "duration_seconds": transcript.duration_seconds,
                "created_at": transcript.created_at.isoformat(),
                "tokens": [
                    {
                        "text": token.token_text,
                        "confidence": token.confidence,
                        "start_time": token.start_time,
                        "end_time": token.end_time
                    }
                    for token in transcript.tokens
                ]
            }, indent=2)
        elif format == "srt":
            # Generate SRT format
            srt_content = []
            for i, token in enumerate(transcript.tokens, 1):
                start_time = self._format_srt_time(token.start_time or 0)
                end_time = self._format_srt_time(token.end_time or (token.start_time or 0) + 1)
                srt_content.append(f"{i}")
                srt_content.append(f"{start_time} --> {end_time}")
                srt_content.append(token.token_text)
                srt_content.append("")
            return "\n".join(srt_content)
        else:
            raise ValueError(f"Unsupported format: {format}")
    
    def _format_srt_time(self, seconds: float) -> str:
        """Format time in seconds to SRT format (HH:MM:SS,mmm)"""
        hours = int(seconds // 3600)
        minutes = int((seconds % 3600) // 60)
        secs = int(seconds % 60)
        millisecs = int((seconds % 1) * 1000)
        return f"{hours:02d}:{minutes:02d}:{secs:02d},{millisecs:03d}"
