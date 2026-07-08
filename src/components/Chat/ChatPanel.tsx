import React, { useState, useEffect, useRef } from 'react';
import { chatApi, Chat, Message, UploadedSource } from '../../services/chatApi';
import Sidebar from './Sidebar';
import ChatArea from './ChatArea';
import SourceManager from './SourceManager';
import MindmapViewer from './MindmapViewer';
import PdfViewer from './PdfViewer';

interface ChatPageProps {
  isDarkMode: boolean;
}

const RAG_BASE_URL = import.meta.env.VITE_RAG_URL || 'http://127.0.0.1:5002';
const RAG_URL = `${RAG_BASE_URL}/rag/generate`;
const RAG_UPLOAD_URL = `${RAG_BASE_URL}/rag/upload`;
const RAG_SUMMARY_URL = `${RAG_BASE_URL}/rag/baby-fox-summary`;
const SUMMARY_INTERVAL = 5; // Show summary every N baby fox exchanges

const ChatPanel: React.FC<ChatPageProps> = ({ isDarkMode }) => {
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sources, setSources] = useState<UploadedSource[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'dr_fox' | 'baby_fox'>('dr_fox');
  const [backendAvailable, setBackendAvailable] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const messagesRef = useRef<Message[]>([]);
  
  // PDF & Mindmap states
  const [pdfFiles, setPdfFiles] = useState<Record<string, File>>({});
  const [activeMindmap, setActiveMindmap] = useState<{ filename: string; data: any } | null>(null);
  const [activePdfPage, setActivePdfPage] = useState<{ filename: string; pageNumber: number; searchText?: string } | null>(null);
  const [isMindmapLoading, setIsMindmapLoading] = useState(false);

  // Keep ref in sync with messages state
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Baby Fox summary tracking
  const [babyFoxExchanges, setBabyFoxExchanges] = useState(0);
  const [summaryData, setSummaryData] = useState<{
    summary: string; score: number; strengths: string[]; improvements: string[]; misconceptions: string[]; round: number;
  } | null>(null);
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
      loadMessages(currentChatId);
      loadSources(currentChatId);
      const chat = chats.find(c => c.id === currentChatId);
      if (chat) setMode(chat.mode);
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

  const loadMessages = async (chatId: string) => {
    if (!backendAvailable) return;
    try {
      const data = await chatApi.getMessages(chatId);
      setMessages(data);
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
      setBabyFoxExchanges(0);
      setSummaryData(null);
      return;
    }
    try {
      const newChat = await chatApi.createChat();
      setChats(prev => [newChat, ...prev]);
      setCurrentChatId(newChat.id);
      setMessages([]);
      setSources([]);
      setBabyFoxExchanges(0);
      setSummaryData(null);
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

  const handleSendMessage = async (content: string, overrideMode?: 'dr_fox' | 'baby_fox') => {
    setError(null);
    setIsLoading(true);

    const activeMode = overrideMode || mode;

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
        const assistantMsg = await chatApi.sendMessage(currentChatId, content, activeMode);
        await loadMessages(currentChatId);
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
            session_id: currentChatId,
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
          created_at: new Date().toISOString(),
        };
        setMessages(prev => [...prev, assistantMsg]);
      }

      // Track Baby Fox exchanges and trigger summary after every SUMMARY_INTERVAL
      // This runs for BOTH backend and direct RAG modes
      if (mode === 'baby_fox') {
        const newCount = babyFoxExchanges + 1;
        setBabyFoxExchanges(newCount);
        if (newCount > 0 && newCount % SUMMARY_INTERVAL === 0) {
          // Small delay to let messages state update
          setTimeout(() => fetchBabyFoxSummary(newCount), 500);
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

  const fetchBabyFoxSummary = async (exchangeCount: number) => {
    setIsSummaryLoading(true);
    try {
      // Read latest messages from ref (state updater trick doesn't work with React 18 batching)
      const currentMessages = messagesRef.current;
      const allMessages = currentMessages.slice(-SUMMARY_INTERVAL * 2).map(m =>
        `${m.role === 'user' ? 'Student' : 'Baby Fox'}: ${m.content}`
      );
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
          round: Math.floor(exchangeCount / SUMMARY_INTERVAL),
        });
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

  const handleToggleMode = async () => {
    const newMode = mode === 'dr_fox' ? 'baby_fox' : 'dr_fox';
    setMode(newMode);

    if (backendAvailable && currentChatId && currentChatId !== 'local-chat') {
      try {
        await chatApi.updateChat(currentChatId, { mode: newMode });
        setChats(prev => prev.map(c => c.id === currentChatId ? { ...c, mode: newMode } : c));
      } catch (err) {
        console.error('Failed to update mode on server', err);
      }
    }

    // Automatically trigger a message to the AI to announce the mode switch
    if (newMode === 'baby_fox') {
      handleSendMessage("I want to switch to Baby Fox mode! Please act as a curious student and start asking me questions so I can practice explaining things.", newMode);
    } else {
      handleSendMessage("I want to switch to Dr. Fox mode! Please act as my expert tutor and help clear any doubts I have.", newMode);
    }
  };

  const handleUpload = async (file: File) => {
    if (!currentChatId) return;
    try {
      // Direct upload to RAG backend (using local session)
      const formData = new FormData();
      formData.append('file', file);
      formData.append('session_id', currentChatId);
      const response = await fetch(RAG_UPLOAD_URL, {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }
      
      // Keep file in memory for local PDF viewing
      setPdfFiles(prev => ({ ...prev, [file.name]: file }));

      // Add to local sources list for UI display
      const localSource: UploadedSource = {
        id: `local-src-${Date.now()}`,
        source_name: file.name,
        source_type: 'pdf',
        created_at: new Date().toISOString(),
      };
      setSources(prev => [...prev, localSource]);
      
      // Auto-trigger mindmap generation
      handleViewMindmap(file.name);
    } catch (err) {
      console.error('Failed to upload file', err);
    }
  };

  const handleDeleteSource = async (filename: string) => {
    if (!currentChatId) return;
    try {
      await fetch(`${RAG_BASE_URL}/rag/sources/${currentChatId}/${filename}`, {
        method: 'DELETE',
      });
      setSources(prev => prev.filter(s => s.source_name !== filename));
      setPdfFiles(prev => {
        const newFiles = { ...prev };
        delete newFiles[filename];
        return newFiles;
      });
    } catch (err) {
      console.error('Failed to delete source', err);
    }
  };

  const handleViewMindmap = async (filename: string) => {
    if (!currentChatId) return;
    setIsMindmapLoading(true);
    try {
      const response = await fetch(`${RAG_BASE_URL}/rag/mindmap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: currentChatId, filename }),
      });
      const data = await response.json();
      if (!data.error) {
        setActiveMindmap({ filename, data });
      } else {
        console.error('Mindmap error:', data.error);
      }
    } catch (err) {
      console.error('Failed to generate mindmap', err);
    } finally {
      setIsMindmapLoading(false);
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
    <div className={`flex h-full w-full rounded-[2rem] overflow-hidden ${isDarkMode ? 'bg-black/90' : 'bg-slate-50/90'}`}>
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
        isSummaryLoading={isSummaryLoading}
      />
      <SourceManager 
        chatId={currentChatId || ''} 
        sources={sources} 
        onUpload={handleUpload}
        onDelete={handleDeleteSource}
        onViewMindmap={handleViewMindmap}
        isDarkMode={isDarkMode} 
      />
      
      {/* Mindmap / PDF Overlay Modal */}
      {(activeMindmap || activePdfPage || isMindmapLoading) && (
        <div className="fixed inset-0 z-[100] flex bg-black/60 backdrop-blur-md p-4 md:p-12">
          <div className={`w-full h-full rounded-3xl overflow-hidden shadow-2xl flex border ${isDarkMode ? 'border-white/10' : 'border-gray-300'}`}>
            
            {isMindmapLoading && !activeMindmap && (
              <div className={`w-full h-full flex flex-col items-center justify-center ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'}`}>
                <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mb-4" />
                <p className="font-bold text-lg">Generating Mindmap with AI...</p>
                <p className="opacity-60 text-sm mt-2">Analyzing document semantics</p>
              </div>
            )}
            
            {activeMindmap && (
              <div className={activePdfPage ? 'w-1/2' : 'w-full'}>
                <MindmapViewer 
                  data={activeMindmap.data} 
                  onClose={() => { setActiveMindmap(null); setActivePdfPage(null); }}
                  onNodeClick={(pageNum, searchText) => setActivePdfPage({ filename: activeMindmap.filename, pageNumber: pageNum, searchText })}
                  isDarkMode={isDarkMode}
                />
              </div>
            )}
            
            {activePdfPage && (
              <div className={activeMindmap ? 'w-1/2 border-l border-white/10' : 'w-full'}>
                <PdfViewer 
                  file={pdfFiles[activePdfPage.filename] || null}
                  pageNumber={activePdfPage.pageNumber}
                  searchText={activePdfPage.searchText}
                  onClose={() => setActivePdfPage(null)}
                  isDarkMode={isDarkMode}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatPanel;
