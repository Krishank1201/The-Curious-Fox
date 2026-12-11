import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2 } from 'lucide-react';
import MessageBubble from './MessageBubble';
import ModeToggle from './ModeToggle';
import BabyFoxSummary from './BabyFoxSummary';
import LoadingSpinner from '../common/LoadingSpinner';
import { Message } from '../../services/chatApi';

interface ChatAreaProps {
  messages: Message[];
  mode: 'dr_fox' | 'baby_fox';
  onToggleMode: () => void;
  onSendMessage: (content: string) => Promise<void>;
  isLoading: boolean;
  isDarkMode: boolean;
  summaryData?: {
    summary: string;
    score: number;
    strengths: string[];
    improvements: string[];
    misconceptions: string[];
    round: number;
  } | null;
  onDismissSummary?: () => void;
  onExplainGaps?: () => void;
  onRetryWeakAreas?: () => void;
  completedRound?: number | null;
  isSummaryLoading?: boolean;
}

const ChatArea: React.FC<ChatAreaProps> = ({
  messages,
  mode,
  onToggleMode,
  onSendMessage,
  isLoading,
  isDarkMode,
  summaryData,
  onDismissSummary,
  onExplainGaps,
  onRetryWeakAreas,
  completedRound,
  isSummaryLoading,
}) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, summaryData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const content = input.trim();
    setInput('');
    await onSendMessage(content);
    // Reset textarea height
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const adjustHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full">
      <div className="p-4 border-b border-inherit flex justify-between items-center">
        <h2 className="text-lg font-bold">{mode === 'dr_fox' ? '🦊 Dr. Fox Chat' : '🐣 Baby Fox Chat'}</h2>
        <ModeToggle mode={mode} onToggle={onToggleMode} isDarkMode={isDarkMode} />
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center opacity-50">
            <div>
              <p className="text-4xl mb-4">{mode === 'dr_fox' ? '🦊' : '🐣'}</p>
              <p className="text-lg font-bold mb-2">
                {mode === 'dr_fox' ? 'Welcome to Dr. Fox' : 'Welcome to Baby Fox'}
              </p>
              <p className="text-sm">
                {mode === 'dr_fox'
                  ? 'Ask me anything about your subjects — I\'ll find the answer from your knowledge base.'
                  : 'Teach me! I\'m a curious baby fox who learns by asking you questions. After 5 rounds, I\'ll show you how well you did! 🌟'}
              </p>
            </div>
          </div>

        ) : (
          messages.map(msg => (
            <MessageBubble
              key={msg.id}
              role={msg.role}
              content={msg.content}
              sources={msg.sources}
              images={msg.images}
              isDarkMode={isDarkMode}
            />
          ))
        )}

        {/* Baby Fox Summary Loading */}
        {isSummaryLoading && (
          <div className="flex items-center justify-center gap-2 py-3 opacity-70">
            <Loader2 size={16} className="animate-spin" style={{ color: '#f59e0b' }} />
            <span className="text-xs font-medium" style={{ color: '#f59e0b' }}>
              🐣 Baby Fox is preparing your summary...
            </span>
          </div>
        )}

        {/* Baby Fox Summary Card */}
        {summaryData && onDismissSummary && (
          <BabyFoxSummary
            summary={summaryData.summary}
            score={summaryData.score}
            strengths={summaryData.strengths}
            improvements={summaryData.improvements}
            misconceptions={summaryData.misconceptions}
            roundNumber={summaryData.round}
            onDismiss={onDismissSummary}
            onExplainGaps={onExplainGaps}
            onRetryWeakAreas={onRetryWeakAreas}
            isActionDisabled={isLoading}
            isDarkMode={isDarkMode}
          />
        )}

        {isLoading && <LoadingSpinner />}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={handleSubmit} className="p-4 border-t border-inherit">
        {completedRound && (
          <div className={`mb-2.5 px-3 py-1.5 rounded-xl text-xs font-medium flex items-center justify-between gap-2 border ${
            isDarkMode
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}>
            <span>🐣 Round {completedRound} complete — choose an action above or type to continue...</span>
          </div>
        )}
        <div className="flex gap-2 items-end">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => { setInput(e.target.value); adjustHeight(); }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(e); } }}
            placeholder={
              completedRound
                ? `Round ${completedRound} complete — choose an action above or type to continue...`
                : mode === 'dr_fox'
                  ? 'Ask Dr. Fox anything...'
                  : 'Answer Baby Fox\'s question...'
            }
            rows={1}
            className={`flex-1 px-4 py-3 rounded-2xl resize-none outline-none transition-all ${
              isDarkMode ? 'bg-white/5 border-white/10 focus:border-orange-500' : 'bg-orange-50 border-orange-200 focus:border-orange-500'
            }`}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="w-12 h-12 rounded-xl bg-orange-500 text-white flex items-center justify-center hover:bg-orange-600 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Send size={18} />
          </button>
        </div>
        <p className="text-[10px] text-center mt-2 opacity-30">Shift+Enter for new line</p>
      </form>
    </div>
  );
};

export default ChatArea;