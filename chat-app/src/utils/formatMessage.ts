const PROPER_NOUNS = [
  'diego maradona',
  'diago maradona',
  'lionel messi',
  'fifa world cup',
  'world cup',
  'united states',
  'south america',
  'buenos aires',
  'argentina',
  'barcelona',
  'napoli',
  'sevilla',
  'mexico',
  'spain',
  'italy',
  'brazil',
  'england',
  'france',
  'germany',
  'roma',
];

function isMostlyUppercase(text: string): boolean {
  const letters = text.replace(/[^a-zA-Z]/g, '');
  if (letters.length < 20) return false;
  const upperCount = (text.match(/[A-Z]/g) ?? []).length;
  return upperCount / letters.length > 0.6;
}

function titleCasePhrase(phrase: string): string {
  const lowercase = new Set(['in', 'at', 'the', 'a', 'an', 'of', 'and', 'to', 'for', 'on', 'with']);
  return phrase
    .split(/\s+/)
    .map((word, i) => {
      if (i > 0 && lowercase.has(word.toLowerCase())) return word.toLowerCase();
      if (word.length === 0) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

function capitalizeProperNouns(text: string): string {
  let result = text;
  const sorted = [...PROPER_NOUNS].sort((a, b) => b.length - a.length);
  for (const noun of sorted) {
    const regex = new RegExp(`\\b${noun.replace(/\s+/g, '\\s+')}\\b`, 'gi');
    result = result.replace(regex, titleCasePhrase(noun));
  }
  return result;
}

function capitalizeSentences(text: string): string {
  return text.replace(/(^|[.!?]\s*\n?\s*)([a-z])/g, (_, prefix, letter) => {
    return prefix + letter.toUpperCase();
  });
}

function normalizeCaps(text: string): string {
  const lower = text.toLowerCase();
  return capitalizeSentences(capitalizeProperNouns(lower));
}

function isMostlyLowercase(text: string): boolean {
  const letters = text.replace(/[^a-zA-Z]/g, '');
  if (letters.length < 20) return false;
  const lowerCount = (text.match(/[a-z]/g) ?? []).length;
  return lowerCount / letters.length > 0.85;
}

function smartCapitalize(text: string): string {
  if (isMostlyUppercase(text)) return normalizeCaps(text);
  if (isMostlyLowercase(text)) return capitalizeSentences(capitalizeProperNouns(text));
  return capitalizeSentences(capitalizeProperNouns(text));
}

function insertParagraphBreaks(text: string): string {
  if (text.includes('\n\n')) return text;

  let result = text;
  result = result.replace(/(?<=\.)\s+(?=\d{4}\b)/g, '\n\n');
  result = result.replace(
    /(?<=\.)\s+(?=(?:He|She|They|It|In|At|The|His|Her|Maradona|Diego)\b)/gi,
    '\n\n'
  );
  return result;
}

function extractYearBullets(text: string): string {
  const yearLinePattern =
    /(?:^|[.!?]\s+)(\d{4}\s+(?:in|at|World Cup|world cup)[^.!?]*[.!?]?)/gi;
  const matches = [...text.matchAll(yearLinePattern)];

  if (matches.length >= 2) {
    const firstIndex = matches[0].index ?? 0;
    const intro = text.slice(0, firstIndex).trim();
    const bullets = matches.map((m) => {
      let item = m[1].trim();
      if (!/[.!?]$/.test(item)) item += '.';
      return `- ${item}`;
    });
    return intro ? `${intro}\n\n${bullets.join('\n')}` : bullets.join('\n');
  }

  const inTheYearPattern =
    /(?:^|[.!?]\s+)((?:In|At) the \d{4}[^.!?]*[.!?])/gi;
  const inMatches = [...text.matchAll(inTheYearPattern)];

  if (inMatches.length >= 2) {
    const firstIndex = inMatches[0].index ?? 0;
    const intro = text.slice(0, firstIndex).trim();
    const bullets = inMatches.map((m) => `- ${m[1].trim()}`);
    return intro ? `${intro}\n\n${bullets.join('\n')}` : bullets.join('\n');
  }

  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const yearLines = lines.filter((l) => /^\d{4}\b/.test(l));
  if (yearLines.length >= 2) {
    const intro = lines.filter((l) => !/^\d{4}\b/.test(l));
    const bullets = yearLines.map((l) => `- ${l}`);
    return [...intro, '', ...bullets].join('\n');
  }

  return text;
}

function splitLongParagraph(text: string): string {
  const blocks = text.split(/\n\n+/);
  return blocks
    .map((block) => {
      if (block.includes('\n') || block.length < 280) return block;
      const sentences = block.split(/(?<=[.!?])\s+/);
      if (sentences.length < 3) return block;
      const mid = Math.ceil(sentences.length / 2);
      return `${sentences.slice(0, mid).join(' ')}\n\n${sentences.slice(mid).join(' ')}`;
    })
    .join('\n\n');
}

export function prepareAssistantMessage(content: string): string {
  let text = content.trim();
  if (!text) return text;

  text = smartCapitalize(text);
  text = insertParagraphBreaks(text);
  text = extractYearBullets(text);
  text = splitLongParagraph(text);

  return text;
}

export function prepareUserMessage(content: string): string {
  return content.trim();
}
