import React, { useState } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { Check, X, RefreshCw, Zap } from 'lucide-react';

interface Flashcard {
  id: string;
  front: string;
  back: string;
  topic: string;
}

const mockCards: Flashcard[] = [
  { id: '1', topic: 'Machine Learning', front: 'What is the vanishing gradient problem?', back: 'As backpropagation goes to earlier layers, gradients become incredibly small, stopping weights from updating effectively.' },
  { id: '2', topic: 'Data Structures', front: 'Time complexity of inserting into a Heap?', back: 'O(log n)' },
  { id: '3', topic: 'React', front: 'What does useEffect do?', back: 'It lets you perform side effects in function components, like fetching data or setting up subscriptions.' },
  { id: '4', topic: 'System Design', front: 'What is a load balancer?', back: 'A device that acts as a reverse proxy and distributes network or application traffic across a number of servers.' },
];

interface DailyRunProps {
  isDarkMode: boolean;
}

const DailyRun: React.FC<DailyRunProps> = ({ isDarkMode }) => {
  const [cards, setCards] = useState<Flashcard[]>(mockCards);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [completed, setCompleted] = useState(false);
  
  // Motion values for swipe
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-15, 15]);
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0, 1, 1, 1, 0]);
  const crossOpacity = useTransform(x, [-100, 0], [1, 0]);
  const checkOpacity = useTransform(x, [0, 100], [0, 1]);

  const handleDragEnd = (event: any, info: any) => {
    if (info.offset.x > 100) {
      handleSwipe('right');
    } else if (info.offset.x < -100) {
      handleSwipe('left');
    }
  };

  const handleSwipe = (direction: 'left' | 'right') => {
    setIsFlipped(false);
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      setCompleted(true);
    }
  };

  const currentCard = cards[currentIndex];

  if (completed) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] text-center">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-32 h-32 bg-orange-500 rounded-full flex items-center justify-center text-white mb-6 shadow-2xl shadow-orange-500/50"
        >
          <Zap size={64} />
        </motion.div>
        <h1 className="text-4xl font-black mb-4 bg-clip-text text-transparent bg-gradient-to-r from-orange-500 to-amber-500">
          Run Complete!
        </h1>
        <p className={`text-lg max-w-md ${isDarkMode ? 'text-gray-400' : 'text-slate-600'}`}>
          You've reinforced {cards.length} neural connections today. Come back tomorrow for your next Fox Run!
        </p>
        <button 
          onClick={() => { setCompleted(false); setCurrentIndex(0); }}
          className="mt-8 px-8 py-4 bg-orange-500 text-white rounded-2xl font-bold hover:bg-orange-600 transition-all shadow-xl active:scale-95 flex items-center gap-2"
        >
          <RefreshCw size={20} /> Run Again
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh]">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-black mb-2 bg-clip-text text-transparent bg-gradient-to-r from-orange-500 to-amber-500">
          The Daily Fox Run
        </h1>
        <p className={`font-medium ${isDarkMode ? 'text-gray-400' : 'text-slate-500'}`}>
          Swipe right if you knew it, left to review again tomorrow.
        </p>
        <div className="mt-4 flex gap-2 justify-center">
          {cards.map((_, idx) => (
            <div 
              key={idx} 
              className={`h-2 rounded-full transition-all ${
                idx < currentIndex ? 'w-8 bg-green-500' : idx === currentIndex ? 'w-8 bg-orange-500' : `w-4 ${isDarkMode ? 'bg-white/10' : 'bg-black/10'}`
              }`}
            />
          ))}
        </div>
      </div>

      <div className="relative w-full max-w-sm aspect-[3/4] perspective-1000">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={currentCard.id}
            style={{ x, rotate, opacity }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={handleDragEnd}
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, transition: { duration: 0.2 } }}
            className={`absolute inset-0 w-full h-full rounded-[2.5rem] shadow-2xl cursor-grab active:cursor-grabbing border-4 ${
              isDarkMode ? 'bg-gray-900 border-white/5' : 'bg-white border-white'
            }`}
            onClick={() => setIsFlipped(!isFlipped)}
          >
            {/* Action Overlays */}
            <motion.div style={{ opacity: checkOpacity }} className="absolute top-8 left-8 p-4 bg-green-500/20 text-green-500 rounded-full border border-green-500/50 z-20 transform -rotate-12">
              <Check size={48} />
            </motion.div>
            <motion.div style={{ opacity: crossOpacity }} className="absolute top-8 right-8 p-4 bg-red-500/20 text-red-500 rounded-full border border-red-500/50 z-20 transform rotate-12">
              <X size={48} />
            </motion.div>

            <motion.div 
              className="w-full h-full flex flex-col items-center justify-center p-8 text-center"
              initial={false}
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 20 }}
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Front */}
              <div 
                className="absolute inset-0 w-full h-full flex flex-col items-center justify-center p-8 text-center backface-hidden"
              >
                <span className="absolute top-8 px-4 py-1.5 rounded-full bg-orange-500/10 text-orange-500 font-bold text-sm tracking-wider uppercase">
                  {currentCard.topic}
                </span>
                <h2 className="text-2xl md:text-3xl font-bold leading-tight">
                  {currentCard.front}
                </h2>
                <p className="absolute bottom-8 opacity-40 font-medium text-sm animate-pulse">
                  Tap to flip
                </p>
              </div>

              {/* Back */}
              <div 
                className={`absolute inset-0 w-full h-full flex flex-col items-center justify-center p-8 text-center backface-hidden ${
                  isDarkMode ? 'bg-orange-500/5' : 'bg-orange-50'
                } rounded-[2.2rem]`}
                style={{ transform: 'rotateY(180deg)' }}
              >
                <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center text-white mb-6">
                  <span className="font-black">🦊</span>
                </div>
                <p className="text-xl md:text-2xl font-medium leading-relaxed">
                  {currentCard.back}
                </p>
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>
      
      <div className="flex gap-6 mt-12">
        <button 
          onClick={() => handleSwipe('left')}
          className="w-16 h-16 rounded-full bg-white text-red-500 shadow-xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all border border-red-100"
        >
          <X size={28} />
        </button>
        <button 
          onClick={() => handleSwipe('right')}
          className="w-16 h-16 rounded-full bg-orange-500 text-white shadow-xl shadow-orange-500/30 flex items-center justify-center hover:scale-110 active:scale-95 transition-all"
        >
          <Check size={28} />
        </button>
      </div>
    </div>
  );
};

export default DailyRun;
