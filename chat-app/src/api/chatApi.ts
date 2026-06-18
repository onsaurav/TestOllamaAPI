import type {
  ApiResponse,
  Conversation,
  SendMessageResponse,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE ?? '';

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...options?.headers },
      ...options,
    });
  } catch {
    throw new Error(
      'Cannot connect to API. Make sure the backend is running (python main.py in ollama-api-python).'
    );
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: response.statusText }));
    const detail = error.detail;
    const message =
      typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
          ? detail.map((item: { msg?: string }) => item.msg).filter(Boolean).join(', ')
          : response.statusText;
    throw new Error(message || `Request failed: ${response.status}`);
  }

  const json: ApiResponse<T> = await response.json();
  if (!json.success) {
    throw new Error(json.message || 'Request failed');
  }

  return json.data as T;
}

export function startConversation(title?: string): Promise<Conversation> {
  const query = title ? `?title=${encodeURIComponent(title)}` : '';
  return request<Conversation>(`/api/chat/start${query}`, { method: 'POST' });
}

export function sendMessage(
  conversationId: string,
  message: string,
  model = 'llama2'
): Promise<SendMessageResponse> {
  return request<SendMessageResponse>(`/api/chat/${conversationId}/message`, {
    method: 'POST',
    body: JSON.stringify({ message, model }),
  });
}

export function getConversation(conversationId: string): Promise<Conversation> {
  return request<Conversation>(`/api/chat/${conversationId}`);
}

export function listConversations(): Promise<Conversation[]> {
  return request<Conversation[]>('/api/chat');
}

export function renameConversation(
  conversationId: string,
  title: string
): Promise<Conversation> {
  return request<Conversation>(`/api/chat/${conversationId}/rename`, {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
}

export function deleteConversation(conversationId: string): Promise<void> {
  return request<void>(`/api/chat/${conversationId}`, { method: 'DELETE' });
}
