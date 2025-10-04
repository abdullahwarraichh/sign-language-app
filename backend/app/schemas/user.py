"""
User schemas for API validation
"""

from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

class UserBase(BaseModel):
    """Base user schema"""
    email: EmailStr
    username: str

class UserCreate(UserBase):
    """Schema for user creation"""
    password: str

class UserUpdate(BaseModel):
    """Schema for user updates"""
    email: Optional[EmailStr] = None
    username: Optional[str] = None
    preferred_confidence_threshold: Optional[int] = None
    auto_punctuation: Optional[bool] = None
    theme: Optional[str] = None

class UserInDB(UserBase):
    """User schema for database"""
    id: int
    is_active: bool
    is_verified: bool
    created_at: datetime
    updated_at: Optional[datetime] = None
    preferred_confidence_threshold: int
    auto_punctuation: bool
    theme: str

    class Config:
        from_attributes = True

class User(UserInDB):
    """User schema for API responses"""
    pass

class Token(BaseModel):
    """Token schema for authentication"""
    access_token: str
    token_type: str

class TokenData(BaseModel):
    """Token data schema"""
    username: Optional[str] = None

class LoginResponse(BaseModel):
    """Response for successful login"""
    access_token: str
    token_type: str
    user: User
