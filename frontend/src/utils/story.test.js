import { describe, expect, it } from 'vitest';
import { parseInlineTokens, parseStoryBlocks } from './story';

describe('parseStoryBlocks', () => {
  it('groups paragraph lines and splits on blank lines', () => {
    const blocks = parseStoryBlocks('First line\nsecond line.\n\nSecond paragraph.');
    expect(blocks).toEqual([
      { type: 'p', text: 'First line second line.' },
      { type: 'p', text: 'Second paragraph.' },
    ]);
  });

  it('recognises headings, quotes and lists', () => {
    const text = ['## Section', 'Body text.', '### Detail', '> A quote', '- one', '- two'].join('\n');
    expect(parseStoryBlocks(text)).toEqual([
      { type: 'h2', text: 'Section' },
      { type: 'p', text: 'Body text.' },
      { type: 'h3', text: 'Detail' },
      { type: 'quote', text: 'A quote' },
      { type: 'ul', items: ['one', 'two'] },
    ]);
  });

  it('treats raw HTML as plain text', () => {
    const blocks = parseStoryBlocks('<script>alert(1)</script> & <b>bold</b>');
    expect(blocks).toEqual([{ type: 'p', text: '<script>alert(1)</script> & <b>bold</b>' }]);
  });

  it('normalises CRLF line endings and handles empty input', () => {
    expect(parseStoryBlocks('Line one\r\n\r\nLine two')).toEqual([
      { type: 'p', text: 'Line one' },
      { type: 'p', text: 'Line two' },
    ]);
    expect(parseStoryBlocks('')).toEqual([]);
    expect(parseStoryBlocks(null)).toEqual([]);
  });
});

describe('parseInlineTokens', () => {
  it('splits inline markdown into typed tokens', () => {
    const tokens = parseInlineTokens('A **bold** move, an *italic* word, `code` and [a link](https://example.com).');
    expect(tokens).toEqual([
      { type: 'text', text: 'A ' },
      { type: 'bold', text: 'bold' },
      { type: 'text', text: ' move, an ' },
      { type: 'italic', text: 'italic' },
      { type: 'text', text: ' word, ' },
      { type: 'code', text: 'code' },
      { type: 'text', text: ' and ' },
      { type: 'link', text: 'a link', href: 'https://example.com' },
      { type: 'text', text: '.' },
    ]);
  });

  it('only treats http(s) links as links', () => {
    const unsafe = parseInlineTokens('[bad](javascript:alert(1))');
    expect(unsafe.some((token) => token.type === 'link')).toBe(false);
    expect(unsafe.map((token) => token.text).join('')).toBe('[bad](javascript:alert(1))');
    expect(parseInlineTokens('[ok](http://example.com)')).toEqual([
      { type: 'link', text: 'ok', href: 'http://example.com' },
    ]);
  });

  it('returns plain text unchanged', () => {
    expect(parseInlineTokens('Nothing special here.')).toEqual([
      { type: 'text', text: 'Nothing special here.' },
    ]);
  });
});
