import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, User, Bot, ImageIcon, ExternalLink } from 'lucide-react';
import MarkdownRenderer from './MarkdownRenderer';
import { ChatImage, MessageSource } from '../../services/chatApi';

const RAG_BASE_URL = (import.meta.env.VITE_RAG_URL || 'http://127.0.0.1:5002').replace(/\/$/, '');

function resolveImageUrl(url?: string): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${RAG_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

interface MessageBubbleProps {
  role: 'user' | 'assistant';
  content: string;
  sources?: MessageSource[];
  images?: ChatImage[];
  isDarkMode: boolean;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ role, content, sources, images, isDarkMode }) => {
  const [showSources, setShowSources] = useState(false);

  const inlineFigures = useMemo(() => {
    const items: Array<{ url: string; source_name: string; page_num?: number | string; caption?: string }> = [];
    const seen = new Set<string>();

    const addFigure = (rawUrl?: string, source_name?: string, page_num?: number | string, caption?: string) => {
      const resolved = resolveImageUrl(rawUrl);
      if (!resolved || seen.has(resolved)) return;
      seen.add(resolved);
      items.push({
        url: resolved,
        source_name: source_name || 'PDF Figure',
        page_num,
        caption,
      });
    };

    images?.forEach((img) => addFigure(img.url, img.source_name, img.page_num, img.caption));
    sources?.forEach((src) => addFigure(src.url, src.source_name, src.page_num, src.caption));
    return items;
  }, [images, sources]);

  const textSources = useMemo(() => {
    if (!sources) return [];
    const seen = new Set<string>();
    return sources.filter((src) => {
      if (src.type === 'image') return false;
      const key = `${src.source_name}|${src.page_num ?? ''}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [sources]);

  return (
    <div className={`flex gap-3 ${role === 'user' ? 'justify-end' : 'justify-start'}`}>
      {role === 'assistant' && (
        <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center text-white shrink-0">
          <Bot size={16} />
        </div>
      )}
      <div className={`max-w-[80%] min-w-0 rounded-2xl p-4 ${
        role === 'user'
          ? 'bg-orange-500 text-white rounded-tr-none'
          : `${isDarkMode ? 'bg-white/10 text-slate-100' : 'bg-orange-50 text-slate-800 border border-orange-100'} rounded-tl-none`
      }`}>
        <MarkdownRenderer
          content={content}
          variant={role === 'user' ? 'user' : isDarkMode ? 'dark' : 'light'}
        />

        {role === 'assistant' && inlineFigures.length > 0 && (
          <div className="mt-3 pt-2.5 border-t border-orange-500/15">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-400 mb-2">
              <ImageIcon size={13} />
              <span>Referenced PDF Figures</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {inlineFigures.map((fig, idx) => (
                <a
                  key={idx}
                  href={fig.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group block rounded-xl overflow-hidden border transition-all ${
                    isDarkMode
                      ? 'bg-black/40 border-white/10 hover:border-orange-500/50'
                      : 'bg-white border-orange-200 hover:border-orange-400'
                  }`}
                >
                  <div className="bg-black/20 flex items-center justify-center max-h-56 overflow-hidden">
                    <img
                      src={fig.url}
                      alt={fig.caption || `${fig.source_name} figure`}
                      loading="lazy"
                      className="max-h-56 w-auto object-contain group-hover:scale-[1.02] transition-transform"
                    />
                  </div>
                  <div className={`px-2.5 py-2 text-[11px] flex items-center justify-between gap-2 ${
                    isDarkMode ? 'text-white/75' : 'text-slate-600'
                  }`}>
                    <span className="truncate">
                      {fig.source_name}{fig.page_num ? ` · Page ${fig.page_num}` : ''}
                    </span>
                    <ExternalLink size={11} className="shrink-0 text-orange-400 opacity-75 group-hover:opacity-100" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {role === 'assistant' && textSources.length > 0 && (
          <div className="mt-2.5 pt-2 border-t border-orange-500/15">
            <button
              onClick={() => setShowSources(!showSources)}
              className="text-xs flex items-center gap-1 text-orange-400 hover:text-orange-300 transition-colors"
            >
              {showSources ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              {showSources ? 'Hide sources' : 'Show sources'}
            </button>
            {showSources && (
              <div className={`mt-2 text-xs space-y-1 ${isDarkMode ? 'text-white/70' : 'text-slate-600'}`}>
                {textSources.map((src, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-orange-400 rounded-full"></span>
                    <span>{src.source_name}{src.page_num ? `, page ${src.page_num}` : ''}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {role === 'user' && (
        <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-orange-500 shrink-0">
          <User size={16} />
        </div>
      )}
    </div>
  );
};

export default MessageBubble;