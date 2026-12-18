import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDocBlocks, parseInlineTokens } from './docParser';

test('parseDocBlocks parses headings, tables with and without divider, blockquotes, lists, and hr', () => {
  const sample = `
| Founder | Ismaël |
| URL | https://apppiciviclegacy0989.pinet.com |

# 1. Vision

Paragraph line one
continues on line two.

## Stage 1

> **Core Thesis:**
> Capital creates monthly cash flow.

- **Item A:** First item
- **Item B:** Second item

1. Step one
2. Step two

| Col A | Col B |
|---|---|
| Row 1 | Value 1 |

---
`;

  const blocks = parseDocBlocks(sample);
  assert.equal(blocks[0].type, 'table');
  if (blocks[0].type === 'table') {
    assert.equal(blocks[0].headers.length, 0);
    assert.equal(blocks[0].rows.length, 2);
  }
  assert.deepEqual(blocks[1], { type: 'h1', text: '1. Vision' });
  assert.deepEqual(blocks[2], { type: 'p', text: 'Paragraph line one continues on line two.' });
  assert.deepEqual(blocks[3], { type: 'h2', text: 'Stage 1' });
  assert.deepEqual(blocks[4], {
    type: 'blockquote',
    lines: ['**Core Thesis:**', 'Capital creates monthly cash flow.'],
  });
  assert.equal(blocks[5].type, 'ul');
  assert.equal(blocks[6].type, 'ol');
  assert.equal(blocks[7].type, 'table');
  if (blocks[7].type === 'table') {
    assert.deepEqual(blocks[7].headers, ['Col A', 'Col B']);
    assert.deepEqual(blocks[7].rows, [['Row 1', 'Value 1']]);
  }
  assert.deepEqual(blocks[8], { type: 'hr' });
});

test('parseInlineTokens extracts bold text and clickable https links cleanly', () => {
  const tokens = parseInlineTokens('Visit **Mainnet** at (https://apppiciviclegacy0989.pinet.com).');
  assert.deepEqual(tokens, [
    { kind: 'text', text: 'Visit ' },
    { kind: 'bold', text: 'Mainnet' },
    { kind: 'text', text: ' at (' },
    { kind: 'link', url: 'https://apppiciviclegacy0989.pinet.com', trailing: ').' },
  ]);
});

test('parseInlineTokens handles single asterisks inside bold spans and multiple bold spans', () => {
  const tokens = parseInlineTokens('**Inside Pi Browser (*.pinet.com):** Mainnet mode vs **Demo**');
  assert.deepEqual(tokens, [
    { kind: 'bold', text: 'Inside Pi Browser (*.pinet.com):' },
    { kind: 'text', text: ' Mainnet mode vs ' },
    { kind: 'bold', text: 'Demo' },
  ]);
});
