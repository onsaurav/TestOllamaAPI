export function titleFromMessage(message: string, maxLen = 50): string {
  const text = message.trim().replace(/\n/g, ' ');
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen).trimEnd() + '...';
}

export function isPlaceholderTitle(title: string): boolean {
  const trimmed = title.trim();
  return trimmed === 'New Chat' || trimmed.endsWith("'s Chat");
}

export function resolveTitle(serverTitle: string, fallbackTitle: string): string {
  if (!serverTitle.trim()) return fallbackTitle;
  if (isPlaceholderTitle(serverTitle) && !isPlaceholderTitle(fallbackTitle)) {
    return fallbackTitle;
  }
  return serverTitle;
}
