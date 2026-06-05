import React from 'react';
import { Bot, Baby } from 'lucide-react';

interface ModeToggleProps {
  mode: 'dr_fox' | 'baby_fox';
  onToggle: () => void;
  isDarkMode: boolean;
}

const ModeToggle: React.FC<ModeToggleProps> = ({ mode, onToggle, isDarkMode }) => {
  return (
    <button
      onClick={onToggle}
      className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${
        isDarkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-orange-100 hover:bg-orange-200'
      }`}
    >
      {mode === 'dr_fox' ? <Bot size={18} /> : <Baby size={18} />}
      <span className="text-sm font-bold">
        {mode === 'dr_fox' ? 'Dr. Fox' : 'Baby Fox'}
      </span>
    </button>
  );
};

export default ModeToggle;