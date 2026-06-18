from fastapi import APIRouter, HTTPException
from typing import Optional
from schemas import ChatRequest, ApiResponse, TitleUpdateRequest
from services.conversation_service import ConversationService

router = APIRouter(prefix="/api/chat", tags=["chat"])

conversation_service: Optional[ConversationService] = None


def set_conversation_service(service: ConversationService):
    global conversation_service
    conversation_service = service


@router.post("/start")
async def start_conversation(title: Optional[str] = None):
    try:
        conversation = conversation_service.create_conversation(title)
        return ApiResponse(
            success=True,
            data=conversation.model_dump(),
            message="Conversation started successfully"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{conversation_id}/message")
async def send_message(conversation_id: str, request: ChatRequest):
    try:
        if not request.message:
            raise HTTPException(status_code=400, detail="Message is required")

        response = await conversation_service.send_message(
            conversation_id,
            request.message,
            request.model
        )

        return ApiResponse(
            success=True,
            data=response,
            message="Message processed successfully"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def _update_title_handler(conversation_id: str, title: str):
    cleaned = title.strip()
    if not cleaned:
        raise HTTPException(status_code=400, detail="Title is required")

    try:
        conversation = conversation_service.update_title(conversation_id, cleaned)
    except Exception as e:
        message = str(e)
        if "not found" in message.lower():
            raise HTTPException(status_code=404, detail=message) from e
        raise HTTPException(status_code=500, detail=message) from e

    return ApiResponse(
        success=True,
        data=conversation.model_dump(),
        message="Title updated successfully",
    )


@router.post("/{conversation_id}/rename")
async def rename_conversation(conversation_id: str, request: TitleUpdateRequest):
    return _update_title_handler(conversation_id, request.title)


@router.patch("/{conversation_id}/title")
async def update_conversation_title(conversation_id: str, request: TitleUpdateRequest):
    return _update_title_handler(conversation_id, request.title)


@router.get("/{conversation_id}")
async def get_conversation(conversation_id: str):
    try:
        conversation = conversation_service.get_conversation(conversation_id)
        return ApiResponse(
            success=True,
            data=conversation.model_dump(),
            message="Conversation retrieved successfully"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("")
async def get_all_conversations():
    try:
        conversations = conversation_service.get_all_conversations()
        return ApiResponse(
            success=True,
            data=[c.model_dump() for c in conversations],
            message=f"Retrieved {len(conversations)} conversations"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{conversation_id}")
async def delete_conversation(conversation_id: str):
    try:
        conversation_service.delete_conversation(conversation_id)
        return ApiResponse(
            success=True,
            message="Conversation deleted successfully"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
