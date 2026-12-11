import React, { useEffect, useState } from 'react';
import { Award, TrendingUp, Target, X, Sparkles, GraduationCap, RotateCcw } from 'lucide-react';

interface BabyFoxSummaryProps {
  summary: string;
  score: number;
  strengths: string[];
  improvements: string[];
  misconceptions?: string[];
  roundNumber: number;
  onDismiss: () => void;
  onExplainGaps?: () => void;
  onRetryWeakAreas?: () => void;
  isActionDisabled?: boolean;
  isDarkMode: boolean;
}

const BabyFoxSummary: React.FC<BabyFoxSummaryProps> = ({
  summary,
  score,
  strengths,
  improvements,
  misconceptions,
  roundNumber,
  onDismiss,
  onExplainGaps,
  onRetryWeakAreas,
  isActionDisabled = false,
  isDarkMode,
}) => {
  const [animatedScore, setAnimatedScore] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Animate in
    setTimeout(() => setIsVisible(true), 100);
    // Animate score counter
    const duration = 1500;
    const steps = 60;
    const increment = score / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += increment;
      if (current >= score) {
        setAnimatedScore(score);
        clearInterval(timer);
      } else {
        setAnimatedScore(Math.round(current));
      }
    }, duration / steps);
    return () => clearInterval(timer);
  }, [score]);

  const getScoreColor = () => {
    if (score >= 90) return '#22c55e';
    if (score >= 70) return '#f59e0b';
    if (score >= 50) return '#f97316';
    return '#ef4444';
  };

  const getScoreLabel = () => {
    if (score >= 90) return 'Excellent! 🌟';
    if (score >= 70) return 'Great job! 🎉';
    if (score >= 50) return 'Good effort! 💪';
    if (score >= 30) return 'Keep going! 📚';
    return 'Just starting! 🌱';
  };

  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (animatedScore / 100) * circumference;

  return (
    <div
      className={`mx-auto max-w-[90%] my-4 rounded-2xl overflow-hidden transition-all duration-500 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
      style={{
        background: isDarkMode
          ? 'linear-gradient(135deg, rgba(251, 146, 60, 0.15), rgba(168, 85, 247, 0.15))'
          : 'linear-gradient(135deg, rgba(255, 237, 213, 0.9), rgba(243, 232, 255, 0.9))',
        border: `1px solid ${isDarkMode ? 'rgba(251, 146, 60, 0.3)' : 'rgba(251, 146, 60, 0.4)'}`,
        backdropFilter: 'blur(12px)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 pb-2">
        <div className="flex items-center gap-2">
          <Sparkles size={20} style={{ color: '#f59e0b' }} />
          <span className="font-bold text-sm" style={{ color: isDarkMode ? '#fbbf24' : '#d97706' }}>
            🐣 Baby Fox Summary — Round {roundNumber}
          </span>
        </div>
        <button
          onClick={onDismiss}
          className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
          style={{ color: isDarkMode ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.4)' }}
        >
          <X size={16} />
        </button>
      </div>

      {/* Score + Summary */}
      <div className="flex items-center gap-5 px-5 py-3">
        {/* Circular Score */}
        <div className="relative shrink-0" style={{ width: 100, height: 100 }}>
          <svg width="100" height="100" viewBox="0 0 100 100">
            <circle
              cx="50" cy="50" r="45"
              fill="none"
              stroke={isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}
              strokeWidth="8"
            />
            <circle
              cx="50" cy="50" r="45"
              fill="none"
              stroke={getScoreColor()}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 50 50)"
              style={{ transition: 'stroke-dashoffset 1.5s ease-out' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-black" style={{ color: getScoreColor() }}>
              {animatedScore}
            </span>
            <span className="text-[9px] opacity-50 font-medium">/ 100</span>
          </div>
        </div>

        {/* Summary Text */}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold mb-1" style={{ color: getScoreColor() }}>
            {getScoreLabel()}
          </p>
          <p className="text-xs leading-relaxed opacity-80">{summary}</p>
        </div>
      </div>

      {/* Strengths & Improvements */}
      <div className="grid grid-cols-2 gap-3 px-5 pb-4">
        {/* Strengths */}
        {strengths.length > 0 && (
          <div
            className="rounded-xl p-3"
            style={{
              background: isDarkMode ? 'rgba(34, 197, 94, 0.1)' : 'rgba(34, 197, 94, 0.08)',
              border: `1px solid ${isDarkMode ? 'rgba(34, 197, 94, 0.2)' : 'rgba(34, 197, 94, 0.15)'}`,
            }}
          >
            <div className="flex items-center gap-1.5 mb-2">
              <Award size={14} style={{ color: '#22c55e' }} />
              <span className="text-[11px] font-bold" style={{ color: '#22c55e' }}>Strengths</span>
            </div>
            {strengths.map((s, i) => (
              <div key={i} className="flex items-start gap-1.5 mb-1">
                <span className="text-[10px] mt-0.5" style={{ color: '#22c55e' }}>✓</span>
                <span className="text-[11px] opacity-80 leading-snug">{s}</span>
              </div>
            ))}
          </div>
        )}

        {/* Improvements */}
        {improvements.length > 0 && (
          <div
            className="rounded-xl p-3"
            style={{
              background: isDarkMode ? 'rgba(249, 115, 22, 0.1)' : 'rgba(249, 115, 22, 0.08)',
              border: `1px solid ${isDarkMode ? 'rgba(249, 115, 22, 0.2)' : 'rgba(249, 115, 22, 0.15)'}`,
            }}
          >
            <div className="flex items-center gap-1.5 mb-2">
              <Target size={14} style={{ color: '#f97316' }} />
              <span className="text-[11px] font-bold" style={{ color: '#f97316' }}>To Improve</span>
            </div>
            {improvements.map((s, i) => (
              <div key={i} className="flex items-start gap-1.5 mb-1">
                <TrendingUp size={10} className="mt-0.5 shrink-0" style={{ color: '#f97316' }} />
                <span className="text-[11px] opacity-80 leading-snug">{s}</span>
              </div>
            ))}
          </div>
        )}

        {/* Misconceptions */}
        {misconceptions && misconceptions.length > 0 && (
          <div
            className="rounded-xl p-3 col-span-2"
            style={{
              background: isDarkMode ? 'rgba(239, 68, 68, 0.1)' : 'rgba(239, 68, 68, 0.08)',
              border: `1px solid ${isDarkMode ? 'rgba(239, 68, 68, 0.2)' : 'rgba(239, 68, 68, 0.15)'}`,
            }}
          >
            <div className="flex items-center gap-1.5 mb-2">
              <Target size={14} style={{ color: '#ef4444' }} />
              <span className="text-[11px] font-bold" style={{ color: '#ef4444' }}>Misconceptions</span>
            </div>
            {misconceptions.map((m, i) => (
              <div key={i} className="flex items-start gap-1.5 mb-1">
                <X size={10} className="mt-0.5 shrink-0" style={{ color: '#ef4444' }} />
                <span className="text-[11px] opacity-80 leading-snug">{m}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Post-Report Actions */}
      {(onExplainGaps || onRetryWeakAreas) && (
        <div
          className="px-5 py-3 flex flex-wrap items-center gap-2.5 border-t"
          style={{
            borderColor: isDarkMode ? 'rgba(251, 146, 60, 0.2)' : 'rgba(251, 146, 60, 0.25)',
            background: isDarkMode ? 'rgba(0, 0, 0, 0.2)' : 'rgba(255, 255, 255, 0.45)',
          }}
        >
          {onExplainGaps && (
            <button
              type="button"
              onClick={onExplainGaps}
              disabled={isActionDisabled}
              className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-orange-500 text-white hover:bg-orange-600 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
            >
              <GraduationCap size={15} />
              <span>Explain My Gaps (Ask Dr. Fox)</span>
            </button>
          )}
          {onRetryWeakAreas && (
            <button
              type="button"
              onClick={onRetryWeakAreas}
              disabled={isActionDisabled}
              className={`flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                isDarkMode
                  ? 'bg-purple-500/20 border-purple-400/40 text-purple-200 hover:bg-purple-500/30'
                  : 'bg-purple-100 border-purple-300 text-purple-800 hover:bg-purple-200'
              }`}
            >
              <RotateCcw size={14} />
              <span>Retry Weak Areas (Round {roundNumber + 1})</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default BabyFoxSummary;
