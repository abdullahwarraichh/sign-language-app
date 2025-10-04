"""
Glossary endpoints
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.schemas.glossary import GlossaryEntry, GlossaryEntryCreate, GlossaryEntryUpdate
from app.schemas.user import User
from app.services.glossary import GlossaryService
from app.services.auth import AuthService

router = APIRouter()

@router.get("/", response_model=List[GlossaryEntry])
async def get_glossary_entries(
    current_user: User = Depends(AuthService().get_current_user),
    db: Session = Depends(get_db)
):
    """Get user's glossary entries"""
    glossary_service = GlossaryService(db)
    entries = glossary_service.get_user_entries(user_id=current_user.id)
    return entries

@router.post("/", response_model=GlossaryEntry)
async def create_glossary_entry(
    entry_data: GlossaryEntryCreate,
    current_user: User = Depends(AuthService().get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new glossary entry"""
    glossary_service = GlossaryService(db)
    
    # Check if sign name already exists for this user
    existing_entry = glossary_service.get_entry_by_sign_name(
        user_id=current_user.id,
        sign_name=entry_data.sign_name
    )
    if existing_entry:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Sign name already exists"
        )
    
    entry = glossary_service.create_entry(
        user_id=current_user.id,
        **entry_data.dict()
    )
    return entry

@router.get("/{entry_id}", response_model=GlossaryEntry)
async def get_glossary_entry(
    entry_id: int,
    current_user: User = Depends(AuthService().get_current_user),
    db: Session = Depends(get_db)
):
    """Get a specific glossary entry"""
    glossary_service = GlossaryService(db)
    entry = glossary_service.get_entry(entry_id)
    
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Glossary entry not found"
        )
    
    if entry.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    return entry

@router.put("/{entry_id}", response_model=GlossaryEntry)
async def update_glossary_entry(
    entry_id: int,
    entry_data: GlossaryEntryUpdate,
    current_user: User = Depends(AuthService().get_current_user),
    db: Session = Depends(get_db)
):
    """Update a glossary entry"""
    glossary_service = GlossaryService(db)
    entry = glossary_service.get_entry(entry_id)
    
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Glossary entry not found"
        )
    
    if entry.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    # Check if new sign name conflicts with existing entries
    if entry_data.sign_name and entry_data.sign_name != entry.sign_name:
        existing_entry = glossary_service.get_entry_by_sign_name(
            user_id=current_user.id,
            sign_name=entry_data.sign_name
        )
        if existing_entry and existing_entry.id != entry_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Sign name already exists"
            )
    
    updated_entry = glossary_service.update_entry(
        entry_id=entry_id,
        **entry_data.dict(exclude_unset=True)
    )
    return updated_entry

@router.delete("/{entry_id}")
async def delete_glossary_entry(
    entry_id: int,
    current_user: User = Depends(AuthService().get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a glossary entry"""
    glossary_service = GlossaryService(db)
    entry = glossary_service.get_entry(entry_id)
    
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Glossary entry not found"
        )
    
    if entry.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    glossary_service.delete_entry(entry_id)
    return {"message": "Glossary entry deleted successfully"}
