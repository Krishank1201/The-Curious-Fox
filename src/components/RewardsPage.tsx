import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { User } from '../types';
import { PRIZE_TIERS } from '../constants';
import { getNextPrizeMilestone, getPrizeTierDetails } from '../services/pointsManager';
import * as Icons from 'lucide-react';

interface RewardsPageProps {
  user: User;
  isDarkMode: boolean;
}

const RewardsPage: React.FC<RewardsPageProps> = ({ user, isDarkMode }) => {
  const navigate = useNavigate();
  const currentTierDetails = getPrizeTierDetails(user.currentPrizeTier);
  const nextMilestone = getNextPrizeMilestone(user.totalPoints);

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.15 } }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  const progressPercent = nextMilestone
    ? Math.min(100, ((user.totalPoints - (currentTierDetails?.minPoints || 0)) / (nextMilestone.minPoints - (currentTierDetails?.minPoints || 0))) * 100)
    : 100;

  return (
    <div className="space-y-12">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-orange-300">Points & Rewards</p>
          <h1 className="text-3xl font-black">Your Achievement Dashboard</h1>
        </div>
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 rounded-2xl border border-orange-500/30 bg-orange-500/10 px-5 py-3 text-sm font-bold text-orange-400 transition hover:bg-orange-500/20"
        >
          <Icons.ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>
      </div>

      {/* Hero Section with Current Tier */}
      <section className="relative rounded-[3rem] overflow-hidden shadow-2xl">
        <div className={`absolute inset-0 ${isDarkMode ? 'bg-gradient-to-br from-orange-600/20 via-black to-black' : 'bg-gradient-to-br from-orange-100 via-white to-white'}`}></div>
        <div className={`absolute top-0 right-0 w-[500px] h-[500px] ${isDarkMode ? 'bg-orange-500/10' : 'bg-orange-500/5'} blur-[150px] rounded-full`}></div>
        
        <div className="relative p-12 md:p-16 flex flex-col md:flex-row items-center gap-12 justify-between">
          {/* Current Tier Display */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex-1"
          >
            <div className="text-center md:text-left">
              <p className={`text-sm font-bold uppercase tracking-widest ${isDarkMode ? 'text-orange-400' : 'text-orange-600'} mb-4`}>Current Status</p>
              <div className="text-6xl md:text-7xl font-black mb-4">{currentTierDetails?.badge}</div>
              <h1 className="text-4xl md:text-5xl font-black mb-2">{currentTierDetails?.title}</h1>
              <p className={`text-lg ${isDarkMode ? 'text-white/70' : 'text-black/70'}`}>{currentTierDetails?.description}</p>
              
              {/* Point Counter */}
              <div className={`mt-8 inline-block p-6 rounded-2xl ${isDarkMode ? 'bg-white/5 border border-white/10' : 'bg-orange-50 border border-orange-200'}`}>
                <div className="text-4xl font-black text-orange-500">{user.totalPoints}</div>
                <div className={`text-xs uppercase font-bold tracking-widest ${isDarkMode ? 'text-white/40' : 'text-black/40'}`}>Total Points Earned</div>
              </div>
            </div>
          </motion.div>

          {/* Progress to Next Tier */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex-1 w-full"
          >
            {nextMilestone ? (
              <div className={`p-8 rounded-3xl ${isDarkMode ? 'bg-white/5 border border-white/10' : 'bg-white border border-orange-200'} shadow-xl`}>
                <p className={`text-sm font-bold uppercase tracking-widest mb-4 ${isDarkMode ? 'text-white/60' : 'text-black/60'}`}>Next Achievement</p>
                <div className="text-3xl font-black mb-2">{PRIZE_TIERS.find(t => t.tier === nextMilestone.tier)?.badge}</div>
                <h3 className="text-2xl font-black mb-4">{nextMilestone.tier}</h3>
                
                {/* Progress Bar */}
                <div className="space-y-3">
                  <div className={`h-3 rounded-full overflow-hidden ${isDarkMode ? 'bg-white/10' : 'bg-orange-100'}`}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPercent}%` }}
                      transition={{ duration: 0.8, ease: 'easeInOut' }}
                      className="h-full bg-gradient-to-r from-orange-400 to-orange-600 rounded-full"
                    ></motion.div>
                  </div>
                  <div className="flex justify-between text-xs font-bold opacity-60">
                    <span>{user.totalPoints}</span>
                    <span>{nextMilestone.minPoints}</span>
                  </div>
                </div>
                
                <div className={`mt-6 p-4 rounded-xl ${isDarkMode ? 'bg-orange-500/10' : 'bg-orange-100'} border ${isDarkMode ? 'border-orange-500/20' : 'border-orange-200'}`}>
                  <p className="font-bold text-center">
                    <span className="text-orange-500">{nextMilestone.pointsNeeded}</span> points to {nextMilestone.tier}
                  </p>
                </div>
              </div>
            ) : (
              <div className={`p-8 rounded-3xl text-center ${isDarkMode ? 'bg-white/5 border border-white/10' : 'bg-white border border-orange-200'}`}>
                <Icons.Crown className="w-12 h-12 text-orange-500 mx-auto mb-4" />
                <h3 className="text-2xl font-black mb-2">Master's Peak</h3>
                <p className={`${isDarkMode ? 'text-white/60' : 'text-black/60'}`}>You've achieved the highest tier!</p>
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* All Prize Tiers */}
      <section>
        <h2 className="text-4xl font-black mb-10">Achievement Path</h2>
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {PRIZE_TIERS.map((tier) => {
            const isUnlocked = user.totalPoints >= tier.minPoints;
            const isCurrent = user.currentPrizeTier === tier.tier;

            return (
              <motion.div
                key={tier.tier}
                variants={item}
                className={`rounded-3xl p-8 border-2 transition-all duration-300 ${
                  isCurrent
                    ? `${isDarkMode ? 'bg-orange-500/20 border-orange-500' : 'bg-orange-100 border-orange-500'} shadow-xl shadow-orange-500/20`
                    : isUnlocked
                    ? `${isDarkMode ? 'bg-white/5 border-white/20 opacity-100' : 'bg-white border-orange-200 opacity-100'}`
                    : `${isDarkMode ? 'bg-white/5 border-white/10 opacity-40' : 'bg-white border-gray-200 opacity-40'}`
                }`}
              >
                <div className="text-5xl mb-4">{tier.badge}</div>
                <h3 className="text-2xl font-black mb-2">{tier.title}</h3>
                <p className={`text-sm mb-4 ${isDarkMode ? 'text-white/60' : 'text-black/60'}`}>{tier.description}</p>

                {/* Points Range */}
                <div className={`p-4 rounded-xl mb-4 ${isDarkMode ? 'bg-white/5' : 'bg-orange-50'}`}>
                  <p className="text-xs uppercase font-bold tracking-widest mb-1 opacity-60">Points Required</p>
                  <p className="text-xl font-black text-orange-500">
                    {tier.minPoints === 0
                      ? `0 - ${PRIZE_TIERS[PRIZE_TIERS.indexOf(tier) + 1]?.minPoints - 1 || ''}`
                      : tier.maxPoints === Infinity
                      ? `${tier.minPoints}+`
                      : `${tier.minPoints} - ${tier.maxPoints}`}
                  </p>
                </div>

                {/* Rewards */}
                <div>
                  <p className="text-xs uppercase font-bold tracking-widest mb-3 opacity-60">Unlocks</p>
                  <ul className="space-y-2">
                    {tier.rewards.map((reward, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <Icons.Check size={16} className="text-orange-500 mt-1 flex-shrink-0" />
                        <span>{reward}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Status Badge */}
                {isCurrent && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="mt-6 w-full py-2 bg-orange-500 text-white rounded-xl font-black text-center"
                  >
                    Current Tier ⭐
                  </motion.div>
                )}
                {isUnlocked && !isCurrent && (
                  <div className="mt-6 w-full py-2 bg-green-500/20 text-green-400 rounded-xl font-bold text-center text-sm">
                    Unlocked ✓
                  </div>
                )}
                {!isUnlocked && (
                  <div className="mt-6 w-full py-2 bg-gray-500/20 text-gray-400 rounded-xl font-bold text-center text-sm">
                    Locked 🔒
                  </div>
                )}
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      {/* Recent Activity */}
      {user.pointHistory && user.pointHistory.length > 0 && (
        <section>
          <h2 className="text-4xl font-black mb-10">Recent Activity</h2>
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="space-y-3"
          >
            {[...user.pointHistory].reverse().slice(0, 10).map((entry) => (
              <motion.div
                key={entry.id}
                variants={item}
                className={`p-6 rounded-2xl flex items-center justify-between border ${
                  isDarkMode
                    ? 'bg-white/5 border-white/10 hover:bg-white/10'
                    : 'bg-white border-orange-100 hover:bg-orange-50'
                } transition-colors`}
              >
                <div className="flex-1">
                  <p className="font-bold capitalize">{entry.activity.replace(/_/g, ' ')}</p>
                  <p className={`text-sm ${isDarkMode ? 'text-white/60' : 'text-black/60'}`}>{entry.description}</p>
                  <p className={`text-xs mt-2 ${isDarkMode ? 'text-white/40' : 'text-black/40'}`}>
                    {new Date(entry.timestamp).toLocaleDateString()} {new Date(entry.timestamp).toLocaleTimeString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-black text-orange-500">+{entry.points}</p>
                  <p className="text-xs uppercase font-bold tracking-widest text-orange-400">Points</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </section>
      )}

    </div>
  );
};

export default RewardsPage;
