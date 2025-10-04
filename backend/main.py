"""
Sign Language to Text API
Main FastAPI application with REST endpoints and WebSocket support
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer
from contextlib import asynccontextmanager
import asyncio
import json
import logging
from typing import List, Dict, Any

from app.core.config import settings
from app.core.database import engine, Base
from app.api.v1.api import api_router
from app.websocket.connection_manager import ConnectionManager
from app.websocket.handlers import handle_websocket_message
from app.ml.inference import SignLanguageInference

# Import all models to ensure they are registered
from app.models import User, Transcript, TranscriptToken, GlossaryEntry
# Ensure UploadJob model is registered before creating tables
from app.services.upload import UploadJob  # noqa: F401

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Global connection manager for WebSocket connections
connection_manager = ConnectionManager()

# Global inference engine
inference_engine = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    # Startup
    logger.info("Starting up Sign Language API...")
    
    # Create database tables
    Base.metadata.create_all(bind=engine)
    
    # Initialize ML inference engine
    global inference_engine
    inference_engine = SignLanguageInference()
    await inference_engine.initialize()
    
    logger.info("Startup complete!")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Sign Language API...")
    if inference_engine:
        await inference_engine.cleanup()

# Create FastAPI app
app = FastAPI(
    title="Sign Language to Text API",
    description="Real-time sign language recognition and transcription",
    version="1.0.0",
    lifespan=lifespan
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_HOSTS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(api_router, prefix="/api/v1")

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "Sign Language to Text API",
        "version": "1.0.0",
        "docs": "/docs"
    }

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "sign-language-api"}

@app.websocket("/ws/live")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time sign language inference"""
    await connection_manager.connect(websocket)
    logger.info(f"WebSocket connection established: {websocket.client}")
    
    try:
        while True:
            # Receive data from client
            data = await websocket.receive_text()
            message = json.loads(data)
            
            # Process the message and get inference results
            if inference_engine:
                result = await handle_websocket_message(message, inference_engine)
                
                # Send result back to client
                await websocket.send_text(json.dumps(result))
            else:
                await websocket.send_text(json.dumps({
                    "error": "Inference engine not available"
                }))
                
    except WebSocketDisconnect:
        connection_manager.disconnect(websocket)
        logger.info(f"WebSocket connection closed: {websocket.client}")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        connection_manager.disconnect(websocket)
        await websocket.close()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
