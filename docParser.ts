export type DocBlock =
  | { type: 'hr' }
  | { type: 'h1'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'p'; text: string };

export type InlineToken =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'link'; url: string; trailing: string };

function isTableDivider(cells: string[]): boolean {
  return cells.length > 0 && cells.every((c) => /^:?-+:?$/.test(c.trim()));
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

export function parseDocBlocks(rawText: string): DocBlock[] {
  const lines = String(rawText || '').replace(/\r\n?/g, '\n').split('\n');
  const blocks: DocBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^-{3,}$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    if (/^###\s+/.test(trimmed)) {
      blocks.push({ type: 'h3', text: trimmed.replace(/^###\s+/, '') });
      i += 1;
      continue;
    }

    if (/^##\s+/.test(trimmed)) {
      blocks.push({ type: 'h2', text: trimmed.replace(/^##\s+/, '') });
      i += 1;
      continue;
    }

    if (/^#\s+/.test(trimmed)) {
      blocks.push({ type: 'h1', text: trimmed.replace(/^#\s+/, '') });
      i += 1;
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const qLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', lines: qLines });
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.includes('|', 1)) {
      const tableRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableRows.push(splitTableRow(lines[i]));
        i += 1;
      }
      if (tableRows.length >= 2 && isTableDivider(tableRows[1])) {
        blocks.push({
          type: 'table',
          headers: tableRows[0],
          rows: tableRows.slice(2),
        });
      } else {
        blocks.push({
          type: 'table',
          headers: [],
          rows: tableRows,
        });
      }
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    const paraParts: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        /^-{3,}$/.test(cur) ||
        /^#{1,3}\s+/.test(cur) ||
        /^>\s?/.test(cur) ||
        (cur.startsWith('|') && cur.includes('|', 1)) ||
        /^[-*]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur)
      ) {
        break;
      }
      paraParts.push(cur);
      i += 1;
    }
    if (paraParts.length > 0) {
      blocks.push({ type: 'p', text: paraParts.join(' ') });
    }
  }

  return blocks;
}

export function parseInlineTokens(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern = /(\*\*(?:(?!\*\*).)+\*\*|https?:\/\/[^\s<>"']+)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push({ kind: 'text', text: text.slice(lastIdx, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ kind: 'bold', text: raw.slice(2, -2) });
    } else {
      const cleaned = raw.replace(/[.,);:!?]+$/, '');
      const trailing = raw.slice(cleaned.length);
      tokens.push({ kind: 'link', url: cleaned, trailing });
    }
    lastIdx = match.index + raw.length;
  }

  if (lastIdx < text.length) {
    tokens.push({ kind: 'text', text: text.slice(lastIdx) });
  }

  return tokens;
}
