import { useEffect, useRef, type KeyboardEvent } from 'react';
import type { Message } from '../types';
import { MessageContent } from './MessageContent';
import './ChatWindow.css';

interface ChatWindowProps {
  title: string;
  messages: Message[];
  loading: boolean;
  sending: boolean;
  input: string;
  model: string;
  onInputChange: (value: string) => void;
  onModelChange: (value: string) => void;
  onSend: () => void;
  onOpenSidebar?: () => void;
  showSidebarToggle?: boolean;
}

function formatTimestamp(ts: string) {
  return new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ChatWindow({
  title,
  messages,
  loading,
  sending,
  input,
  model,
  onInputChange,
  onModelChange,
  onSend,
  onOpenSidebar,
  showSidebarToggle = false,
}: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!sending && input.trim()) onSend();
    }
  }

  return (
    <main className="chat-window">
      <header className="chat-header">
        {showSidebarToggle && onOpenSidebar && (
          <button
            className="sidebar-toggle-main"
            onClick={onOpenSidebar}
            title="Open chats"
            aria-label="Open chats"
          >
            ☰
          </button>
        )}
        <h1>{title || 'New Chat'}</h1>
      </header>

      <div className="chat-messages">
        {loading && <p className="chat-placeholder">Loading messages...</p>}
        {!loading && messages.length === 0 && (
          <div className="chat-welcome">
            <p>Start a conversation</p>
            <span>Type a message below to chat with Ollama</span>
          </div>
        )}
        {!loading && messages.map((msg, i) => (
          <div key={i} className={`message message-${msg.role}`}>
            <div className="message-avatar">
              {msg.role === 'user' ? '👤' : '🤖'}
            </div>
            <div className="message-body">
              <div className="message-meta">
                <span className="message-role">
                  {msg.role === 'user' ? 'You' : 'Assistant'}
                </span>
                {msg.timestamp && (
                  <span className="message-time">
                    {formatTimestamp(msg.timestamp)}
                  </span>
                )}
              </div>
              <MessageContent content={msg.content} role={msg.role} />
            </div>
          </div>
        ))}
        {sending && (
          <div className="message message-assistant">
            <div className="message-avatar">🤖</div>
            <div className="message-body">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <footer className="chat-input-area">
        <div className="chat-input-row">
          <select
            className="model-select"
            value={model}
            onChange={(e) => onModelChange(e.target.value)}
          >
            <option value="llama2">llama2</option>
            <option value="llama3">llama3</option>
            <option value="mistral">mistral</option>
            <option value="codellama">codellama</option>
          </select>
          <textarea
            className="chat-input"
            placeholder="Type a message..."
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={sending}
          />
          <button
            className="btn-send"
            onClick={onSend}
            disabled={sending || !input.trim()}
          >
            Send
          </button>
        </div>
      </footer>
    </main>
  );
}
