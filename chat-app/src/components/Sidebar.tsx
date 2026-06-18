import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import type { Conversation } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import './Sidebar.css';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  loading: boolean;
  collapsed: boolean;
  mobileOpen: boolean;
  isMobile: boolean;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => Promise<void>;
  onRename: (id: string, title: string) => Promise<void>;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  username: string;
  onLogout: () => void;
}

function formatTime(dateStr?: string) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function chatInitial(title: string) {
  const trimmed = title.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
}

interface ChatItemProps {
  conv: Conversation;
  active: boolean;
  collapsed: boolean;
  pendingDelete: boolean;
  onSelect: (id: string) => void;
  onRequestDelete: (conv: Conversation) => void;
  onRename: (id: string, title: string) => Promise<void>;
}

function ChatItem({
  conv,
  active,
  collapsed,
  pendingDelete,
  onSelect,
  onRequestDelete,
  onRename,
}: ChatItemProps) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(conv.title);
  const inputRef = useRef<HTMLInputElement>(null);
  const savingRef = useRef(false);

  useEffect(() => {
    if (!editing) setEditValue(conv.title);
  }, [conv.title, editing]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  function startEdit(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setEditValue(conv.title);
    setEditing(true);
  }

  async function saveEdit() {
    if (savingRef.current) return;

    const trimmed = editValue.trim();
    if (!trimmed) {
      setEditValue(conv.title);
      setEditing(false);
      return;
    }

    if (trimmed === conv.title) {
      setEditing(false);
      return;
    }

    savingRef.current = true;
    try {
      await onRename(conv.id, trimmed);
      setEditing(false);
    } catch {
      setEditValue(conv.title);
      setEditing(false);
    } finally {
      savingRef.current = false;
    }
  }

  function cancelEdit() {
    if (savingRef.current) return;
    setEditValue(conv.title);
    setEditing(false);
  }

  function handleEditKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      void saveEdit();
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
    }
  }

  function preventBlur(e: MouseEvent) {
    e.preventDefault();
  }

  function handleDelete(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    onRequestDelete(conv);
  }

  return (
    <div
      className={`sidebar-item ${active ? 'active' : ''}${pendingDelete ? ' pending-delete' : ''}`}
      onClick={() => !editing && onSelect(conv.id)}
      title={collapsed ? conv.title : undefined}
    >
      {collapsed && (
        <span className="sidebar-item-avatar" aria-hidden="true">
          {chatInitial(conv.title)}
        </span>
      )}

      {!collapsed && (
        <>
          <div className="sidebar-item-content">
            {editing ? (
              <div className="sidebar-item-edit-row" onClick={(e) => e.stopPropagation()}>
                <input
                  ref={inputRef}
                  className="sidebar-item-edit"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={() => void saveEdit()}
                  onKeyDown={handleEditKeyDown}
                  aria-label="Edit chat title"
                />
                <div className="sidebar-item-edit-actions">
                  <button
                    type="button"
                    className="btn-edit-save"
                    onMouseDown={preventBlur}
                    onClick={() => void saveEdit()}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn-edit-cancel"
                    onMouseDown={preventBlur}
                    onClick={cancelEdit}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <span className="sidebar-item-title">{conv.title}</span>
            )}
            <span className="sidebar-item-time">
              {formatTime(conv.updated_at || conv.created_at)}
            </span>
          </div>

          <div className="sidebar-item-actions">
            <button
              className="btn-item-action btn-edit"
              onMouseDown={preventBlur}
              onClick={startEdit}
              title="Rename chat"
              aria-label="Rename chat"
            >
              ✎
            </button>
            <button
              className={`btn-item-action btn-delete${pendingDelete ? ' armed' : ''}`}
              onMouseDown={preventBlur}
              onClick={handleDelete}
              title="Delete chat"
              aria-label="Delete chat"
            >
              🗑
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function Sidebar({
  conversations,
  activeId,
  loading,
  collapsed,
  mobileOpen,
  isMobile,
  onSelect,
  onNewChat,
  onDelete,
  onRename,
  onToggleCollapse,
  onCloseMobile,
  username,
  onLogout,
}: SidebarProps) {
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const sidebarClass = [
    'sidebar',
    collapsed && !isMobile ? 'collapsed' : '',
    isMobile && mobileOpen ? 'mobile-open' : '',
    isMobile ? 'mobile' : '',
  ]
    .filter(Boolean)
    .join(' ');

  function handleSelect(id: string) {
    onSelect(id);
    if (isMobile) onCloseMobile();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return;

    setIsDeleting(true);
    try {
      await onDelete(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete chat?"
        description="You are about to permanently remove this conversation and all of its messages."
        highlight={deleteTarget?.title}
        confirmLabel="Delete chat"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
      />

      {isMobile && mobileOpen && (
        <button
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
        />
      )}

      <aside className={sidebarClass}>
        <div className="sidebar-header">
          {!collapsed && <h2>Chats</h2>}
          <div className="sidebar-header-actions">
            <button
              className="btn-icon"
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isMobile ? '×' : collapsed ? '»' : '«'}
            </button>
            <button className="btn-icon btn-new" onClick={onNewChat} title="New chat">
              +
            </button>
          </div>
        </div>

        <div className="sidebar-list">
          {loading && conversations.length === 0 && !collapsed && (
            <p className="sidebar-empty">Loading...</p>
          )}
          {!loading && conversations.length === 0 && !collapsed && (
            <p className="sidebar-empty">No conversations yet</p>
          )}
          {conversations.map((conv) => (
            <ChatItem
              key={conv.id}
              conv={conv}
              active={conv.id === activeId}
              collapsed={collapsed && !isMobile}
              pendingDelete={deleteTarget?.id === conv.id}
              onSelect={handleSelect}
              onRequestDelete={setDeleteTarget}
              onRename={onRename}
            />
          ))}
        </div>

        <div className="sidebar-footer">
          {!collapsed && <span className="sidebar-user">{username}</span>}
          {collapsed && !isMobile && (
            <span className="sidebar-user-avatar" title={username}>
              {username.charAt(0).toUpperCase()}
            </span>
          )}
          {!collapsed && (
            <button className="btn-logout" onClick={onLogout}>
              Logout
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
