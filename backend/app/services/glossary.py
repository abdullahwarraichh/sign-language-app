"""
Glossary service
"""

from sqlalchemy.orm import Session
from typing import List, Optional
from app.models.glossary import GlossaryEntry
from app.schemas.glossary import GlossaryEntryCreate, GlossaryEntryUpdate

class GlossaryService:
    """Glossary service for glossary management operations"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def get_entry(self, entry_id: int) -> Optional[GlossaryEntry]:
        """Get glossary entry by ID"""
        return self.db.query(GlossaryEntry).filter(GlossaryEntry.id == entry_id).first()
    
    def get_user_entries(self, user_id: int) -> List[GlossaryEntry]:
        """Get user's glossary entries"""
        return (
            self.db.query(GlossaryEntry)
            .filter(GlossaryEntry.user_id == user_id)
            .filter(GlossaryEntry.is_active == True)
            .all()
        )
    
    def get_entry_by_sign_name(self, user_id: int, sign_name: str) -> Optional[GlossaryEntry]:
        """Get glossary entry by sign name for a user"""
        return (
            self.db.query(GlossaryEntry)
            .filter(GlossaryEntry.user_id == user_id)
            .filter(GlossaryEntry.sign_name == sign_name)
            .first()
        )
    
    def create_entry(self, user_id: int, **kwargs) -> GlossaryEntry:
        """Create a new glossary entry"""
        db_entry = GlossaryEntry(user_id=user_id, **kwargs)
        self.db.add(db_entry)
        self.db.commit()
        self.db.refresh(db_entry)
        return db_entry
    
    def update_entry(self, entry_id: int, **kwargs) -> Optional[GlossaryEntry]:
        """Update glossary entry"""
        entry = self.get_entry(entry_id)
        if not entry:
            return None
        
        for key, value in kwargs.items():
            if hasattr(entry, key):
                setattr(entry, key, value)
        
        self.db.commit()
        self.db.refresh(entry)
        return entry
    
    def delete_entry(self, entry_id: int) -> bool:
        """Delete glossary entry"""
        entry = self.get_entry(entry_id)
        if not entry:
            return False
        
        self.db.delete(entry)
        self.db.commit()
        return True
    
    def search_entries(self, user_id: int, query: str) -> List[GlossaryEntry]:
        """Search glossary entries by sign name or mapped text"""
        return (
            self.db.query(GlossaryEntry)
            .filter(GlossaryEntry.user_id == user_id)
            .filter(GlossaryEntry.is_active == True)
            .filter(
                (GlossaryEntry.sign_name.ilike(f"%{query}%")) |
                (GlossaryEntry.mapped_text.ilike(f"%{query}%"))
            )
            .all()
        )
