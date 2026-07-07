import React, { useState } from 'react';
import { ChevronDown, ChevronUp, User, Bot, ExternalLink } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useNavigate } from 'react-router-dom';

interface MessageBubbleProps {
  role: 'user' | 'assistant';
  content: string;
  sources?: Array<{ source_name: string; page_num: number | string; url?: string }>;
  isDarkMode: boolean;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ role, content, sources, isDarkMode }) => {
  const [showSources, setShowSources] = useState(false);
  const navigate = useNavigate();

  // Parse navigation tags: [NAVIGATE:/path]
  let displayContent = content;
  let navPath = '';
  const navRegex = /\[NAVIGATE:(.*?)\]/;
  const match = displayContent.match(navRegex);
  
  if (match) {
    navPath = match[1];
    displayContent = displayContent.replace(navRegex, '').trim();
  }

  const handleNavigate = () => {
    if (navPath) {
      navigate(navPath);
      // We could optionally close the chat panel here if we passed down an onClose prop,
      // but navigating will already change the background page.
    }
  };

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
          <ReactMarkdown>{displayContent}</ReactMarkdown>
        </div>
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