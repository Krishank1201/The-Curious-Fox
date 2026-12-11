import React, { useState, useEffect, useRef } from 'react';
import { chatApi, Chat, Message, UploadedSource } from '../services/chatApi';
import {
  advanceBabyFoxRound,
  BABY_FOX_SUMMARY_INTERVAL,
  BabyFoxRoundState,
  buildExplainGapsPrompt,
  buildRetryWeakAreasPrompt,
  formatBabyFoxRoundHistory,
  getInitialBabyFoxState,
} from '../services/babyFoxRound';
import Sidebar from '../components/Chat/Sidebar';
import ChatArea from '../components/Chat/ChatArea';
import SourceManager from '../components/Chat/SourceManager';

interface ChatPageProps {
  isDarkMode: boolean;
}

const RAG_BASE_URL = import.meta.env.VITE_RAG_URL || 'http://127.0.0.1:5002';
const RAG_URL = `${RAG_BASE_URL}/rag/generate`;
const RAG_UPLOAD_URL = `${RAG_BASE_URL}/rag/upload`;
const RAG_SUMMARY_URL = `${RAG_BASE_URL}/rag/baby-fox-summary`;
const RAG_TITLE_URL = `${RAG_BASE_URL}/rag/generate-title`;
const SESSION_ID = `session-${Date.now()}`;

const ChatPage: React.FC<ChatPageProps> = ({ isDarkMode }) => {
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sources, setSources] = useState<UploadedSource[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'dr_fox' | 'baby_fox'>('dr_fox');
  const [backendAvailable, setBackendAvailable] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const messagesRef = useRef<Message[]>([]);

  // Keep ref in sync with messages state
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Baby Fox summary tracking (ref avoids stale closures across async turns)
  const babyFoxRoundRef = useRef<BabyFoxRoundState>({ answeredCount: 0, awaitingAnswer: false });
  const [summaryData, setSummaryData] = useState<{
    summary: string; score: number; strengths: string[]; improvements: string[]; misconceptions: string[]; round: number;
  } | null>(null);
  const [completedRound, setCompletedRound] = useState<number | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  // For direct mode: keep local message history when Supabase backend is unavailable
  const localIdCounter = useRef(0);

  // Load chats on mount
  useEffect(() => {
    loadChats();
  }, []);

  // Load messages & sources when chat changes
  useEffect(() => {
    if (currentChatId && backendAvailable) {
      const chat = chats.find(c => c.id === currentChatId);
      const nextMode = chat?.mode || mode;
      if (chat) setMode(chat.mode);
      setSummaryData(null);
      setCompletedRound(null);
      loadMessages(currentChatId, nextMode);
      loadSources(currentChatId);
    }
  }, [currentChatId]);

  const loadChats = async () => {
    try {
      const data = await chatApi.getChats();
      setChats(data);
      setBackendAvailable(true);
      if (data.length > 0 && !currentChatId) {
        setCurrentChatId(data[0].id);
      }
    } catch (err) {
      console.warn('Backend unavailable, using direct RAG mode:', err);
      setBackendAvailable(false);
      // Create a local placeholder chat so the UI works
      const localChat: Chat = {
        id: 'local-chat',
        title: 'Dr. Fox Chat',
        mode: 'dr_fox',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setChats([localChat]);
      setCurrentChatId('local-chat');
    }
  };

  const loadMessages = async (chatId: string, chatMode: 'dr_fox' | 'baby_fox' = mode) => {
    if (!backendAvailable) return;
    try {
      const data = await chatApi.getMessages(chatId);
      setMessages(data);
      babyFoxRoundRef.current = getInitialBabyFoxState(data, chatMode);
    } catch (err) {
      console.error('Failed to load messages', err);
    }
  };

  const loadSources = async (chatId: string) => {
    if (!backendAvailable) return;
    try {
      const data = await chatApi.getUploadedSources(chatId);
      setSources(data);
    } catch (err) {
      console.error('Failed to load sources', err);
    }
  };

  const handleNewChat = async () => {
    if (!backendAvailable) {
      // Local mode: just reset messages
      localIdCounter.current = 0;
      setMessages([]);
      setSources([]);
      setError(null);
      babyFoxRoundRef.current = { answeredCount: 0, awaitingAnswer: false };
      setSummaryData(null);
      setCompletedRound(null);
      return;
    }
    try {
      const newChat = await chatApi.createChat();
      setChats(prev => [newChat, ...prev]);
      setCurrentChatId(newChat.id);
      setMessages([]);
      setSources([]);
      babyFoxRoundRef.current = { answeredCount: 0, awaitingAnswer: false };
      setSummaryData(null);
      setCompletedRound(null);
    } catch (err) {
      console.error('Failed to create chat', err);
      setError('Failed to create chat. Check your connection.');
    }
  };

  const handleDeleteChat = async (chatId: string) => {
    if (!backendAvailable) return;
    try {
      await chatApi.deleteChat(chatId);
      setChats(prev => prev.filter(c => c.id !== chatId));
      if (currentChatId === chatId) {
        const remaining = chats.filter(c => c.id !== chatId);
        setCurrentChatId(remaining.length ? remaining[0].id : null);
        if (remaining.length === 0) setMessages([]);
      }
    } catch (err) {
      console.error('Failed to delete chat', err);
    }
  };

  const generateAndSaveChatTitle = async (chatId: string, firstMessage: string) => {
    try {
      let generatedTitle = '';
      if (backendAvailable && chatId !== 'local-chat') {
        generatedTitle = await chatApi.generateTitle(chatId, firstMessage);
      } else {
        const res = await fetch(RAG_TITLE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: firstMessage }),
        });
        if (res.ok) {
          const data = await res.json();
          generatedTitle = data?.title || '';
        }
      }

      if (generatedTitle.trim()) {
        setChats(prev =>
          prev.map(c => (c.id === chatId ? { ...c, title: generatedTitle.trim() } : c))
        );
      }
    } catch (err) {
      console.warn('Auto chat title generation skipped:', err);
    }
  };

  const handleSendMessage = async (
    content: string,
    overrideMode?: 'dr_fox' | 'baby_fox'
  ) => {
    const activeMode = overrideMode || mode;
    setError(null);
    setCompletedRound(null);
    setIsLoading(true);

    const activeChatId = currentChatId || 'local-chat';
    const activeChat = chats.find(c => c.id === activeChatId);
    const isFirstPrompt =
      !messages.some(m => m.role === 'user') &&
      (!activeChat || activeChat.title === 'New Chat' || activeChat.title === 'Dr. Fox Chat');

    if (isFirstPrompt) {
      // Fire title generation asynchronously in parallel without blocking the main chat response
      void generateAndSaveChatTitle(activeChatId, content);
    }

    // Add user message immediately (optimistic)
    const userMsgId = `local-user-${++localIdCounter.current}`;
    const userMsg: Message = {
      id: userMsgId,
      role: 'user',
      content,
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);

    try {
      if (backendAvailable && currentChatId && currentChatId !== 'local-chat') {
        // Full flow: Express → Supabase → RAG
        await chatApi.sendMessage(currentChatId, content);
        await loadMessages(currentChatId, activeMode);
      } else {
        // Direct RAG fallback: call Python backend directly
        // Build conversation history for context
        const conversationHistory = messages.slice(-6).map(m => 
          `${m.role === 'user' ? 'Student' : (activeMode === 'baby_fox' ? 'Baby Fox' : 'Dr. Fox')}: ${m.content}`
        );
        conversationHistory.push(`Student: ${content}`);

        const response = await fetch(RAG_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: content,
            limit: 10,
            mode: activeMode,
            context_texts: conversationHistory,
            session_id: SESSION_ID,
          }),
        });

        if (!response.ok) {
          throw new Error(`RAG service returned ${response.status}`);
        }

        const data = await response.json();
        const assistantMsgId = `local-asst-${++localIdCounter.current}`;
        const assistantMsg: Message = {
          id: assistantMsgId,
          role: 'assistant',
          content: data.answer || "I'm having trouble generating a response.",
          sources: data.sources,
          images: data.images || [],
          created_at: new Date().toISOString(),
        };
        setMessages(prev => [...prev, assistantMsg]);
      }

      // Track completed Baby Fox Q&A exchanges (only triggers AFTER user replies to Baby Fox's 5th question)
      if (activeMode === 'baby_fox') {
        const { nextState, shouldTriggerSummary, roundNumber } = advanceBabyFoxRound(
          babyFoxRoundRef.current,
          BABY_FOX_SUMMARY_INTERVAL
        );
        babyFoxRoundRef.current = nextState;
        if (shouldTriggerSummary) {
          setTimeout(() => fetchBabyFoxSummary(roundNumber), 500);
        }
      }
    } catch (err: any) {
      console.error('Failed to send message:', err);
      // Show error as assistant message so user sees it
      const errorMsgId = `local-err-${++localIdCounter.current}`;
      const errorMsg: Message = {
        id: errorMsgId,
        role: 'assistant',
        content: "⚠️ I'm having trouble connecting to my knowledge base. Please check that the backend servers are running and try again.",
        created_at: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchBabyFoxSummary = async (roundNumber: number) => {
    setIsSummaryLoading(true);
    try {
      // Read latest messages from ref and format completed Q1..Q5 + A1..A5 pairs
      const currentMessages = messagesRef.current;
      const allMessages = formatBabyFoxRoundHistory(currentMessages, BABY_FOX_SUMMARY_INTERVAL);
      const response = await fetch(RAG_SUMMARY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversation_history: allMessages,
          topic: '',
        }),
      });
      if (response.ok) {
        const data = await response.json();
        setSummaryData({
          summary: data.summary,
          score: data.score,
          strengths: data.strengths || [],
          improvements: data.improvements || [],
          misconceptions: data.misconceptions || [],
          round: roundNumber,
        });
        setCompletedRound(roundNumber);
      }
    } catch (err) {
      console.error('Failed to fetch Baby Fox summary:', err);
    } finally {
      setIsSummaryLoading(false);
    }
  };

  const handleDismissSummary = () => {
    setSummaryData(null);
  };

  const setChatMode = async (targetMode: 'dr_fox' | 'baby_fox') => {
    setMode(targetMode);
    babyFoxRoundRef.current = { answeredCount: 0, awaitingAnswer: false };
    setSummaryData(null);
    setCompletedRound(null);

    if (backendAvailable && currentChatId && currentChatId !== 'local-chat') {
      try {
        await chatApi.updateChat(currentChatId, { mode: targetMode });
        setChats(prev => prev.map(c => c.id === currentChatId ? { ...c, mode: targetMode } : c));
      } catch (err) {
        console.error('Failed to update mode on server', err);
      }
    }
  };

  const handleExplainGaps = async () => {
    if (!summaryData || isLoading) return;
    const prompt = buildExplainGapsPrompt(
      summaryData.round,
      summaryData.improvements,
      summaryData.misconceptions
    );
    await setChatMode('dr_fox');
    await handleSendMessage(prompt, 'dr_fox');
  };

  const handleRetryWeakAreas = async () => {
    if (!summaryData || isLoading) return;
    const nextRound = summaryData.round + 1;
    const prompt = buildRetryWeakAreasPrompt(
      nextRound,
      summaryData.improvements,
      summaryData.misconceptions
    );
    await setChatMode('baby_fox');
    await handleSendMessage(prompt, 'baby_fox');
  };

  const handleToggleMode = async () => {
    const newMode = mode === 'dr_fox' ? 'baby_fox' : 'dr_fox';
    await setChatMode(newMode);
  };

  const handleUpload = async (file: File) => {
    if (!currentChatId) return;
    try {
      if (backendAvailable && currentChatId !== 'local-chat') {
        const newSource = await chatApi.uploadFile(currentChatId, file);
        setSources(prev => [...prev, newSource]);
      } else {
        // Direct upload to RAG backend
        const formData = new FormData();
        formData.append('file', file);
        formData.append('session_id', SESSION_ID);
        const response = await fetch(RAG_UPLOAD_URL, {
          method: 'POST',
          body: formData,
        });
        const data = await response.json();
        if (data.error) {
          throw new Error(data.error);
        }
        // Add to local sources list for UI display
        const localSource: UploadedSource = {
          id: `local-src-${Date.now()}`,
          source_name: file.name,
          source_type: 'pdf',
          created_at: new Date().toISOString(),
        };
        setSources(prev => [...prev, localSource]);
      }
    } catch (err) {
      console.error('Failed to upload file', err);
    }
  };
  const handleRenameChat = async (chatId: string, newTitle: string) => {
    // Update local state immediately
    setChats(prev => prev.map(c => c.id === chatId ? { ...c, title: newTitle } : c));

    // Sync to backend if available
    if (backendAvailable && chatId !== 'local-chat') {
      try {
        await chatApi.updateChat(chatId, { title: newTitle });
      } catch (err) {
        console.error('Failed to rename chat on server', err);
      }
    }
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] rounded-2xl overflow-hidden glass-card border border-white/10">
      <Sidebar
        chats={chats}
        currentChatId={currentChatId}
        onSelectChat={setCurrentChatId}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        onRenameChat={handleRenameChat}
        isDarkMode={isDarkMode}
      />
      <ChatArea
        messages={messages}
        mode={mode}
        onToggleMode={handleToggleMode}
        onSendMessage={handleSendMessage}
        isLoading={isLoading}
        isDarkMode={isDarkMode}
        summaryData={summaryData}
        onDismissSummary={handleDismissSummary}
        onExplainGaps={handleExplainGaps}
        onRetryWeakAreas={handleRetryWeakAreas}
        completedRound={completedRound}
        isSummaryLoading={isSummaryLoading}
      />
      <SourceManager
        chatId={currentChatId || ''}
        sources={sources}
        onUpload={handleUpload}
        isDarkMode={isDarkMode}
      />
    </div>
  );
};

export default ChatPage;
