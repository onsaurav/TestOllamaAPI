from pydantic import BaseModel
from typing import Any, Optional, List

from models import Message


class TitleUpdateRequest(BaseModel):
    title: str


class ChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    model: str = "llama2"
    message: str


class ConversationResponse(BaseModel):
    id: str
    title: str
    messages: List[Message]
    last_response: str


class ApiResponse(BaseModel):
    success: bool
    data: Optional[Any] = None
    message: str
