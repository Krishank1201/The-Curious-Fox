import React, { useState, useEffect } from 'react';
import { chatApi, Chat, Message, UploadedSource } from '../services/chatApi';
import Sidebar from '../components/Chat/Sidebar';
import ChatArea from '../components/Chat/ChatArea';
import SourceManager from '../components/Chat/SourceManager';

interface ChatPageProps {
  isDarkMode: boolean;
}

const ChatPage: React.FC<ChatPageProps> = ({ isDarkMode }) => {
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sources, setSources] = useState<UploadedSource[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'dr_fox' | 'baby_fox'>('dr_fox');

  // Load chats on mount
  useEffect(() => {
    loadChats();
  }, []);

  // Load messages & sources when chat changes
  useEffect(() => {
    if (currentChatId) {
      loadMessages(currentChatId);
      loadSources(currentChatId);
      // Also sync mode from chat object
      const chat = chats.find(c => c.id === currentChatId);
      if (chat) setMode(chat.mode);
    }
  }, [currentChatId]);

  const loadChats = async () => {
    try {
      const data = await chatApi.getChats();
      setChats(data);
      if (data.length > 0 && !currentChatId) {
        setCurrentChatId(data[0].id);
      }
    } catch (err) {
      console.error('Failed to load chats', err);
    }
  };

  const loadMessages = async (chatId: string) => {
    try {
      const data = await chatApi.getMessages(chatId);
      setMessages(data);
    } catch (err) {
      console.error('Failed to load messages', err);
    }
  };

  const loadSources = async (chatId: string) => {
    try {
      const data = await chatApi.getUploadedSources(chatId);
      setSources(data);
    } catch (err) {
      console.error('Failed to load sources', err);
    }
  };

  const handleNewChat = async () => {
    try {
      const newChat = await chatApi.createChat();
      setChats(prev => [newChat, ...prev]);
      setCurrentChatId(newChat.id);
      setMessages([]);
      setSources([]);
    } catch (err) {
      console.error('Failed to create chat', err);
    }
  };

  const handleDeleteChat = async (chatId: string) => {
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

  const handleSendMessage = async (content: string) => {
    if (!currentChatId) return;
    setIsLoading(true);
    try {
      const assistantMsg = await chatApi.sendMessage(currentChatId, content);
      // Reload messages to get both user and assistant messages in correct order
      await loadMessages(currentChatId);
    } catch (err) {
      console.error('Failed to send message', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleMode = async () => {
    if (!currentChatId) return;
    const newMode = mode === 'dr_fox' ? 'baby_fox' : 'dr_fox';
    try {
      await chatApi.updateChat(currentChatId, { mode: newMode });
      setMode(newMode);
      // Update local chats list
      setChats(prev => prev.map(c => c.id === currentChatId ? { ...c, mode: newMode } : c));
    } catch (err) {
      console.error('Failed to update mode', err);
    }
  };

  const handleUpload = async (file: File) => {
    if (!currentChatId) return;
    try {
      const newSource = await chatApi.uploadFile(currentChatId, file);
      setSources(prev => [...prev, newSource]);
    } catch (err) {
      console.error('Failed to upload file', err);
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
        isDarkMode={isDarkMode}
      />
      <ChatArea
        messages={messages}
        mode={mode}
        onToggleMode={handleToggleMode}
        onSendMessage={handleSendMessage}
        isLoading={isLoading}
        isDarkMode={isDarkMode}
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
