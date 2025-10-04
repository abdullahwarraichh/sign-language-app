"""
Glossary schemas for API validation
"""

from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class GlossaryEntryBase(BaseModel):
    """Base glossary entry schema"""
    sign_name: str
    mapped_text: str
    description: Optional[str] = None

class GlossaryEntryCreate(GlossaryEntryBase):
    """Schema for creating glossary entries"""
    pass

class GlossaryEntryUpdate(BaseModel):
    """Schema for updating glossary entries"""
    sign_name: Optional[str] = None
    mapped_text: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None

class GlossaryEntry(GlossaryEntryBase):
    """Schema for glossary entry responses"""
    id: int
    user_id: int
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
