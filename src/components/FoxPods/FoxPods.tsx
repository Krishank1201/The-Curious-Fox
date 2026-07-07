import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Headphones, Play, Pause, SkipBack, SkipForward, Mic, Volume2 } from 'lucide-react';

interface FoxPodsProps {
  isDarkMode: boolean;
}

const FoxPods: React.FC<FoxPodsProps> = ({ isDarkMode }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  return (
    <div className="max-w-4xl mx-auto h-[80vh] flex flex-col">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-black mb-2 bg-clip-text text-transparent bg-gradient-to-r from-orange-500 to-amber-500 flex justify-center items-center gap-3">
          <Headphones size={40} className="text-orange-500" /> Fox Pods
        </h1>
        <p className={`font-medium ${isDarkMode ? 'text-gray-400' : 'text-slate-500'}`}>
          Listen to AI-generated podcasts of your study material.
        </p>
      </div>

      <div className={`flex-1 rounded-[2.5rem] border overflow-hidden flex flex-col relative ${
        isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white border-orange-100 shadow-xl shadow-orange-100/50'
      }`}>
        
        {/* Dynamic Visualizer Area */}
        <div className="flex-1 flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-black to-slate-900">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20"></div>
          
          <div className="flex items-center gap-8 md:gap-16 z-10 relative">
            {/* Dr Fox Avatar */}
            <div className="flex flex-col items-center">
              <motion.div 
                animate={isPlaying && !isSpeaking ? { scale: [1, 1.1, 1], boxShadow: ['0px 0px 0px rgba(249,115,22,0)', '0px 0px 30px rgba(249,115,22,0.8)', '0px 0px 0px rgba(249,115,22,0)'] } : {}}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-orange-500 flex items-center justify-center text-4xl md:text-5xl shadow-lg border-4 border-black"
              >
                🦊
              </motion.div>
              <span className="mt-3 font-bold text-orange-400 bg-black/50 px-3 py-1 rounded-full text-sm backdrop-blur-md">Dr. Fox</span>
            </div>
            
            {/* Audio Waves Placeholder */}
            <div className="flex items-center gap-1">
              {[...Array(12)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={isPlaying ? { height: [10, Math.random() * 50 + 20, 10] } : { height: 10 }}
                  transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.1 }}
                  className="w-2 md:w-3 bg-gradient-to-t from-orange-600 to-amber-400 rounded-full"
                />
              ))}
            </div>
            
            {/* Guest AI Avatar */}
            <div className="flex flex-col items-center">
              <motion.div 
                animate={isPlaying && isSpeaking ? { scale: [1, 1.1, 1], boxShadow: ['0px 0px 0px rgba(59,130,246,0)', '0px 0px 30px rgba(59,130,246,0.8)', '0px 0px 0px rgba(59,130,246,0)'] } : {}}
                transition={{ duration: 2, repeat: Infinity }}
                className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-blue-500 flex items-center justify-center text-4xl md:text-5xl shadow-lg border-4 border-black"
              >
                🤖
              </motion.div>
              <span className="mt-3 font-bold text-blue-400 bg-black/50 px-3 py-1 rounded-full text-sm backdrop-blur-md">Guest AI</span>
            </div>
          </div>

          {/* User Interruption Button */}
          <button 
            onMouseDown={() => { setIsPlaying(false); setIsSpeaking(true); }}
            onMouseUp={() => { setIsPlaying(true); setIsSpeaking(false); }}
            className="absolute bottom-8 right-8 w-16 h-16 rounded-full bg-red-500 text-white flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all z-20 group"
          >
            <Mic size={24} className="group-active:animate-bounce" />
            <span className="absolute -top-10 bg-black/80 text-white text-xs px-3 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
              Hold to interrupt
            </span>
          </button>
        </div>

        {/* Player Controls */}
        <div className={`p-6 border-t ${isDarkMode ? 'border-white/10 bg-white/5' : 'border-orange-100 bg-orange-50'}`}>
          <div className="mb-4">
            <h3 className="font-bold text-xl">Episode 4: The Secrets of Neural Networks</h3>
            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-slate-500'}`}>Generated from: DeepLearning_Notes.pdf</p>
          </div>
          
          <div className="flex items-center gap-4 mb-6">
            <span className="text-xs font-medium w-10 text-right">12:34</span>
            <div className="flex-1 h-2 bg-black/20 rounded-full overflow-hidden relative cursor-pointer">
              <div className="absolute top-0 left-0 h-full w-1/3 bg-orange-500"></div>
            </div>
            <span className="text-xs font-medium w-10">45:00</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex gap-4 text-slate-500">
              <Volume2 size={24} className="cursor-pointer hover:text-orange-500 transition-colors" />
            </div>
            
            <div className="flex items-center gap-6">
              <button className="text-slate-500 hover:text-orange-500 transition-colors">
                <SkipBack size={32} />
              </button>
              <button 
                onClick={() => setIsPlaying(!isPlaying)}
                className="w-16 h-16 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-lg hover:bg-orange-600 transition-all active:scale-95 hover:scale-105"
              >
                {isPlaying ? <Pause size={32} /> : <Play size={32} className="ml-1" />}
              </button>
              <button className="text-slate-500 hover:text-orange-500 transition-colors">
                <SkipForward size={32} />
              </button>
            </div>
            
            <div className="w-10"></div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default FoxPods;
