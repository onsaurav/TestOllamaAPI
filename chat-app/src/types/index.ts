export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  created_at?: string;
  updated_at?: string;
  last_response?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message: string;
}

export interface User {
  id: string;
  username: string;
}

export interface SendMessageResponse {
  id: string;
  title: string;
  messages: Message[];
  last_response: string;
}
