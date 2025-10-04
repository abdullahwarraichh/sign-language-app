"""
WebSocket message handlers for real-time inference
"""

import json
import logging
from typing import Dict, Any, List
import asyncio

logger = logging.getLogger(__name__)

async def handle_websocket_message(message: Dict[str, Any], inference_engine) -> Dict[str, Any]:
    """
    Handle incoming WebSocket messages and return inference results
    
    Args:
        message: WebSocket message containing frame data or configuration
        inference_engine: ML inference engine instance
    
    Returns:
        Dict containing inference results or status
    """
    try:
        message_type = message.get("type", "unknown")
        
        if message_type == "frame_data":
            return await handle_frame_data(message, inference_engine)
        elif message_type == "configuration":
            return await handle_configuration(message)
        elif message_type == "ping":
            return {"type": "pong", "timestamp": message.get("timestamp")}
        else:
            return {
                "type": "error",
                "message": f"Unknown message type: {message_type}"
            }
    
    except Exception as e:
        logger.error(f"Error handling WebSocket message: {e}")
        return {
            "type": "error",
            "message": "Internal server error"
        }

async def handle_frame_data(message: Dict[str, Any], inference_engine) -> Dict[str, Any]:
    """
    Handle frame data for sign language inference
    
    Args:
        message: Message containing frame data and landmarks
        inference_engine: ML inference engine
    
    Returns:
        Dict containing inference results
    """
    try:
        # Extract frame data
        landmarks = message.get("landmarks", [])
        confidence_threshold = message.get("confidence_threshold", 0.7)
        session_id = message.get("session_id")
        
        if not landmarks:
            return {
                "type": "inference_result",
                "tokens": [],
                "confidence": 0.0,
                "session_id": session_id
            }
        
        # Run inference
        result = await inference_engine.predict(landmarks)
        
        # Filter results by confidence threshold
        filtered_tokens = []
        for token in result.get("tokens", []):
            if token.get("confidence", 0) >= confidence_threshold:
                filtered_tokens.append(token)
        
        return {
            "type": "inference_result",
            "tokens": filtered_tokens,
            "confidence": result.get("overall_confidence", 0.0),
            "session_id": session_id,
            "timestamp": message.get("timestamp")
        }
    
    except Exception as e:
        logger.error(f"Error processing frame data: {e}")
        return {
            "type": "error",
            "message": "Error processing frame data"
        }

async def handle_configuration(message: Dict[str, Any]) -> Dict[str, Any]:
    """
    Handle configuration updates
    
    Args:
        message: Configuration message
    
    Returns:
        Dict containing configuration status
    """
    try:
        config = message.get("config", {})
        
        # Validate configuration
        valid_config = {}
        if "confidence_threshold" in config:
            threshold = config["confidence_threshold"]
            if 0.0 <= threshold <= 1.0:
                valid_config["confidence_threshold"] = threshold
        
        if "auto_punctuation" in config:
            valid_config["auto_punctuation"] = bool(config["auto_punctuation"])
        
        return {
            "type": "configuration_updated",
            "config": valid_config,
            "status": "success"
        }
    
    except Exception as e:
        logger.error(f"Error handling configuration: {e}")
        return {
            "type": "error",
            "message": "Error updating configuration"
        }
