import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import SidebarNav from '../components/SidebarNav';
import ChatPanel from '../components/Chat/ChatPanel';
import { User } from '../types';
import { MessageCircle, X, Menu } from 'lucide-react';

interface UnifiedDashboardProps {
  user: User | null;
  onLogout: () => void;
  isDarkMode: boolean;
  toggleTheme: () => void;
  children: React.ReactNode;
}

const UnifiedDashboard: React.FC<UnifiedDashboardProps> = ({
  user,
  onLogout,
  isDarkMode,
  toggleTheme,
  children
}) => {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  
  // Do not show on auth page
  if (location.pathname === '/auth') {
    return <>{children}</>;
  }

  const themeClass = isDarkMode ? 'bg-black text-white' : 'bg-slate-50 text-black';

  return (
    <div className={`flex h-screen overflow-hidden transition-colors duration-500 ${themeClass}`}>
      
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <div className={`fixed lg:relative z-50 h-full transition-transform duration-300 transform ${
        isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>
        <SidebarNav
          user={user}
          onLogout={onLogout}
          isDarkMode={isDarkMode}
          toggleTheme={toggleTheme}
          onToggleChat={() => setIsChatOpen(!isChatOpen)}
          isChatOpen={isChatOpen}
        />
      </div>

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center justify-between p-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white">
              <span className="font-black">🦊</span>
            </div>
            <span className="font-black bg-clip-text text-transparent bg-gradient-to-r from-orange-500 to-amber-500">Curious Fox</span>
          </div>
          <button 
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 rounded-xl bg-orange-500/10 text-orange-500"
          >
            <Menu size={24} />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar w-full">
          <div className="container mx-auto px-4 py-8 pb-32">
            {children}
          </div>
        </div>

        {/* Full-Page Floating Chat Modal */}
        <div 
          className={`fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 lg:p-12 transition-all duration-300 ${
            isChatOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            onClick={() => setIsChatOpen(false)}
          ></div>
          
          {/* Modal Container */}
          <div 
            className={`relative w-full h-full max-w-[1400px] shadow-2xl rounded-[2rem] overflow-hidden transition-all duration-500 transform ${
              isChatOpen ? 'scale-100 translate-y-0 opacity-100' : 'scale-95 translate-y-10 opacity-0'
            }`}
          >
            {/* Close Button */}
            <button 
              onClick={() => setIsChatOpen(false)}
              className="absolute top-4 right-4 p-3 bg-red-500/20 hover:bg-red-500 text-red-500 hover:text-white rounded-xl z-50 transition-all backdrop-blur-md"
            >
              <X size={24} />
            </button>
            <ChatPanel isDarkMode={isDarkMode} />
          </div>
        </div>
        
        {/* Chat Toggle FAB (if closed) */}
        {!isChatOpen && (
          <button
            onClick={() => setIsChatOpen(true)}
            className="fixed bottom-8 right-8 w-16 h-16 bg-orange-500 text-white rounded-2xl shadow-2xl shadow-orange-500/30 flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-40 group"
          >
            <MessageCircle size={32} className="group-hover:rotate-12 transition-transform" />
          </button>
        )}
      </main>
    </div>
  );
};

export default UnifiedDashboard;
