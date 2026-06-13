import React, { useState } from 'react';
import { ChevronDown, ChevronUp, User, Bot } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface MessageBubbleProps {
  role: 'user' | 'assistant';
  content: string;
  sources?: Array<{ source_name: string; page_num: number | string; url?: string }>;
  isDarkMode: boolean;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ role, content, sources, isDarkMode }) => {
  const [showSources, setShowSources] = useState(false);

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
          : `${isDarkMode ? 'bg-white/10' : 'bg-orange-50'} rounded-tl-none`
      }`}>
        <div className="text-sm leading-7 space-y-3 break-words whitespace-pre-wrap max-w-none">
          <ReactMarkdown>{content}</ReactMarkdown>
        </div>
        {role === 'assistant' && sources && sources.length > 0 && (
          <div className="mt-2">
            <button
              onClick={() => setShowSources(!showSources)}
              className="text-xs flex items-center gap-1 text-orange-400 hover:text-orange-300 transition-colors"
            >
              {showSources ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              {showSources ? 'Hide sources' : 'Show sources'}
            </button>
            {showSources && (
              <div className="mt-2 text-xs space-y-1 text-white/70">
                {sources.map((src, idx) => (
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