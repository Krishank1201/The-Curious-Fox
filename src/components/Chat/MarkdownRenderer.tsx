import React, { useState, isValidElement } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import { Check, Copy } from 'lucide-react';
import MermaidBlock from './MermaidBlock';
import { extractTextFromReactNode, preprocessMathMarkdown } from './markdownUtils';

interface MarkdownRendererProps {
  content: string;
  variant: 'dark' | 'light' | 'user';
}

interface CodeBlockProps {
  children: React.ReactNode;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ children }) => {
  const [copied, setCopied] = useState(false);

  let language = 'code';
  if (isValidElement<{ className?: string }>(children) && children.props.className) {
    const match = children.props.className.match(/language-([\w-]+)/);
    if (match) {
      language = match[1];
    }
  }

  const rawCode = extractTextFromReactNode(children).replace(/\n$/, '');

  if (language.toLowerCase() === 'mermaid') {
    return <MermaidBlock code={rawCode} />;
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="markdown-code-block">
      <div className="markdown-code-header">
        <span className="font-mono uppercase tracking-wider text-[11px] opacity-80">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/10 hover:bg-orange-500/80 hover:text-white transition-colors text-[11px]"
          aria-label="Copy code"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  );
};

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, variant }) => {
  const processed = preprocessMathMarkdown(content);
  const variantClass =
    variant === 'user'
      ? 'markdown-user'
      : variant === 'light'
        ? 'markdown-light'
        : 'markdown-dark';

  return (
    <div className={`markdown-body ${variantClass}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { strict: false }], rehypeHighlight]}
        components={{
          pre({ children }) {
            return <CodeBlock>{children}</CodeBlock>;
          },
          table({ children }) {
            return (
              <div className="markdown-table-wrap">
                <table>{children}</table>
              </div>
            );
          },
          a({ href, children }) {
            return (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
        }}
      >
        {processed}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownRenderer;
