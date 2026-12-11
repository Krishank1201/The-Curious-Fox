import { ReactNode, isValidElement } from 'react';

const CODE_SEGMENT_RE = /(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]+`)/g;

/**
 * Normalize single-dollar inline math pairs left-to-right so we never match
 * from a closing `$` of one expression to an opening `$` of the next.
 */
function normalizeInlineMathPairs(text: string): string {
  // Match `$ ... $` pairs left-to-right (skipping `$$` display math and escaped `\$`)
  const pairRe = /(?<!\\)(?<!\$)\$(?!\$)([^\n$]+?)(?<!\\)\$(?!\$)/g;
  let result = '';
  let lastIndex = 0;

  for (const match of text.matchAll(pairRe)) {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    const rawInner = match[1];
    const trimmedInner = rawInner.trim();

    // Skip currency-like patterns such as "$100 and $200" where the opening `$`
    // immediately precedes a digit and there is whitespace before the next `$`.
    const looksLikeCurrencyPair = /^\d[\d,.]*\s+/.test(rawInner);
    if (looksLikeCurrencyPair || !trimmedInner) {
      continue;
    }

    const beforeChunk = text.slice(lastIndex, start);
    const charBefore = start > 0 ? text[start - 1] : '';
    const charAfter = end < text.length ? text[end] : '';

    const needsSpaceBefore = /[A-Za-z0-9]/.test(charBefore);
    const needsSpaceAfter = /[A-Za-z]/.test(charAfter) && !/^\d[\d,.]*$/.test(trimmedInner);

    result += beforeChunk;
    if (needsSpaceBefore) result += ' ';
    result += `$${trimmedInner}$`;
    if (needsSpaceAfter) result += ' ';

    lastIndex = end;
  }

  result += text.slice(lastIndex);
  return result;
}

/**
 * Normalize LLM & user math delimiters and surrounding inline-math spacing outside code blocks.
 * - Converts `\[...\]` to `$$...$$` block math
 * - Converts `\(...\)` to `$...$` inline math
 * - Restores missing spaces around inline `$...$` when flanked by letters (e.g. `into$K$groups`)
 * - Preserves spaces around multiple inline math expressions on the same line (`into $K$ groups when Choosing $K$`)
 * - Collapses excessive blank lines (3+ -> 2)
 */
export function preprocessMathMarkdown(raw: string): string {
  if (!raw) return '';

  const normalizedNewlines = raw.replace(/\r\n/g, '\n');
  const segments = normalizedNewlines.split(CODE_SEGMENT_RE);

  return segments
    .map((segment, idx) => {
      // Odd indices are fenced or inline code segments; leave untouched.
      if (idx % 2 === 1) return segment;

      let out = segment;

      // Block math: \[ ... \] -> $$\n...\n$$
      out = out.replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner: string) => {
        return `\n$$\n${inner.trim()}\n$$\n`;
      });

      // Inline math: \( ... \) -> $...$
      out = out.replace(/\\\(([\s\S]*?)\\\)/g, (_m, inner: string) => {
        return `$${inner.trim()}$`;
      });

      // Safely normalize single-dollar inline math pairs left-to-right
      out = normalizeInlineMathPairs(out);

      // Collapse 3+ consecutive newlines to prevent huge vertical whitespace
      out = out.replace(/\n{3,}/g, '\n\n');

      return out;
    })
    .join('');
}

/**
 * Recursively extract plain text from React children (for copying highlighted code blocks).
 */
export function extractTextFromReactNode(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractTextFromReactNode).join('');
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractTextFromReactNode(node.props.children);
  }
  return '';
}
