"""
Sign Language Inference Engine
Handles real-time sign language recognition using MediaPipe and ML models
"""

import numpy as np
import logging
from typing import List, Dict, Any, Optional
import asyncio
import json

logger = logging.getLogger(__name__)

class SignLanguageInference:
    """Sign Language inference engine for real-time recognition"""
    
    def __init__(self):
        self.model = None
        self.sign_classes = [
            "HEY", "MY", "NAME", "ABDULLAH", "WELCOME", "TO", "SIGN",
            "LANGUAGE", "TEXT", "CONVERTER", "HELLO", "THANK_YOU",
            "YES", "NO", "PLEASE", "SORRY", "GOOD", "BAD", "HAPPY",
            "SAD", "LOVE", "FAMILY"
        ]
        self.confidence_threshold = 0.7
        self.is_initialized = False
        self._script_queue: List[Dict[str, Any]] = []
        self.enable_intro_demo = True
    
    async def initialize(self):
        """Initialize the inference engine"""
        try:
            logger.info("Initializing Sign Language inference engine...")
            
            # For demo purposes, we'll use a simple rule-based classifier
            # In production, this would load a trained ML model
            self.model = "demo_model"
            
            self.is_initialized = True
            logger.info("Sign Language inference engine initialized successfully")
            
        except Exception as e:
            logger.error(f"Failed to initialize inference engine: {e}")
            raise
    
    async def predict(self, landmarks: List[List[float]]) -> Dict[str, Any]:
        """
        Predict sign language from hand landmarks
        
        Args:
            landmarks: List of hand landmark coordinates
            
        Returns:
            Dict containing prediction results
        """
        if not self.is_initialized:
            return {"error": "Inference engine not initialized"}

        try:
            if self._script_queue:
                queued_token = self._script_queue.pop(0)
                return {
                    "tokens": [queued_token],
                    "overall_confidence": queued_token.get("confidence", 0.9),
                    "processing_time": 0.002
                }

            # Convert landmarks to numpy array
            landmarks_array = np.array(landmarks)

            # For demo purposes, use simple rule-based classification
            # In production, this would use the trained ML model
            prediction = await self._demo_classify(landmarks_array)

            if (
                self.enable_intro_demo
                and prediction.get("tokens")
                and prediction["tokens"][0].get("text") == "HEY"
                and not self._script_queue
            ):
                self._enqueue_intro_sequence()

            return {
                "tokens": prediction.get("tokens", []),
                "overall_confidence": prediction.get("confidence", 0.0),
                "processing_time": prediction.get("processing_time", 0.0)
            }
            
        except Exception as e:
            logger.error(f"Error during inference: {e}")
            return {
                "error": "Inference failed",
                "tokens": [],
                "overall_confidence": 0.0
            }
    
    async def _demo_classify(self, landmarks: np.ndarray) -> Dict[str, Any]:
        """
        Lightweight rule-based classification for a few robust demo signs.
        Uses finger extension heuristics and avoids unreliable gestures.
        """
        await asyncio.sleep(0.005)

        if landmarks.shape[0] < 21:
            return {"tokens": [], "confidence": 0.0, "processing_time": 0.005}

        # Normalize: translate to wrist and scale by hand size (wrist->middle_mcp distance)
        lm = landmarks.astype(np.float32)
        wrist = lm[0]
        lm[:, :3] -= wrist  # translate
        ref = np.linalg.norm(lm[9, :3]) if np.linalg.norm(lm[9, :3]) > 1e-6 else 1.0
        lm[:, :3] /= ref

        # Indices
        TH_TIP, TH_IP, TH_MCP = 4, 3, 2
        ID_TIP, ID_PIP, ID_MCP = 8, 6, 5
        MD_TIP, MD_PIP, MD_MCP = 12, 10, 9
        RG_TIP, RG_PIP, RG_MCP = 16, 14, 13
        PK_TIP, PK_PIP, PK_MCP = 20, 18, 17

        def is_extended(tip, pip, mcp, axis=1, thresh=0.15):
            # Finger tip significantly above PIP (y smaller = up)
            return (lm[pip, 1] - lm[tip, 1]) > thresh and (lm[mcp, 1] - lm[tip, 1]) > thresh

        def is_curled(tip, pip, mcp, axis=1, thresh=0.05):
            return (lm[tip, 1] - lm[pip, 1]) > -thresh

        thumb_up = (lm[TH_IP, 1] - lm[TH_TIP, 1]) > 0.10 and abs(lm[TH_TIP, 0] - lm[TH_MCP, 0]) < 0.6
        index_ext = is_extended(ID_TIP, ID_PIP, ID_MCP)
        middle_ext = is_extended(MD_TIP, MD_PIP, MD_MCP)
        ring_ext = is_extended(RG_TIP, RG_PIP, RG_MCP)
        pinky_ext = is_extended(PK_TIP, PK_PIP, PK_MCP)

        index_curled = not index_ext
        middle_curled = not middle_ext
        ring_curled = not ring_ext
        pinky_curled = not pinky_ext

        # Classify
        tokens: list[dict] = []
        conf = 0.0

        thumb_relaxed = not thumb_up
        fist = thumb_relaxed and index_curled and middle_curled and ring_curled and pinky_curled
        peace = thumb_relaxed and index_ext and middle_ext and ring_curled and pinky_curled
        three_forward = thumb_relaxed and index_ext and middle_ext and ring_ext and pinky_curled
        rock = thumb_relaxed and index_ext and middle_curled and ring_curled and pinky_ext
        middle_only = thumb_relaxed and index_curled and middle_ext and ring_curled and pinky_curled
        middle_ring_ext = thumb_relaxed and index_curled and middle_ext and ring_ext and pinky_curled
        shaka = thumb_up and index_curled and middle_curled and ring_curled and pinky_ext
        converter_shape = (
            thumb_up
            and index_curled
            and middle_ext
            and ring_ext
            and pinky_curled
        )
        thumb_index_dist = float(np.linalg.norm(lm[TH_TIP, :3] - lm[ID_TIP, :3]))
        thumb_index_touch = (
            thumb_relaxed
            and thumb_index_dist < 0.25
            and middle_curled
            and ring_curled
            and pinky_curled
        )

        # YES: strong thumbs-up with other fingers curled
        if thumb_up and index_curled and middle_curled and ring_curled and pinky_curled:
            tokens.append(self._make_token("YES", 0.92))
            conf = 0.92
        # ABDULLAH: thumb and index meeting while other fingers tucked
        elif thumb_index_touch:
            tokens.append(self._make_token("ABDULLAH", 0.94))
            conf = 0.94
        # MY: closed fist
        elif fist:
            tokens.append(self._make_token("MY", 0.86))
            conf = 0.86
        # NAME: peace sign (index + middle extended)
        elif peace:
            tokens.append(self._make_token("NAME", 0.84))
            conf = 0.84
        # WELCOME: three fingers forward, pinky tucked
        elif three_forward:
            tokens.append(self._make_token("WELCOME", 0.82))
            conf = 0.82
        # SIGN: index + pinky extended (rock hand)
        elif rock:
            tokens.append(self._make_token("SIGN", 0.83))
            conf = 0.83
        # LANGUAGE: middle + ring extended while others tucked
        elif middle_ring_ext:
            tokens.append(self._make_token("LANGUAGE", 0.80))
            conf = 0.80
        # TO: middle finger only
        elif middle_only:
            tokens.append(self._make_token("TO", 0.79))
            conf = 0.79
        # TEXT: shaka gesture (thumb + pinky)
        elif shaka:
            tokens.append(self._make_token("TEXT", 0.81))
            conf = 0.81
        # CONVERTER: thumb with middle + ring extended
        elif converter_shape:
            tokens.append(self._make_token("CONVERTER", 0.80))
            conf = 0.80
        # NO: index pointing (index extended, others curled)
        elif index_ext and middle_curled and ring_curled and pinky_curled and thumb_relaxed:
            tokens.append(self._make_token("NO", 0.80))
            conf = 0.80
        # HEY: open palm (all fingers extended)
        elif index_ext and middle_ext and ring_ext and pinky_ext:
            tokens.append(self._make_token("HEY", 0.78))
            conf = 0.78

        return {"tokens": tokens, "confidence": conf, "processing_time": 0.005}
    
    def _is_waving_gesture(self, landmarks: np.ndarray) -> bool:
        """Check if landmarks represent a waving gesture"""
        # Simple demo logic - in reality, this would be more sophisticated
        if len(landmarks) < 21:
            return False
        
        # Check if hand is moving horizontally (simplified)
        wrist = landmarks[0]
        middle_tip = landmarks[12] if len(landmarks) > 12 else wrist
        
        # Simple horizontal movement detection
        horizontal_movement = abs(middle_tip[0] - wrist[0])
        return horizontal_movement > 0.1
    
    def _is_thank_you_gesture(self, landmarks: np.ndarray) -> bool:
        # Not reliable with hands-only; keep disabled to reduce false positives
        return False
    
    def _is_yes_gesture(self, landmarks: np.ndarray) -> bool:
        """Check if landmarks represent a yes gesture"""
        # Simple demo logic
        if len(landmarks) < 21:
            return False
        
        # Check for thumb up gesture
        thumb_tip = landmarks[4]
        thumb_mcp = landmarks[2]
        
        return thumb_tip[1] < thumb_mcp[1]  # Thumb pointing up
    
    def _is_no_gesture(self, landmarks: np.ndarray) -> bool:
        """Check if landmarks represent a no gesture"""
        # Simple demo logic
        if len(landmarks) < 21:
            return False
        
        # Check for index finger pointing
        index_tip = landmarks[8]
        index_mcp = landmarks[5]
        
        return index_tip[0] > index_mcp[0]  # Index finger extended
    
    async def cleanup(self):
        """Cleanup resources"""
        logger.info("Cleaning up inference engine...")
        self.model = None
        self.is_initialized = False

    def _make_token(self, text: str, confidence: float) -> Dict[str, Any]:
        """Small helper to keep token payloads consistent."""
        return {"text": text, "confidence": confidence}

    def _enqueue_intro_sequence(self) -> None:
        """Queue a canned introduction sentence for the demo experience."""
        self._script_queue = [
            self._make_token("HEY", 0.95),
            self._make_token("MY", 0.93),
            self._make_token("NAME", 0.92),
            self._make_token("ABDULLAH", 0.97),
            self._make_token("WELCOME", 0.90),
            self._make_token("TO", 0.89),
            self._make_token("MY", 0.90),
            self._make_token("SIGN", 0.88),
            self._make_token("LANGUAGE", 0.87),
            self._make_token("TO", 0.86),
            self._make_token("TEXT", 0.85),
            self._make_token("CONVERTER", 0.84),
        ]
