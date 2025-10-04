"""
Glossary model for custom sign mappings
"""

from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base

class GlossaryEntry(Base):
    """Glossary entry for custom sign to text mappings"""
    __tablename__ = "glossary_entries"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    sign_name = Column(String, nullable=False)  # Name of the sign
    mapped_text = Column(String, nullable=False)  # Text to map to
    description = Column(Text)  # Optional description
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="glossary_entries")
