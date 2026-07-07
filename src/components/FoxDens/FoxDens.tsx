import React, { useState } from 'react';
import { Users, Plus, Hash, Mic, Video, Settings, Play } from 'lucide-react';
import { motion } from 'framer-motion';

interface FoxDensProps {
  isDarkMode: boolean;
}

const FoxDens: React.FC<FoxDensProps> = ({ isDarkMode }) => {
  const [activeDen, setActiveDen] = useState<string | null>(null);

  const dens = [
    { id: '1', name: 'CS101 Study Group', members: 4, active: true, topic: 'Algorithms' },
    { id: '2', name: 'ML Hackathon Prep', members: 3, active: true, topic: 'Neural Networks' },
    { id: '3', name: 'Late Night Foxes', members: 8, active: false, topic: 'General Study' },
  ];

  if (activeDen) {
    const den = dens.find(d => d.id === activeDen);
    return (
      <div className="h-[80vh] flex flex-col rounded-3xl overflow-hidden border border-orange-500/20 bg-black/40 backdrop-blur-xl">
        <div className="p-6 border-b border-white/10 flex justify-between items-center bg-orange-500/10">
          <div>
            <h2 className="text-2xl font-black text-orange-500 flex items-center gap-2">
              <Hash size={24} /> {den?.name}
            </h2>
            <p className="text-white/60 font-medium text-sm mt-1">Topic: {den?.topic}</p>
          </div>
          <button 
            onClick={() => setActiveDen(null)}
            className="px-4 py-2 bg-red-500/20 text-red-400 rounded-xl font-bold hover:bg-red-500 hover:text-white transition-all"
          >
            Leave Den
          </button>
        </div>
        
        <div className="flex-1 p-6 flex flex-col md:flex-row gap-6">
          {/* Main Stage (Shared PDF / Screen) */}
          <div className="flex-[3] rounded-2xl bg-black/50 border border-white/5 flex flex-col items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 mix-blend-overlay"></div>
            <Play size={64} className="text-white/20 mb-4" />
            <h3 className="text-xl font-bold text-white/40">Waiting for host to share a study document...</h3>
            <p className="text-white/30 mt-2">Only the host can upload PDFs to the Den.</p>
          </div>
          
          {/* Members Panel */}
          <div className="flex-1 flex flex-col gap-4">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex-1">
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                <Users size={20} className="text-orange-500" /> Active Foxes ({den?.members})
              </h3>
              <div className="space-y-3">
                {[...Array(den?.members || 1)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-sm font-bold shadow-lg">
                      F{i+1}
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-sm">Fox {i+1} {i === 0 && '(Host)'}</p>
                      <div className="flex items-center gap-1 text-green-400 text-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-400"></span> Online
                      </div>
                    </div>
                    <div className="flex gap-1 text-white/40">
                      <Mic size={16} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="p-4 rounded-2xl bg-orange-500/20 border border-orange-500/30">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-orange-500 flex items-center justify-center text-white">
                  🦊
                </div>
                <div>
                  <p className="font-bold text-orange-400">Dr. Fox (Moderator)</p>
                  <p className="text-xs text-white/60">Listening to conversation...</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-end mb-10">
        <div>
          <h1 className="text-4xl font-black mb-2 bg-clip-text text-transparent bg-gradient-to-r from-orange-500 to-amber-500 flex items-center gap-3">
            <Users size={40} className="text-orange-500" /> Fox Dens
          </h1>
          <p className={`font-medium ${isDarkMode ? 'text-gray-400' : 'text-slate-500'}`}>
            Join live multiplayer study spaces with friends and your AI tutor.
          </p>
        </div>
        <button className="px-6 py-3 bg-orange-500 text-white rounded-2xl font-bold flex items-center gap-2 hover:bg-orange-600 transition-all shadow-lg shadow-orange-500/30 active:scale-95">
          <Plus size={20} /> Create Den
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {dens.map((den, idx) => (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            key={den.id}
            className={`p-6 rounded-[2rem] border transition-all hover:scale-[1.02] cursor-pointer relative overflow-hidden group ${
              isDarkMode 
                ? 'bg-white/5 border-white/10 hover:border-orange-500/50 hover:bg-orange-500/5' 
                : 'bg-white border-orange-100 shadow-xl shadow-orange-100/50 hover:border-orange-400'
            }`}
            onClick={() => setActiveDen(den.id)}
          >
            <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
              <Hash size={64} className="text-orange-500" />
            </div>
            
            <div className="flex justify-between items-start mb-6">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white shadow-lg">
                <Users size={24} />
              </div>
              {den.active && (
                <div className="px-3 py-1 bg-red-500/20 text-red-500 rounded-full text-xs font-bold flex items-center gap-1.5 animate-pulse">
                  <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div> LIVE
                </div>
              )}
            </div>
            
            <h3 className="text-xl font-bold mb-1">{den.name}</h3>
            <p className={`text-sm font-medium mb-6 ${isDarkMode ? 'text-orange-400' : 'text-orange-600'}`}>
              Topic: {den.topic}
            </p>
            
            <div className="flex items-center justify-between mt-auto">
              <div className="flex -space-x-2">
                {[...Array(Math.min(den.members, 4))].map((_, i) => (
                  <div key={i} className="w-8 h-8 rounded-full bg-slate-800 border-2 border-orange-500 flex items-center justify-center text-[10px] text-white font-bold z-10">
                    F{i+1}
                  </div>
                ))}
                {den.members > 4 && (
                  <div className="w-8 h-8 rounded-full bg-orange-500 border-2 border-orange-900 flex items-center justify-center text-[10px] text-white font-bold z-0">
                    +{den.members - 4}
                  </div>
                )}
              </div>
              <button className="w-10 h-10 rounded-full bg-orange-500/20 text-orange-500 flex items-center justify-center group-hover:bg-orange-500 group-hover:text-white transition-all">
                <Play size={16} className="ml-1" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default FoxDens;
