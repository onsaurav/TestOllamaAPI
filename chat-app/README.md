# Ollama Chat

A React chat UI for local LLM conversations powered by [Ollama](https://ollama.com). Create multiple conversations, pick a model, and chat with AI through a FastAPI backend.

## Features

- **Simple sign-up** — choose a username (stored in browser localStorage; no password required)
- **Conversation sidebar** — start, switch between, and delete chats
- **Model selection** — choose from `llama2`, `llama3`, `mistral`, or `codellama` per message
- **Rich message display** — formatted assistant replies with lists, paragraphs, and inline highlights
- **Optimistic UI** — user messages appear immediately while the assistant responds
- **Dev proxy** — Vite forwards `/api` and `/health` to the backend during development

## Architecture

```
Browser (React + Vite)  →  FastAPI backend (port 3003)  →  Ollama (port 11434)
```

| Layer | Location | Default URL |
|-------|----------|-------------|
| Frontend | `chat-app` | http://localhost:5173 |
| Backend | `../ollama-api-python` | http://localhost:3003 |
| Ollama | local install | http://localhost:11434 |

## Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.10+
- **Ollama** installed and running locally
- At least one Ollama model pulled (e.g. `ollama pull llama2`)

## Quick start

### 1. Start Ollama

Make sure the Ollama service is running and you have a model available:

```bash
ollama pull llama2
```

### 2. Start the backend

From the sibling `ollama-api-python` directory:

```bash
cd ../ollama-api-python
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
python main.py
```

The API listens on **http://localhost:3003**. Verify with:

```bash
curl http://localhost:3003/health
```

### 3. Start the frontend

From this directory:

```bash
npm install
npm run dev
```

Open **http://localhost:5173**, enter a username, and start chatting.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server with API proxy |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |

## Configuration

### Frontend

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_BASE` | `""` (empty) | API base URL. Leave empty in dev to use the Vite proxy. Set for production (e.g. `http://localhost:3003`). |

In development, `vite.config.ts` proxies `/api` and `/health` to `http://localhost:3003`.

### Backend

Optional environment variables in `ollama-api-python` (via `.env` or shell):

| Variable | Default | Description |
|----------|---------|-------------|
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama server URL |
| `OLLAMA_MODEL` | `llama2` | Default model when none is specified |
| `LOG_LEVEL` | `info` | Uvicorn log level |

## Project structure

```
src/
├── api/
│   └── chatApi.ts          # REST client for chat endpoints
├── components/
│   ├── ChatApp.tsx         # Main layout and chat state
│   ├── ChatWindow.tsx      # Message list and input
│   ├── MessageContent.tsx  # Formatted message rendering
│   ├── Sidebar.tsx         # Conversation list
│   └── Signup.tsx          # Username entry screen
├── context/
│   └── AuthContext.tsx     # Local auth (localStorage)
├── types/
│   └── index.ts            # Shared TypeScript types
├── utils/
│   └── formatMessage.ts    # Message text preprocessing
├── App.tsx
└── main.tsx
```

## API endpoints

The frontend talks to these backend routes (all responses use `{ success, data, message }`):

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/chat/start` | Create a new conversation |
| `POST` | `/api/chat/{id}/message` | Send a message |
| `GET` | `/api/chat/{id}` | Get conversation with messages |
| `GET` | `/api/chat` | List all conversations |
| `DELETE` | `/api/chat/{id}` | Delete a conversation |
| `GET` | `/health` | Health check |

Interactive API docs are available at http://localhost:3003/docs when the backend is running.

## Tech stack

- **React 18** + **TypeScript**
- **Vite 5** for dev server and bundling
- **FastAPI** backend with Ollama integration (separate repo folder)

## Troubleshooting

**"Cannot connect to API"** — Start the Python backend (`python main.py` in `ollama-api-python`).

**Empty or failed responses** — Confirm Ollama is running (`ollama list`) and the selected model is installed.

**CORS errors in production** — Set `VITE_API_BASE` to your backend URL and ensure the backend allows your frontend origin.
