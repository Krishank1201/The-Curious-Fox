// Hot-reload trigger: file merged and conflict markers resolved.
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User } from '../types';
import { LogOut, Sun, Moon, GraduationCap, Box, Award, MessageCircle } from 'lucide-react';

interface NavbarProps {
  user: User | null;
  onLogout: () => void;
  isDarkMode: boolean;
  toggleTheme: () => void;
  onToggleChat?: () => void;
  isChatOpen?: boolean;
}

const Navbar: React.FC<NavbarProps> = ({ user, onLogout, isDarkMode, toggleTheme, onToggleChat, isChatOpen }) => {
  const navigate = useNavigate();

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      isDarkMode ? 'bg-black/50 border-b border-white/10' : 'bg-white/50 border-b border-orange-200'
    } backdrop-blur-md`}>
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center orange-glow group-hover:scale-110 transition-transform">
             <Box className="text-white w-6 h-6" />
          </div>
          <span className="text-xl font-bold tracking-tight">
            Curious <span className="text-orange-500">Fox</span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          {/* Theme Toggle */}
          <button 
            onClick={toggleTheme}
            className={`p-2.5 rounded-xl transition-all duration-200 border active:scale-95 ${
              isDarkMode 
                ? 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-300 hover:text-white' 
                : 'bg-orange-50 border-orange-100 hover:bg-orange-100 text-orange-600 hover:text-orange-700'
            }`}
            title="Toggle Theme"
          >
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* Chat Button (Toggles Sidebar) */}
          <button
            onClick={() => onToggleChat ? onToggleChat() : navigate('/chat')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all duration-200 border active:scale-95 ${
              isChatOpen 
                ? 'bg-orange-500 text-white border-orange-600 shadow-md shadow-orange-500/20' 
                : isDarkMode 
                  ? 'bg-orange-500/10 border-orange-500/20 hover:bg-orange-500/20 text-orange-400 hover:text-orange-300 shadow-md shadow-orange-500/5' 
                  : 'bg-orange-50 border-orange-200 hover:bg-orange-100 text-orange-600 hover:text-orange-700 shadow-sm'
            }`}
            title={isChatOpen ? 'Close Chat' : 'Chat with Dr. Fox'}
          >
            <MessageCircle className="w-5 h-5 shrink-0" />
            <span className="text-sm font-bold hidden sm:inline">Dr. Fox</span>
          </button>

          {user && (
            <div className="flex items-center gap-3">
              {/* Profile Button */}
              <button
                onClick={() => navigate('/profile')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all duration-200 border active:scale-95 ${
                  isDarkMode 
                    ? 'bg-indigo-500/10 border-indigo-500/20 hover:bg-indigo-500/20 text-indigo-400 hover:text-indigo-300 shadow-md shadow-indigo-500/5' 
                    : 'bg-indigo-50 border-indigo-200 hover:bg-indigo-100 text-indigo-600 hover:text-indigo-700 shadow-sm'
                }`}
                title="My Profile"
              >
                <GraduationCap className="w-5 h-5 shrink-0" />
                <span className="text-sm font-bold hidden sm:inline">Profile</span>
              </button>

              {/* Rewards Button */}
              <button
                onClick={() => navigate('/rewards')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all duration-200 border active:scale-95 ${
                  isDarkMode 
                    ? 'bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20 text-emerald-400 hover:text-emerald-300 shadow-md shadow-emerald-500/5' 
                    : 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100 text-emerald-600 hover:text-emerald-700 shadow-sm'
                }`}
                title="Rewards"
              >
                <Award className="w-5 h-5 shrink-0" />
                <span className="text-sm font-bold hidden sm:inline">Rewards</span>
                <span className={`text-xs px-1.5 py-0.5 rounded font-mono font-bold ${
                  isDarkMode ? 'bg-emerald-500/25 text-emerald-300' : 'bg-emerald-100 text-emerald-700'
                }`}>{user.totalPoints || 0} pts</span>
              </button>

              {/* User Info */}
              <div className="hidden md:flex flex-col items-end shrink-0 border-l border-orange-200/20 dark:border-white/15 pl-3">
                <span className="text-sm font-bold leading-tight">{user.firstName} {user.lastName}</span>
                <span className="text-[10px] opacity-50 uppercase tracking-widest leading-none mt-0.5">{user.usn}</span>
              </div>

              {/* Logout Button */}
              <button 
                onClick={() => {
                  onLogout();
                  navigate('/auth');
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all duration-200 border active:scale-95 ${
                  isDarkMode 
                    ? 'bg-red-500/10 border-red-500/20 hover:bg-red-500/20 text-red-400 hover:text-red-300 shadow-md shadow-red-500/5' 
                    : 'bg-red-50 border-red-200 hover:bg-red-100 text-red-600 hover:text-red-700 shadow-sm'
                }`}
                title="Logout"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span className="text-sm font-bold hidden sm:inline">Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;