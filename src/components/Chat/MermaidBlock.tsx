import React, { useEffect, useId, useState } from 'react';
import { Check, Code2, Copy, GitBranch } from 'lucide-react';

interface MermaidBlockProps {
  code: string;
}

let mermaidInitialized = false;

const MermaidBlock: React.FC<MermaidBlockProps> = ({ code }) => {
  const reactId = useId();
  const safeId = reactId.replace(/[^a-zA-Z0-9_-]/g, '');
  const [svg, setSvg] = useState<string | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function renderDiagram() {
      try {
        const mermaid = (await import('mermaid')).default;
        if (!mermaidInitialized) {
          mermaid.initialize({
            startOnLoad: false,
            theme: 'dark',
            securityLevel: 'strict',
            themeVariables: {
              darkMode: true,
              background: '#0d1117',
              primaryColor: '#7c2d12',
              primaryTextColor: '#fff7ed',
              primaryBorderColor: '#fb923c',
              lineColor: '#fb923c',
              secondaryColor: '#1e293b',
              tertiaryColor: '#0f172a',
              textColor: '#f8fafc',
              nodeBorder: '#fb923c',
              clusterBkg: '#111827',
              clusterBorder: '#f97316',
              edgeLabelBackground: '#0d1117',
            },
          });
          mermaidInitialized = true;
        }

        const renderId = `mermaid-${safeId}-${Date.now()}`;
        const result = await mermaid.render(renderId, code);
        if (!cancelled) {
          setSvg(result.svg);
          setRenderError(null);
        }
      } catch (err) {
        // Clean up any stray error node Mermaid injects on failed parse
        if (typeof document !== 'undefined') {
          document.querySelectorAll('[id^="dmermaid-"]').forEach((el) => el.remove());
        }
        if (!cancelled) {
          setSvg(null);
          setRenderError(err instanceof Error ? err.message : 'Invalid Mermaid syntax');
        }
      }
    }

    renderDiagram();
    return () => {
      cancelled = true;
    };
  }, [code, safeId]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const showingDiagram = Boolean(svg && !showCode && !renderError);

  return (
    <div className="markdown-code-block">
      <div className="markdown-code-header">
        <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider text-[11px] opacity-85">
          <GitBranch size={12} className="text-orange-400" />
          <span>mermaid</span>
        </span>
        <div className="inline-flex items-center gap-1.5">
          {svg && !renderError && (
            <button
              type="button"
              onClick={() => setShowCode((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-orange-500/80 hover:text-white transition-colors text-[11px]"
              aria-label={showingDiagram ? 'Show Mermaid code' : 'Show Mermaid diagram'}
            >
              {showingDiagram ? <Code2 size={12} /> : <GitBranch size={12} />}
              <span>{showingDiagram ? 'Code' : 'Diagram'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/10 hover:bg-orange-500/80 hover:text-white transition-colors text-[11px]"
            aria-label="Copy Mermaid source"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {showingDiagram ? (
        <div
          className="markdown-mermaid-svg"
          dangerouslySetInnerHTML={{ __html: svg! }}
        />
      ) : (
        <div>
          {renderError && (
            <div className="px-3 py-1.5 text-[11px] text-amber-300 bg-amber-500/10 border-b border-amber-500/20">
              Diagram syntax could not be rendered — showing raw Mermaid source.
            </div>
          )}
          <pre>
            <code className="language-mermaid">{code}</code>
          </pre>
        </div>
      )}
    </div>
  );
};

export default MermaidBlock;
