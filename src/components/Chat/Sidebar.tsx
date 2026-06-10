import React, { useState, useRef, useEffect } from 'react';
import { Plus, MessageSquare, Trash2, Pencil, Check, X, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Chat } from '../../services/chatApi';

interface SidebarProps {
  chats: Chat[];
  currentChatId: string | null;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string) => void;
  onRenameChat: (id: string, newTitle: string) => void;
  isDarkMode: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({
  chats,
  currentChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onRenameChat,
  isDarkMode,
}) => {
  const navigate = useNavigate();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingId]);

  const startRename = (e: React.MouseEvent, chat: Chat) => {
    e.stopPropagation();
    setEditingId(chat.id);
    setEditTitle(chat.title);
  };

  const confirmRename = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (editingId && editTitle.trim()) {
      onRenameChat(editingId, editTitle.trim());
    }
    setEditingId(null);
    setEditTitle('');
  };

  const cancelRename = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingId(null);
    setEditTitle('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      confirmRename();
    } else if (e.key === 'Escape') {
      cancelRename();
    }
  };

  return (
    <div className={`w-72 h-full flex flex-col border-r ${isDarkMode ? 'border-white/10' : 'border-orange-200'}`}>
      <div className="p-4 border-b border-inherit">
        <button
          onClick={onNewChat}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-orange-500 text-white font-bold hover:bg-orange-600 transition-all"
        >
          <Plus size={18} />
          New Chat
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {chats.map(chat => (
          <div
            key={chat.id}
            className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${
              currentChatId === chat.id
                ? 'bg-orange-500/10 border border-orange-500/30'
                : 'hover:bg-white/5'
            }`}
            onClick={() => onSelectChat(chat.id)}
            onDoubleClick={(e) => startRename(e, chat)}
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <MessageSquare size={16} className="text-orange-500 shrink-0" />
              {editingId === chat.id ? (
                <input
                  ref={inputRef}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onClick={(e) => e.stopPropagation()}
                  className={`flex-1 text-sm font-medium bg-transparent border-b-2 border-orange-500 outline-none px-1 py-0.5 ${
                    isDarkMode ? 'text-white' : 'text-black'
                  }`}
                />
              ) : (
                <span className="truncate text-sm font-medium">{chat.title}</span>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {editingId === chat.id ? (
                <>
                  <button
                    onClick={confirmRename}
                    className="p-1 rounded hover:bg-green-500/20 transition-all"
                  >
                    <Check size={14} className="text-green-400" />
                  </button>
                  <button
                    onClick={cancelRename}
                    className="p-1 rounded hover:bg-red-500/20 transition-all"
                  >
                    <X size={14} className="text-red-400" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={(e) => startRename(e, chat)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 transition-all"
                  >
                    <Pencil size={14} className="text-orange-400" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteChat(chat.id); }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 transition-all"
                  >
                    <Trash2 size={14} className="text-red-400" />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {chats.length === 0 && (
          <div className="text-center text-sm opacity-50 mt-8">
            No chats yet. Click "New Chat" to start.
          </div>
        )}
      </div>
      <div className="p-4 border-t border-inherit">
        <button
          onClick={() => navigate('/')}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/30 font-bold hover:bg-orange-500/20 transition-all text-sm active:scale-95 shadow-sm"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>
      </div>
    </div>
  );
};

export default Sidebar;