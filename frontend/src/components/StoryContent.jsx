import { Fragment } from 'react';
import { parseInlineTokens, parseStoryBlocks } from '../utils/story';

function renderInline(text, keyPrefix) {
  return parseInlineTokens(text).map((token, index) => {
    const key = `${keyPrefix}-${index}`;
    if (token.type === 'bold') return <strong key={key}>{token.text}</strong>;
    if (token.type === 'italic') return <em key={key}>{token.text}</em>;
    if (token.type === 'code') return <code key={key}>{token.text}</code>;
    if (token.type === 'link') {
      return (
        <a key={key} href={token.href} target="_blank" rel="noopener noreferrer nofollow">
          {token.text}
        </a>
      );
    }
    return <Fragment key={key}>{token.text}</Fragment>;
  });
}

/** Renders a story body using Inkora's editorial reading typography. */
export default function StoryContent({ text }) {
  const blocks = parseStoryBlocks(text);

  return (
    <div className="article-body">
      {blocks.map((block, index) => {
        const key = `block-${index}`;
        if (block.type === 'h2') return <h2 key={key}>{renderInline(block.text, key)}</h2>;
        if (block.type === 'h3') return <h3 key={key}>{renderInline(block.text, key)}</h3>;
        if (block.type === 'quote') {
          return <blockquote key={key}>{renderInline(block.text, key)}</blockquote>;
        }
        if (block.type === 'ul') {
          return (
            <ul key={key}>
              {block.items.map((item, itemIndex) => (
                <li key={`${key}-${itemIndex}`}>{renderInline(item, `${key}-${itemIndex}`)}</li>
              ))}
            </ul>
          );
        }
        return <p key={key}>{renderInline(block.text, key)}</p>;
      })}
    </div>
  );
}
