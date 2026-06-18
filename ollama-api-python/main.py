import sys

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

# Ensure UTF-8 console output (Windows defaults to cp1252, which can't encode emoji)
for _stream in (sys.stdout, sys.stderr):
    reconfigure = getattr(_stream, "reconfigure", None)
    if reconfigure:
        reconfigure(encoding="utf-8")
from services.ollama_service import OllamaService
from services.conversation_service import ConversationService
from routes import chat_routes
from config import settings
from database import init_db

ollama_service = OllamaService()
conversation_service = ConversationService(ollama_service)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    chat_routes.set_conversation_service(conversation_service)
    print("✅ Ollama Chat API Started")
    print(f"📍 Ollama URL: {settings.OLLAMA_BASE_URL}")
    print(f"🤖 Model: {settings.OLLAMA_MODEL}")
    print(f"💾 Database: {settings.DATABASE_PATH}")
    yield
    print("❌ API Shutdown")


app = FastAPI(
    title="Ollama Chat API",
    description="Chat API with Ollama and conversation history",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat_routes.router)


@app.get("/health")
async def health():
    return {"status": "ok", "message": "API is running"}


@app.get("/")
async def root():
    return {
        "message": "Ollama Chat API",
        "docs": "/docs",
        "health": "/health"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=3003,
        log_level=settings.LOG_LEVEL
    )
