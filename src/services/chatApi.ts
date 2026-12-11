const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Helper to get auth token from local storage
const getAuthHeader = () => {
  const token = localStorage.getItem('curious_fox_token') || '';
  return {
    'Authorization': `Bearer ${token}`
  };
};

export interface Chat {
  id: string;
  title: string;
  mode: 'dr_fox' | 'baby_fox';
  created_at: string;
  updated_at: string;
}

export interface ChatImage {
  url: string;
  source_name: string;
  page_num?: number | string;
  caption?: string;
}

export interface MessageSource {
  source_name: string;
  page_num: number | string;
  url?: string;
  caption?: string;
  type?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: MessageSource[];
  images?: ChatImage[];
  created_at: string;
}

export interface UploadedSource {
  id: string;
  source_name: string;
  source_type: string;
  created_at: string;
}

export const chatApi = {
  // Chats
  createChat: async (title = 'New Chat'): Promise<Chat> => {
    const res = await fetch(`${API_BASE}/chats`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ title }),
    });
    if (!res.ok) throw new Error('Failed to create chat');
    return res.json();
  },

  getChats: async (): Promise<Chat[]> => {
    const res = await fetch(`${API_BASE}/chats`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to fetch chats');
    return res.json();
  },

  updateChat: async (id: string, updates: Partial<Chat>): Promise<Chat> => {
    const res = await fetch(`${API_BASE}/chats/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update chat');
    return res.json();
  },

  deleteChat: async (id: string): Promise<void> => {
    const res = await fetch(`${API_BASE}/chats/${id}`, {
      method: 'DELETE',
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Failed to delete chat');
  },

  generateTitle: async (id: string, message: string): Promise<string> => {
    const res = await fetch(`${API_BASE}/chats/${id}/generate-title`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ message }),
    });
    if (!res.ok) throw new Error('Failed to generate title');
    const data = await res.json();
    return data.title;
  },

  // Messages
  getMessages: async (chatId: string): Promise<Message[]> => {
    const res = await fetch(`${API_BASE}/chats/${chatId}/messages`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to fetch messages');
    return res.json();
  },

  sendMessage: async (chatId: string, content: string): Promise<Message> => {
    const res = await fetch(`${API_BASE}/chats/${chatId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ content }),
    });
    if (!res.ok) throw new Error('Failed to send message');
    return res.json().then(data => data.message);
  },

  // Uploads
  uploadFile: async (chatId: string, file: File): Promise<UploadedSource> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE}/chats/${chatId}/upload`, {
      method: 'POST',
      headers: getAuthHeader(), // Do NOT set Content-Type for FormData
      body: formData,
    });
    if (!res.ok) throw new Error('Failed to upload file');
    const data = await res.json();
    return data.source;
  },

  getUploadedSources: async (chatId: string): Promise<UploadedSource[]> => {
    // Note: we don't have a GET /sources endpoint yet – we'll fetch from messages metadata or store separately
    // For simplicity, we'll rely on the backend's uploaded_sources table.
    // We need to add a GET endpoint in server.js. For now, we'll implement a simple fetch.
    const res = await fetch(`${API_BASE}/chats/${chatId}/sources`, { headers: getAuthHeader() });
    if (!res.ok) return [];
    return res.json();
  }
};