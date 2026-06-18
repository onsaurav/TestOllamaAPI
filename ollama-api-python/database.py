import sqlite3
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from typing import List, Optional
from uuid import uuid4

from config import settings
from models import Conversation, Message


def _parse_dt(value: str) -> datetime:
    return datetime.fromisoformat(value)


def _format_dt(value: datetime) -> str:
    return value.isoformat()


def _ensure_db_dir() -> None:
    Path(settings.DATABASE_PATH).parent.mkdir(parents=True, exist_ok=True)


@contextmanager
def get_db():
    conn = sqlite3.connect(settings.DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    _ensure_db_dir()
    with get_db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                conversation_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_messages_conversation_id
                ON messages(conversation_id);
            """
        )


def _row_to_message(row: sqlite3.Row) -> Message:
    return Message(
        role=row["role"],
        content=row["content"],
        timestamp=_parse_dt(row["timestamp"]),
    )


def _fetch_messages(conn: sqlite3.Connection, conversation_id: str) -> List[Message]:
    rows = conn.execute(
        """
        SELECT role, content, timestamp
        FROM messages
        WHERE conversation_id = ?
        ORDER BY id ASC
        """,
        (conversation_id,),
    ).fetchall()
    return [_row_to_message(row) for row in rows]


def _row_to_conversation(row: sqlite3.Row, messages: Optional[List[Message]] = None) -> Conversation:
    return Conversation(
        id=row["id"],
        title=row["title"],
        created_at=_parse_dt(row["created_at"]),
        updated_at=_parse_dt(row["updated_at"]),
        messages=messages if messages is not None else [],
    )


def create_conversation_record(title: str) -> Conversation:
    now = datetime.utcnow()
    conversation = Conversation(
        id=str(uuid4()),
        title=title,
        created_at=now,
        updated_at=now,
        messages=[],
    )

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO conversations (id, title, created_at, updated_at)
            VALUES (?, ?, ?, ?)
            """,
            (
                conversation.id,
                conversation.title,
                _format_dt(conversation.created_at),
                _format_dt(conversation.updated_at),
            ),
        )

    return conversation


def get_conversation_record(conversation_id: str) -> Optional[Conversation]:
    with get_db() as conn:
        row = conn.execute(
            "SELECT id, title, created_at, updated_at FROM conversations WHERE id = ?",
            (conversation_id,),
        ).fetchone()
        if row is None:
            return None
        messages = _fetch_messages(conn, conversation_id)
        return _row_to_conversation(row, messages)


def list_conversation_records() -> List[Conversation]:
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT id, title, created_at, updated_at
            FROM conversations
            ORDER BY updated_at DESC
            """
        ).fetchall()
        return [_row_to_conversation(row) for row in rows]


def update_conversation_record(
    conversation_id: str,
    title: str,
    updated_at: datetime,
) -> Optional[Conversation]:
    with get_db() as conn:
        result = conn.execute(
            """
            UPDATE conversations
            SET title = ?, updated_at = ?
            WHERE id = ?
            """,
            (title, _format_dt(updated_at), conversation_id),
        )
        if result.rowcount == 0:
            return None

        row = conn.execute(
            "SELECT id, title, created_at, updated_at FROM conversations WHERE id = ?",
            (conversation_id,),
        ).fetchone()
        messages = _fetch_messages(conn, conversation_id)
        return _row_to_conversation(row, messages)


def delete_conversation_record(conversation_id: str) -> bool:
    with get_db() as conn:
        result = conn.execute(
            "DELETE FROM conversations WHERE id = ?",
            (conversation_id,),
        )
        return result.rowcount > 0


def add_message_record(conversation_id: str, message: Message) -> None:
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO messages (conversation_id, role, content, timestamp)
            VALUES (?, ?, ?, ?)
            """,
            (
                conversation_id,
                message.role,
                message.content,
                _format_dt(message.timestamp),
            ),
        )
