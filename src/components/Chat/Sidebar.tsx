import React from 'react';
import { Plus, MessageSquare, Trash2, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Chat } from '../../services/chatApi';

interface SidebarProps {
  chats: Chat[];
  currentChatId: string | null;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string) => void;
  isDarkMode: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({
  chats,
  currentChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  isDarkMode,
}) => {
  const navigate = useNavigate();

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
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <MessageSquare size={16} className="text-orange-500 shrink-0" />
              <span className="truncate text-sm font-medium">{chat.title}</span>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); onDeleteChat(chat.id); }}
              className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 transition-all"
            >
              <Trash2 size={14} className="text-red-400" />
            </button>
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