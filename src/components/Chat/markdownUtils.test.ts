import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { preprocessMathMarkdown } from './markdownUtils';
import MarkdownRenderer from './MarkdownRenderer';
import MessageBubble from './MessageBubble';
import BabyFoxSummary from './BabyFoxSummary';

describe('preprocessMathMarkdown', () => {
  it('converts LaTeX inline and block delimiters outside code blocks', () => {
    const input = [
      'We cluster around \\( K \\) centroids.',
      '\\[\\sum_{i=1}^K x_i\\]',
      '```python\n# Keep \\(K\\) untouched in code\n```',
    ].join('\n');

    const output = preprocessMathMarkdown(input);
    expect(output).toContain('around $K$ centroids.');
    expect(output).toContain('$$\n\\sum_{i=1}^K x_i\n$$');
    expect(output).toContain('# Keep \\(K\\) untouched in code');
  });

  it('restores missing word spacing around inline math without touching currency', () => {
    expect(preprocessMathMarkdown('around$K$centroids')).toBe('around $K$ centroids');
    expect(preprocessMathMarkdown('Split into $K$ groups when Choosing $K$.')).toBe(
      'Split into $K$ groups when Choosing $K$.'
    );
    expect(preprocessMathMarkdown('costs $100 and $200 today')).toBe('costs $100 and $200 today');
  });

  it('collapses excessive blank lines', () => {
    expect(preprocessMathMarkdown('Line 1\n\n\n\nLine 2')).toBe('Line 1\n\nLine 2');
  });
});

describe('MarkdownRenderer', () => {
  it('renders GFM tables, checklists, KaTeX inline/block math, and highlighted code blocks', () => {
    const sample = [
      '### K-Means Overview',
      '',
      'Cluster around $K$ centroids using:',
      '',
      '$$',
      'J = \\sum_{i=1}^{K} \\|x_i - \\mu_k\\|^2',
      '$$',
      '',
      '| Step | Action |',
      '| :--- | :--- |',
      '| 1 | Assign points |',
      '',
      '- [x] Initialize centroids',
      '- [ ] Converge',
      '',
      '```python',
      'from sklearn.cluster import KMeans',
      '```',
    ].join('\n');

    const html = renderToStaticMarkup(
      React.createElement(MarkdownRenderer, { content: sample, variant: 'dark' })
    );

    expect(html).toContain('<h3>K-Means Overview</h3>');
    expect(html).toContain('around <span class="katex">');
    expect(html).toContain('</span> centroids');
    expect(html).toContain('katex-display');
    expect(html).toContain('<table>');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('language-python');
    expect(html).toContain('Copy');
  });

  it('renders mermaid code blocks via MermaidBlock without breaking SSR', () => {
    const sample = [
      '```mermaid',
      'flowchart TD',
      '  A["Initialize K centroids"] --> B["Assign points"]',
      '```',
    ].join('\n');

    const html = renderToStaticMarkup(
      React.createElement(MarkdownRenderer, { content: sample, variant: 'dark' })
    );

    expect(html).toContain('mermaid');
    expect(html).toContain('language-mermaid');
    expect(html).toContain('Initialize K centroids');
    expect(html).toContain('Copy');
  });

  it('renders referenced PDF figures inline inside MessageBubble', () => {
    const html = renderToStaticMarkup(
      React.createElement(MessageBubble, {
        role: 'assistant',
        content: '**K-Means uses the Elbow Method.**',
        images: [
          {
            url: '/rag/images/kmeans_p1_img1.png',
            source_name: 'K_Means.pdf',
            page_num: 1,
            caption: 'Figure 1: Elbow curve',
          },
        ],
        sources: [{ source_name: 'K_Means.pdf', page_num: 1 }],
        isDarkMode: true,
      })
    );

    expect(html).toContain('Referenced PDF Figures');
    expect(html).toContain('http://127.0.0.1:5002/rag/images/kmeans_p1_img1.png');
    expect(html).toContain('K_Means.pdf · Page 1');
  });

  it('renders user bubble inline math with surrounding spaces preserved', () => {
    const html = renderToStaticMarkup(
      React.createElement(MessageBubble, {
        role: 'user',
        content: 'Split into $K$ groups when Choosing $K$.',
        isDarkMode: true,
      })
    );

    expect(html).toContain('markdown-user');
    expect(html).toContain('into <span class="katex">');
    expect(html).toContain('</span> groups when Choosing <span class="katex">');
  });

  it('renders post-report action buttons inside BabyFoxSummary', () => {
    const html = renderToStaticMarkup(
      React.createElement(BabyFoxSummary, {
        summary: 'Good start!',
        score: 70,
        strengths: ['Centroid intuition'],
        improvements: ['Convergence criteria'],
        misconceptions: ['Confused inertia with silhouette score'],
        roundNumber: 1,
        onDismiss: () => {},
        onExplainGaps: () => {},
        onRetryWeakAreas: () => {},
        isDarkMode: true,
      })
    );

    expect(html).toContain('Explain My Gaps (Ask Dr. Fox)');
    expect(html).toContain('Retry Weak Areas (Round 2)');
  });
});
