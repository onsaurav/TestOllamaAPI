import { type ReactNode } from 'react';
import { prepareAssistantMessage, prepareUserMessage } from '../utils/formatMessage';
import './MessageContent.css';

interface MessageContentProps {
  content: string;
  role: 'user' | 'assistant';
}

function formatInline(text: string): ReactNode[] {
  const parts = text.split(/(\b(?:19|20)\d{2}\b|\b\d+\s+(?:goals?|games?|matches?)\b)/gi);

  return parts.map((part, i) => {
    if (/^(?:19|20)\d{2}$/.test(part)) {
      return (
        <strong key={i} className="msg-year">
          {part}
        </strong>
      );
    }
    if (/^\d+\s+(?:goals?|games?|matches?)$/i.test(part)) {
      return (
        <span key={i} className="msg-stat">
          {part}
        </span>
      );
    }
    return part;
  });
}

function renderParagraphs(text: string) {
  const blocks = text.split(/\n\n+/);

  return blocks.map((block, i) => {
    const lines = block.split('\n').filter((l) => l.trim());
    const isList =
      lines.length > 0 && lines.every((l) => /^[-*•]\s/.test(l.trim()));

    if (isList) {
      return (
        <ul key={i} className="msg-list">
          {lines.map((line, j) => (
            <li key={j}>{formatInline(line.replace(/^[-*•]\s*/, ''))}</li>
          ))}
        </ul>
      );
    }

    if (lines.length > 1) {
      const hasBullets = lines.some((l) => /^[-*•]\s/.test(l.trim()));
      if (hasBullets) {
        return (
          <div key={i} className="msg-mixed">
            {lines.map((line, j) => {
              const trimmed = line.trim();
              if (/^[-*•]\s/.test(trimmed)) {
                return (
                  <ul key={j} className="msg-list msg-list-inline">
                    <li>{formatInline(trimmed.replace(/^[-*•]\s*/, ''))}</li>
                  </ul>
                );
              }
              return <p key={j}>{formatInline(trimmed)}</p>;
            })}
          </div>
        );
      }

      return (
        <div key={i} className="msg-lines">
          {lines.map((line, j) => (
            <p key={j}>{formatInline(line.trim())}</p>
          ))}
        </div>
      );
    }

    return <p key={i}>{formatInline(block.trim())}</p>;
  });
}

export function MessageContent({ content, role }: MessageContentProps) {
  const text =
    role === 'assistant'
      ? prepareAssistantMessage(content)
      : prepareUserMessage(content);

  return (
    <div className={`message-content message-content-${role}`}>
      {renderParagraphs(text)}
    </div>
  );
}
