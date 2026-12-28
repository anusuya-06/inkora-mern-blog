import { describe, expect, it } from 'vitest';
import {
  excerpt,
  formatBytes,
  formatDate,
  formatNumber,
  formatRelativeTime,
  formatShortDate,
  getAuthor,
  getInitials,
  getReadingTime,
  getWordCount,
  pluralize,
  stripMarkdown,
} from './format';

describe('formatDate / formatShortDate', () => {
  it('formats a long editorial date', () => {
    expect(formatDate(new Date(2026, 11, 26, 12, 0, 0))).toBe('December 26, 2026');
  });

  it('formats a compact date', () => {
    expect(formatShortDate(new Date(2026, 0, 5, 12, 0, 0))).toBe('Jan 5, 2026');
  });

  it('returns an empty string for invalid input', () => {
    expect(formatDate('not-a-date')).toBe('');
    expect(formatDate(null)).toBe('');
    expect(formatShortDate(undefined)).toBe('');
    expect(formatDate('')).toBe('');
  });
});

describe('formatRelativeTime', () => {
  const now = new Date(2026, 11, 28, 12, 0, 0).getTime();

  it('handles very recent timestamps', () => {
    expect(formatRelativeTime(now - 10 * 1000, now)).toBe('Just now');
  });

  it('formats minutes, hours and days', () => {
    expect(formatRelativeTime(now - 12 * 60 * 1000, now)).toBe('12 min ago');
    expect(formatRelativeTime(now - 5 * 60 * 60 * 1000, now)).toBe('5 h ago');
    expect(formatRelativeTime(now - 26 * 60 * 60 * 1000, now)).toBe('1 day ago');
    expect(formatRelativeTime(now - 3 * 24 * 60 * 60 * 1000, now)).toBe('3 days ago');
  });

  it('falls back to a full date after a week', () => {
    expect(formatRelativeTime(now - 10 * 24 * 60 * 60 * 1000, now)).toBe('December 18, 2026');
  });
});

describe('stripMarkdown', () => {
  it('removes headings, quotes, bullets and inline markers', () => {
    const text = '## Heading\n\n> A **bold** quote with *style*\n\n- item `one`\n- [link](https://example.com)';
    expect(stripMarkdown(text)).toBe('Heading A bold quote with style item one link');
  });

  it('handles non-string input safely', () => {
    expect(stripMarkdown(null)).toBe('');
    expect(stripMarkdown(undefined)).toBe('');
  });
});

describe('excerpt', () => {
  it('returns short text unchanged and collapses whitespace', () => {
    expect(excerpt('  Short   text\n\nhere  ', 50)).toBe('Short text here');
  });

  it('truncates at a word boundary with an ellipsis', () => {
    const text = 'One two three four five six seven eight nine ten';
    const result = excerpt(text, 28);
    expect(result.endsWith('…')).toBe(true);
    expect(result.length).toBeLessThanOrEqual(28);
    expect(result).toBe('One two three four five…');
  });

  it('strips markdown before measuring', () => {
    expect(excerpt('## Title\n\nSome **bold** words', 100)).toBe('Title Some bold words');
  });
});

describe('word count and reading time', () => {
  it('counts words separated by any whitespace', () => {
    expect(getWordCount('')).toBe(0);
    expect(getWordCount('   \n  ')).toBe(0);
    expect(getWordCount('one two  three\nfour')).toBe(4);
    expect(getWordCount(42)).toBe(0);
  });

  it('estimates reading time at 200 words per minute with a one minute minimum', () => {
    expect(getReadingTime('')).toBe(1);
    expect(getReadingTime(Array.from({ length: 200 }, () => 'word').join(' '))).toBe(1);
    expect(getReadingTime(Array.from({ length: 201 }, () => 'word').join(' '))).toBe(2);
    expect(getReadingTime(Array.from({ length: 1000 }, () => 'word').join(' '))).toBe(5);
  });
});

describe('getInitials', () => {
  it('builds initials from usernames and names', () => {
    expect(getInitials('maya_iyer')).toBe('MI');
    expect(getInitials('Maya Iyer')).toBe('MI');
    expect(getInitials('kofi')).toBe('KO');
    expect(getInitials('a')).toBe('A');
    expect(getInitials('')).toBe('?');
    expect(getInitials(null)).toBe('?');
  });
});

describe('small helpers', () => {
  it('formats numbers with thousands separators', () => {
    expect(formatNumber(1234567)).toBe('1,234,567');
    expect(formatNumber('bad')).toBe('0');
  });

  it('pluralizes correctly', () => {
    expect(pluralize(1, 'story', 'stories')).toBe('story');
    expect(pluralize(0, 'story', 'stories')).toBe('stories');
    expect(pluralize(2, 'comment')).toBe('comments');
  });

  it('formats byte sizes', () => {
    expect(formatBytes(0)).toBe('0 KB');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
  });

  it('resolves populated and raw post authors', () => {
    expect(getAuthor(null)).toBeNull();
    expect(getAuthor({ userId: 'abc' })).toEqual({
      _id: 'abc',
      username: 'Unknown author',
      profilePicture: '',
    });
    expect(getAuthor({ userId: { _id: 'x', username: 'maya' } })).toEqual({ _id: 'x', username: 'maya' });
  });
});
