import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { 
  Home, 
  Map, 
  Award, 
  User as UserIcon, 
  LogOut, 
  Sun, 
  Moon, 
  MessageCircle,
  PlaySquare,
  Users,
  Headphones
} from 'lucide-react';
import { User } from '../types';

interface SidebarNavProps {
  user: User | null;
  onLogout: () => void;
  isDarkMode: boolean;
  toggleTheme: () => void;
  onToggleChat: () => void;
  isChatOpen: boolean;
}

const SidebarNav: React.FC<SidebarNavProps> = ({ 
  user, onLogout, isDarkMode, toggleTheme, onToggleChat, isChatOpen 
}) => {
  const location = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: Home },
    { name: 'Curate Path', path: '/assessment', icon: Map },
    { name: 'Daily Run', path: '/daily-run', icon: PlaySquare, isNew: true },
    { name: 'Fox Dens', path: '/dens', icon: Users, isNew: true },
    { name: 'Fox Pods', path: '/pods', icon: Headphones, isNew: true },
    { name: 'Rewards', path: '/rewards', icon: Award },
    { name: 'Profile', path: '/profile', icon: UserIcon },
  ];

  return (
    <aside className={`w-64 h-full flex flex-col border-r transition-colors duration-300 ${
      isDarkMode ? 'bg-black/80 border-white/10 text-white' : 'bg-slate-50 border-orange-200/50 text-slate-900'
    }`}>
      {/* Brand */}
      <div className="p-6 flex items-center gap-3 border-b border-inherit shrink-0">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-orange-500/30">
          <span className="font-black text-xl">🦊</span>
        </div>
        <div>
          <h1 className="font-black text-lg leading-tight bg-clip-text text-transparent bg-gradient-to-r from-orange-500 to-amber-500">
            Curious Fox
          </h1>
          <p className="text-[10px] font-bold uppercase tracking-widest opacity-50">Command Center</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`flex items-center justify-between px-4 py-3 rounded-2xl font-bold transition-all duration-200 group ${
                isActive 
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20' 
                  : `hover:bg-orange-500/10 ${isDarkMode ? 'text-gray-400 hover:text-orange-400' : 'text-slate-500 hover:text-orange-600'}`
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon size={20} className={isActive ? '' : 'group-hover:scale-110 transition-transform'} />
                <span>{item.name}</span>
              </div>
              {item.isNew && (
                <span className="text-[9px] uppercase tracking-wider font-black px-2 py-0.5 rounded-full bg-orange-400 text-white">
                  NEW
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="p-4 border-t border-inherit space-y-2 shrink-0">
        {/* Dr Fox AI Toggle */}
        <button
          onClick={onToggleChat}
          className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl font-bold transition-all border ${
            isChatOpen
              ? 'bg-orange-500 text-white border-orange-600 shadow-md shadow-orange-500/20'
              : isDarkMode
                ? 'bg-orange-500/10 border-orange-500/20 text-orange-400 hover:bg-orange-500/20'
                : 'bg-orange-50 border-orange-200 text-orange-600 hover:bg-orange-100'
          }`}
        >
          <div className="flex items-center gap-3">
            <MessageCircle size={20} />
            <span>Dr. Fox AI</span>
          </div>
          <div className={`w-2 h-2 rounded-full ${isChatOpen ? 'bg-white' : 'bg-orange-500 animate-pulse'}`}></div>
        </button>

        <div className="flex items-center gap-2 pt-2">
          <button
            onClick={toggleTheme}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold transition-all ${
              isDarkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-slate-200/50 hover:bg-slate-200'
            }`}
          >
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          
          <button
            onClick={onLogout}
            className={`flex items-center justify-center p-3 rounded-2xl font-bold transition-all ${
              isDarkMode ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400' : 'bg-red-50 hover:bg-red-100 text-red-500'
            }`}
            title="Log out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default SidebarNav;
