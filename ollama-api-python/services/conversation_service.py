from datetime import datetime
from typing import List, Optional

import database as db
from models import Conversation, Message
from services.ollama_service import OllamaService


class ConversationService:
    def __init__(self, ollama_service: OllamaService):
        self.ollama_service = ollama_service

    def create_conversation(self, title: Optional[str] = None) -> Conversation:
        if title is None:
            title = f"Conversation {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')}"
        return db.create_conversation_record(title)

    def get_conversation(self, conversation_id: str) -> Conversation:
        conversation = db.get_conversation_record(conversation_id)
        if conversation is None:
            raise Exception(f"Conversation {conversation_id} not found")
        return conversation

    def get_all_conversations(self) -> List[Conversation]:
        return db.list_conversation_records()

    def _title_from_message(self, message: str, max_len: int = 50) -> str:
        text = message.strip().replace("\n", " ")
        if len(text) <= max_len:
            return text
        return text[:max_len].rstrip() + "..."

    def _is_placeholder_title(self, title: str) -> bool:
        return title == "New Chat" or title.endswith("'s Chat")

    async def send_message(
        self,
        conversation_id: str,
        message: str,
        model: str = None,
    ):
        conversation = self.get_conversation(conversation_id)
        is_first_message = len(conversation.messages) == 0

        user_message = Message(role="user", content=message)
        db.add_message_record(conversation_id, user_message)
        conversation.messages.append(user_message)

        if is_first_message or self._is_placeholder_title(conversation.title):
            conversation.title = self._title_from_message(message)

        context = self._build_context(conversation.messages)
        response = await self.ollama_service.generate_response(context, model)

        assistant_message = Message(role="assistant", content=response)
        db.add_message_record(conversation_id, assistant_message)
        conversation.messages.append(assistant_message)

        updated_at = datetime.utcnow()
        conversation.updated_at = updated_at
        db.update_conversation_record(conversation_id, conversation.title, updated_at)

        return {
            "id": conversation.id,
            "title": conversation.title,
            "messages": [m.model_dump() for m in conversation.messages],
            "last_response": response,
        }

    def update_title(self, conversation_id: str, title: str) -> Conversation:
        cleaned = title.strip()
        if not cleaned:
            return self.get_conversation(conversation_id)

        updated_at = datetime.utcnow()
        conversation = db.update_conversation_record(conversation_id, cleaned, updated_at)
        if conversation is None:
            raise Exception(f"Conversation {conversation_id} not found")
        return conversation

    def delete_conversation(self, conversation_id: str) -> None:
        if not db.delete_conversation_record(conversation_id):
            raise Exception(f"Conversation {conversation_id} not found")

    def _build_context(self, messages: List[Message]) -> str:
        system = (
            "You are a helpful assistant. Follow these rules:\n"
            "- Use proper capitalization for names, places, and titles\n"
            "- Never respond in ALL CAPS or all lowercase\n"
            "- Start with a brief intro sentence, then use bullet points for lists of dates, stats, or facts\n"
            "- Format each bullet as: YEAR - key details (e.g. '1986 - Mexico: 5 goals in 7 games, won the title')\n"
            "- Use short paragraphs (2-3 sentences max)\n"
            "- Be clear, concise, and accurate\n\n"
        )
        parts = [system]
        for msg in messages:
            label = "User" if msg.role == "user" else "Assistant"
            parts.append(f"{label}: {msg.content}\n")
        parts.append("Assistant:")
        return "\n".join(parts)
