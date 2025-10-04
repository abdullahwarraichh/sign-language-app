# Import all models to ensure they are registered with SQLAlchemy
from .user import User
from .transcript import Transcript, TranscriptToken
from .glossary import GlossaryEntry

__all__ = ["User", "Transcript", "TranscriptToken", "GlossaryEntry"]
