"""
API v1 router configuration
"""

from fastapi import APIRouter
from app.api.v1.endpoints import auth, transcripts, glossary, upload

api_router = APIRouter()

# Include all endpoint routers
api_router.include_router(auth.router, prefix="/auth", tags=["authentication"])
api_router.include_router(transcripts.router, prefix="/transcripts", tags=["transcripts"])
api_router.include_router(glossary.router, prefix="/glossary", tags=["glossary"])
api_router.include_router(upload.router, prefix="/upload", tags=["upload"])
