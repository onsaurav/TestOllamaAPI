import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteConversation,
  getConversation,
  listConversations,
  renameConversation,
  sendMessage,
  startConversation,
} from '../api/chatApi';
import { useAuth } from '../context/AuthContext';
import type { Conversation, Message } from '../types';
import { resolveTitle, titleFromMessage } from '../utils/titleFromMessage';
import { ChatWindow } from './ChatWindow';
import { Sidebar } from './Sidebar';
import './ChatApp.css';

const SIDEBAR_COLLAPSED_KEY = 'sidebar_collapsed';
const MOBILE_BREAKPOINT = 768;

function readCollapsedPreference(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function ChatApp() {
  const { user, logout } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [title, setTitle] = useState('');
  const [input, setInput] = useState('');
  const [model, setModel] = useState('llama2');
  const [listLoading, setListLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(readCollapsedPreference);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(
    () => window.innerWidth <= MOBILE_BREAKPOINT
  );
  const loadingConvRef = useRef<string | null>(null);

  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth <= MOBILE_BREAKPOINT;
      setIsMobile(mobile);
      if (!mobile) setMobileSidebarOpen(false);
    };

    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  function toggleSidebarCollapse() {
    if (isMobile) {
      setMobileSidebarOpen((open) => !open);
      return;
    }

    setSidebarCollapsed((collapsed) => {
      const next = !collapsed;
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      return next;
    });
  }

  function openSidebar() {
    if (isMobile) {
      setMobileSidebarOpen(true);
      return;
    }
    setSidebarCollapsed(false);
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, 'false');
  }

  const refreshList = useCallback(async () => {
    const list = await listConversations();
    setConversations(list);
    return list;
  }, []);

  useEffect(() => {
    refreshList()
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load chats');
      })
      .finally(() => setListLoading(false));
  }, [refreshList]);

  const loadConversation = useCallback(async (id: string) => {
    loadingConvRef.current = id;
    setActiveId(id);
    setMessages([]);
    setTitle('');
    setSending(false);
    setChatLoading(true);
    setError('');
    try {
      const conv = await getConversation(id);
      if (loadingConvRef.current !== id) return;
      setMessages(conv.messages);
      setTitle(conv.title);
    } catch (err) {
      if (loadingConvRef.current !== id) return;
      setError(err instanceof Error ? err.message : 'Failed to load conversation');
    } finally {
      if (loadingConvRef.current === id) {
        setChatLoading(false);
      }
    }
  }, []);

  async function handleNewChat() {
    setError('');
    try {
      const conv = await startConversation('New Chat');
      await refreshList();
      loadingConvRef.current = conv.id;
      setActiveId(conv.id);
      setMessages([]);
      setTitle(conv.title);
      setInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start chat');
    }
  }

  async function handleSend() {
    if (!input.trim() || sending) return;

    let convId = activeId;

    if (!convId) {
      try {
        const conv = await startConversation('New Chat');
        convId = conv.id;
        loadingConvRef.current = convId;
        setActiveId(convId);
        setTitle(conv.title);
        await refreshList();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to start chat');
        return;
      }
    }

    const userMessage = input.trim();
    const isFirstMessage = messages.length === 0;
    const chatTitle = titleFromMessage(userMessage);

    setInput('');
    setSending(true);
    setError('');

    const optimistic: Message = {
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);

    if (isFirstMessage) {
      setTitle(chatTitle);
    }

    try {
      const response = await sendMessage(convId, userMessage, model);
      const resolvedTitle = resolveTitle(response.title, chatTitle);

      setMessages(response.messages);
      setTitle(resolvedTitle);
      await refreshList();
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m !== optimistic));
      setInput(userMessage);
      if (isFirstMessage) setTitle('');
      await refreshList().catch(() => undefined);
      setError(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSending(false);
    }
  }

  async function handleDelete(id: string) {
    setError('');
    try {
      await deleteConversation(id);

      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        setActiveId(null);
        setMessages([]);
        setTitle('');
      }

      await refreshList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete chat');
      await refreshList().catch(() => undefined);
      throw err;
    }
  }

  async function handleRename(id: string, newTitle: string) {
    const trimmed = newTitle.trim();
    if (!trimmed) return;

    setError('');
    try {
      const updated = await renameConversation(id, trimmed);

      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...updated } : c))
      );
      if (activeId === id) setTitle(updated.title);
      await refreshList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename chat');
      await refreshList().catch(() => undefined);
      throw err;
    }
  }

  const showSidebarToggle = isMobile || sidebarCollapsed;

  return (
    <div className={`chat-app${sidebarCollapsed && !isMobile ? ' sidebar-collapsed' : ''}`}>
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        loading={listLoading}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        isMobile={isMobile}
        onSelect={loadConversation}
        onNewChat={handleNewChat}
        onDelete={handleDelete}
        onRename={handleRename}
        onToggleCollapse={toggleSidebarCollapse}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        username={user?.username ?? ''}
        onLogout={logout}
      />
      <div className="chat-main">
        {error && (
          <div className="error-banner">
            {error}
            <button onClick={() => setError('')}>×</button>
          </div>
        )}
        <ChatWindow
          title={title}
          messages={messages}
          loading={chatLoading}
          sending={sending}
          input={input}
          model={model}
          onInputChange={setInput}
          onModelChange={setModel}
          onSend={handleSend}
          onOpenSidebar={openSidebar}
          showSidebarToggle={showSidebarToggle}
        />
      </div>
    </div>
  );
}
