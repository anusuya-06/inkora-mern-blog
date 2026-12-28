/**
 * A tiny, dependency-free markdown subset for story bodies.
 * Supported: paragraphs, "## " and "### " headings, "> " quotes, "- " lists,
 * **bold**, *italic*, `code` and [text](https://…) links.
 * Everything is rendered as React text nodes, so raw HTML can never execute.
 */
export function parseStoryBlocks(text) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let paragraph = [];
  let list = null;
  let quote = null;

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: 'p', text: paragraph.join(' ') });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list && list.length > 0) blocks.push({ type: 'ul', items: list });
    list = null;
  };
  const flushQuote = () => {
    if (quote && quote.length > 0) blocks.push({ type: 'quote', text: quote.join(' ') });
    quote = null;
  };
  const flushAll = () => {
    flushParagraph();
    flushList();
    flushQuote();
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushAll();
      continue;
    }
    if (line.startsWith('### ')) {
      flushAll();
      blocks.push({ type: 'h3', text: line.slice(4).trim() });
      continue;
    }
    if (line.startsWith('## ') || line.startsWith('# ')) {
      flushAll();
      blocks.push({ type: 'h2', text: line.replace(/^#{1,2}\s+/, '').trim() });
      continue;
    }
    if (line.startsWith('> ')) {
      flushParagraph();
      flushList();
      if (!quote) quote = [];
      quote.push(line.slice(2).trim());
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      flushParagraph();
      flushQuote();
      if (!list) list = [];
      list.push(line.replace(/^[-*]\s+/, '').trim());
      continue;
    }
    flushList();
    flushQuote();
    paragraph.push(line);
  }
  flushAll();
  return blocks;
}

/**
 * Splits inline markdown into plain strings and lightweight token objects:
 * { type: 'bold' | 'italic' | 'code' | 'link', text, href? }.
 */
export function parseInlineTokens(text) {
  const pattern = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;
  const tokens = [];
  let lastIndex = 0;
  let match = pattern.exec(text);
  while (match !== null) {
    if (match.index > lastIndex) tokens.push({ type: 'text', text: text.slice(lastIndex, match.index) });
    const token = match[0];
    if (token.startsWith('**')) {
      tokens.push({ type: 'bold', text: token.slice(2, -2) });
    } else if (token.startsWith('`')) {
      tokens.push({ type: 'code', text: token.slice(1, -1) });
    } else if (token.startsWith('[')) {
      const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      if (link && /^https?:\/\//i.test(link[2])) {
        tokens.push({ type: 'link', text: link[1], href: link[2] });
      } else {
        tokens.push({ type: 'text', text: token });
      }
    } else {
      tokens.push({ type: 'italic', text: token.slice(1, -1) });
    }
    lastIndex = pattern.lastIndex;
    match = pattern.exec(text);
  }
  if (lastIndex < text.length) tokens.push({ type: 'text', text: text.slice(lastIndex) });
  return tokens;
}
