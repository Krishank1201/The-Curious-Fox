import React, { useEffect, useState, useCallback } from 'react';
import * as Icons from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import learnerStateService from '../services/learnerStateService';
import knowledgeStateService from '../services/knowledgeStateService';
import reviewRecommendationService from '../services/reviewRecommendationService';
import forgettingCurveService from '../services/forgettingCurveService';
import KnowledgeStateCard from './KnowledgeStateCard';
import LSVRadarChart from './LSVRadarChart';
import { LearnerStateVector } from '../types';

interface Props {
  userId?: string;
  isDarkMode?: boolean;
}

const formatDate = (ms?: number) => (ms ? new Date(ms).toLocaleString() : '—');

const LearnerProfile: React.FC<Props> = ({ userId = 'me', isDarkMode = true }) => {
  const navigate = useNavigate();
  const [lsv, setLsv] = useState<LearnerStateVector | null>(null);
  const [knowledgeStates, setKnowledgeStates] = useState<Record<string, any>>({});
  const [revisionMetrics, setRevisionMetrics] = useState<any>(null);
  const [revisionQueue, setRevisionQueue] = useState<any[]>([]);
  const [retentionBandCounts, setRetentionBandCounts] = useState<any>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [refreshFlash, setRefreshFlash] = useState(false);

  const loadAllData = useCallback(() => {
    const s = learnerStateService.getState(userId) || learnerStateService.initLearner(userId);
    setLsv(s);
    
    // Load and calculate knowledge states with forgetting curve
    const allWithRetention = knowledgeStateService.getAllWithRetention(userId);
    setKnowledgeStates(allWithRetention);
    
    // Calculate revision metrics
    const metrics = reviewRecommendationService.getRevisionMetrics(allWithRetention);
    setRevisionMetrics(metrics);
    
    // Get revision queue
    const queue = reviewRecommendationService.getRevisionQueue(allWithRetention);
    setRevisionQueue(queue);
    
    // Get retention band counts
    const bandCounts = forgettingCurveService.getRetentionBandCounts(allWithRetention);
    setRetentionBandCounts(bandCounts);
  }, [userId]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const handleRefresh = () => {
    loadAllData();
    setRefreshFlash(true);
    setTimeout(() => setRefreshFlash(false), 800);
  };

  const handleResetProgress = () => {
    if (!showResetConfirm) {
      setShowResetConfirm(true);
      return;
    }
    // Reset all services
    learnerStateService.resetAll();
    knowledgeStateService.resetAll();
    const s = learnerStateService.initLearner(userId);
    setLsv(s);
    setKnowledgeStates({});
    setRevisionMetrics(null);
    setRevisionQueue([]);
    setRetentionBandCounts(null);
    setShowResetConfirm(false);
  };

  const handleReviewTopic = (topicId: string) => {
    // Navigate to the topic detail page for review
    navigate(`/topic/${topicId}`);
  };

  const handleExportProfile = () => {
    const data = {
      userId,
      exportedAt: new Date().toISOString(),
      learnerStateVector: lsv,
      knowledgeStates,
      revisionMetrics,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learner-profile-${userId}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!lsv) return <div className="p-8 text-center font-bold">Loading profile...</div>;

  const dims = Object.entries(lsv.dimensions) as [string, any][];

  const strengths = dims
    .slice()
    .sort((a, b) => b[1].value - a[1].value)
    .slice(0, 3)
    .map((d) => d[0]);

  const improvements = dims
    .slice()
    .sort((a, b) => a[1].value - b[1].value)
    .slice(0, 3)
    .map((d) => d[0]);

  const topicCount = Object.keys(knowledgeStates).length;

  return (
    <div className={`max-w-6xl mx-auto animate-fade-in ${refreshFlash ? 'ring-2 ring-indigo-500/30 rounded-[2.5rem] transition-all' : ''}`}>
      <div className="glass-card p-6 md:p-10 rounded-[2.5rem] shadow-2xl relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          {/* Header Area */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-orange-200/20 dark:border-white/10">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/')}
                className={`p-2.5 rounded-xl border transition-all active:scale-95 flex items-center justify-center shrink-0 ${
                  isDarkMode
                    ? 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-300 hover:text-white shadow-md'
                    : 'bg-orange-50 border-orange-200 hover:bg-orange-100 text-orange-600 hover:text-orange-700 shadow-sm'
                }`}
                title="Back to Dashboard"
              >
                <Icons.ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h2 className="text-3xl md:text-4xl font-black flex items-center gap-3 leading-tight">
                  <Icons.GraduationCap className="text-indigo-500 w-10 h-10 shrink-0" />
                  Learner Profile
                </h2>
                <p className="opacity-60 text-sm mt-1">Track and manage your real-time knowledge state vector and forgetting curve analytics.</p>
              </div>
            </div>
            
            {/* Header Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                className={`px-4 py-2 text-sm font-bold rounded-xl transition-all shadow-md active:scale-95 flex items-center gap-2 border ${
                  isDarkMode 
                    ? 'bg-indigo-500/10 border-indigo-500/20 hover:bg-indigo-500/20 text-indigo-400 shadow-lg shadow-indigo-500/5' 
                    : 'bg-indigo-50 border-indigo-200 hover:bg-indigo-100 text-indigo-600 shadow-sm'
                }`}
                onClick={handleRefresh}
                title="Refresh all data"
              >
                <Icons.RefreshCw className={`w-4 h-4 ${refreshFlash ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                className={`px-4 py-2 text-sm font-bold rounded-xl transition-all shadow-md active:scale-95 flex items-center gap-2 border ${
                  isDarkMode 
                    ? 'bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20 text-emerald-400' 
                    : 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100 text-emerald-600 shadow-sm'
                }`}
                onClick={handleExportProfile}
                title="Export profile data as JSON"
              >
                <Icons.Download className="w-4 h-4" />
                Export
              </button>
              <button
                className={`px-4 py-2 text-sm font-bold rounded-xl transition-all shadow-md active:scale-95 flex items-center gap-2 border ${
                  showResetConfirm
                    ? 'bg-rose-500 border-rose-600 text-white animate-pulse'
                    : isDarkMode 
                      ? 'bg-rose-500/15 border-rose-500/30 hover:bg-rose-500/25 text-rose-400 shadow-lg shadow-rose-500/5' 
                      : 'bg-rose-50 border-rose-200 hover:bg-rose-100 text-rose-600 shadow-sm'
                }`}
                onClick={handleResetProgress}
                title={showResetConfirm ? 'Click again to confirm reset' : 'Reset learning progression'}
              >
                <Icons.RotateCcw className="w-4 h-4" />
                {showResetConfirm ? 'Confirm Reset?' : 'Reset Progress'}
              </button>
              {showResetConfirm && (
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="px-3 py-2 text-sm font-bold rounded-xl border border-white/20 hover:bg-white/10 transition-all"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>

          {/* Quick Action Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            <button
              onClick={() => navigate('/assessment')}
              className={`p-4 rounded-2xl border transition-all active:scale-95 hover:scale-[1.02] flex flex-col items-center gap-2 ${
                isDarkMode
                  ? 'bg-violet-500/10 border-violet-500/20 hover:bg-violet-500/20 text-violet-400'
                  : 'bg-violet-50 border-violet-200 hover:bg-violet-100 text-violet-600'
              }`}
            >
              <Icons.ClipboardCheck className="w-6 h-6" />
              <span className="text-xs font-bold">Take Assessment</span>
            </button>
            <button
              onClick={() => navigate('/chat')}
              className={`p-4 rounded-2xl border transition-all active:scale-95 hover:scale-[1.02] flex flex-col items-center gap-2 ${
                isDarkMode
                  ? 'bg-orange-500/10 border-orange-500/20 hover:bg-orange-500/20 text-orange-400'
                  : 'bg-orange-50 border-orange-200 hover:bg-orange-100 text-orange-600'
              }`}
            >
              <Icons.MessageSquare className="w-6 h-6" />
              <span className="text-xs font-bold">Chat with Dr. Fox</span>
            </button>
            <button
              onClick={() => navigate('/quiz')}
              className={`p-4 rounded-2xl border transition-all active:scale-95 hover:scale-[1.02] flex flex-col items-center gap-2 ${
                isDarkMode
                  ? 'bg-blue-500/10 border-blue-500/20 hover:bg-blue-500/20 text-blue-400'
                  : 'bg-blue-50 border-blue-200 hover:bg-blue-100 text-blue-600'
              }`}
            >
              <Icons.Brain className="w-6 h-6" />
              <span className="text-xs font-bold">Practice Quiz</span>
            </button>
            <button
              onClick={() => navigate('/rewards')}
              className={`p-4 rounded-2xl border transition-all active:scale-95 hover:scale-[1.02] flex flex-col items-center gap-2 ${
                isDarkMode
                  ? 'bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/20 text-amber-400'
                  : 'bg-amber-50 border-amber-200 hover:bg-amber-100 text-amber-600'
              }`}
            >
              <Icons.Trophy className="w-6 h-6" />
              <span className="text-xs font-bold">Rewards</span>
            </button>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column: Radar Chart */}
            <div className={`flex justify-center items-start rounded-[2rem] p-6 border shadow-inner shrink-0 self-start ${
              isDarkMode ? 'bg-white/5 border-white/5' : 'bg-orange-500/5 border-orange-500/10'
            }`}>
              <LSVRadarChart lsv={lsv} isDarkMode={isDarkMode} />
            </div>
            
            {/* Right Column: Breakdown & Lists */}
            <div className="flex-1 space-y-8">
              {/* Dimension Table */}
              <div>
                <h3 className="text-xl font-bold mb-4 text-orange-500 flex items-center gap-2">
                  <Icons.Activity className="w-5 h-5" />
                  Dimension Breakdown
                </h3>
                <div className={`overflow-x-auto rounded-2xl border ${isDarkMode ? 'border-white/10 bg-white/5' : 'border-orange-200/20 bg-orange-500/5'}`}>
                  <table className="w-full text-sm table-auto border-collapse">
                    <thead>
                      <tr className={`${isDarkMode ? 'bg-white/10' : 'bg-orange-100/50'} text-xs font-bold uppercase tracking-wider`}>
                        <th className="text-left px-4 py-3">Dimension</th>
                        <th className="px-4 py-3 text-center">Value</th>
                        <th className="px-4 py-3 text-center">Confidence</th>
                        <th className="px-4 py-3 text-center">Evidence</th>
                        <th className="px-4 py-3 text-center">Last Updated</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDarkMode ? 'divide-white/5' : 'divide-orange-200/10'}`}>
                      {dims.map(([name, m]) => (
                        <tr key={name} className={`${isDarkMode ? 'hover:bg-white/5' : 'hover:bg-orange-500/5'} transition-colors`}>
                          <td className="px-4 py-3 font-medium">{name.replace(/([A-Z])/g, ' $1').trim()}</td>
                          <td className="px-4 py-3 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <div className={`w-16 h-1.5 rounded-full overflow-hidden ${isDarkMode ? 'bg-white/10' : 'bg-orange-100'}`}>
                                <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${Math.round(m.value)}%` }} />
                              </div>
                              <span className="font-bold text-indigo-500 dark:text-indigo-400 w-8">{Math.round(m.value)}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center font-mono opacity-80">{(m.confidence || 0).toFixed(2)}</td>
                          <td className="px-4 py-3 text-center font-semibold text-emerald-600 dark:text-emerald-400">{m.evidenceCount || 0}</td>
                          <td className="px-4 py-3 text-center opacity-60 font-mono text-xs">{formatDate(m.lastUpdated)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Insights */}
              <div className={`border rounded-[1.5rem] p-6 space-y-4 ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-orange-500/5 border-orange-200/20'}`}>
                <h4 className="text-lg font-bold flex items-center gap-2">
                  <Icons.Sparkles className="text-orange-500 w-5 h-5" />
                  Learner Insights
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <Icons.TrendingUp className="w-3.5 h-3.5" /> Strength Areas
                    </span>
                    <p className="mt-1 text-sm font-medium">{strengths.map(s => s.replace(/([A-Z])/g, ' $1').trim()).join(', ')}</p>
                  </div>
                  <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400 flex items-center gap-1.5">
                      <Icons.Target className="w-3.5 h-3.5" /> Improvement Areas
                    </span>
                    <p className="mt-1 text-sm font-medium">{improvements.map(s => s.replace(/([A-Z])/g, ' $1').trim()).join(', ')}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className={`rounded-xl p-3 ${isDarkMode ? 'bg-white/5' : 'bg-orange-50'}`}>
                    <div className="text-2xl font-black text-orange-500">{topicCount}</div>
                    <div className="text-[10px] opacity-60 uppercase font-bold">Topics Tracked</div>
                  </div>
                  <div className={`rounded-xl p-3 ${isDarkMode ? 'bg-white/5' : 'bg-orange-50'}`}>
                    <div className="text-2xl font-black text-indigo-500">{dims.reduce((s, [, m]) => s + (m.evidenceCount || 0), 0)}</div>
                    <div className="text-[10px] opacity-60 uppercase font-bold">Total Evidence</div>
                  </div>
                  <div className={`rounded-xl p-3 ${isDarkMode ? 'bg-white/5' : 'bg-orange-50'}`}>
                    <div className="text-2xl font-black text-emerald-500">{Math.round(dims.reduce((s, [, m]) => s + (m.value || 0), 0) / dims.length)}</div>
                    <div className="text-[10px] opacity-60 uppercase font-bold">Avg Score</div>
                  </div>
                </div>
              </div>

              {/* Forgetting Analytics */}
              <div className="space-y-4">
                <h4 className="text-lg font-bold flex items-center gap-2">
                  <Icons.TrendingDown className="text-orange-500 w-5 h-5" />
                  Forgetting Analytics
                </h4>
                
                {revisionMetrics && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 text-center">
                      <div className="text-2xl font-black text-blue-500 dark:text-blue-400">{Math.round(revisionMetrics.averageRetention)}%</div>
                      <div className="text-[10px] opacity-60 mt-1 uppercase font-bold tracking-wider">Avg Retention</div>
                    </div>
                    <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-3 text-center">
                      <div className="text-2xl font-black text-orange-500 dark:text-orange-400">{revisionMetrics.atRiskCount}</div>
                      <div className="text-[10px] opacity-60 mt-1 uppercase font-bold tracking-wider">At Risk (&lt;50%)</div>
                    </div>
                    <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 text-center">
                      <div className="text-2xl font-black text-rose-500 dark:text-rose-400">{revisionMetrics.criticalCount}</div>
                      <div className="text-[10px] opacity-60 mt-1 uppercase font-bold tracking-wider">Critical (&lt;40%)</div>
                    </div>
                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-center">
                      <div className="text-2xl font-black text-amber-500 dark:text-amber-400">{revisionMetrics.highPriorityCount}</div>
                      <div className="text-[10px] opacity-60 mt-1 uppercase font-bold tracking-wider">High Priority</div>
                    </div>
                  </div>
                )}

                {retentionBandCounts && (
                  <div className={`rounded-[1.5rem] p-5 border ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-orange-500/5 border-orange-200/20'}`}>
                    <h5 className="font-bold text-sm mb-3">Retention Band Distribution</h5>
                    <div className="space-y-2">
                      {[
                        { band: 'Excellent', count: retentionBandCounts.Excellent, colorClass: 'bg-emerald-500' },
                        { band: 'Strong', count: retentionBandCounts.Strong, colorClass: 'bg-blue-500' },
                        { band: 'Stable', count: retentionBandCounts.Stable, colorClass: 'bg-orange-500' },
                        { band: 'At Risk', count: retentionBandCounts['At Risk'], colorClass: 'bg-amber-500' },
                        { band: 'Critical', count: retentionBandCounts.Critical, colorClass: 'bg-rose-500' },
                      ].map((item) => (
                        <div key={item.band} className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full ${item.colorClass}`} />
                          <span className="text-xs flex-1">{item.band}</span>
                          <span className="font-bold text-sm">{item.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Revision Queue */}
              {revisionQueue.length > 0 && (
                <div className="space-y-4">
                  <h4 className="text-lg font-bold flex items-center gap-2">
                    <Icons.AlertTriangle className="text-orange-500 w-5 h-5" />
                    Topics At Risk (Review Recommended)
                  </h4>
                  <div className="space-y-2">
                    {revisionQueue.slice(0, 5).map((rec) => {
                      const priorityColors = {
                        HIGH: { bg: 'bg-rose-500/10', border: 'border-rose-500/20', badge: 'bg-rose-500/30 text-rose-300', bar: 'bg-rose-500' },
                        MEDIUM: { bg: 'bg-amber-500/10', border: 'border-amber-500/20', badge: 'bg-amber-500/30 text-amber-300', bar: 'bg-amber-500' },
                        LOW: { bg: 'bg-orange-500/10', border: 'border-orange-500/20', badge: 'bg-orange-500/30 text-orange-300', bar: 'bg-orange-500' },
                      };
                      const colors = priorityColors[rec.priority as keyof typeof priorityColors] || priorityColors.LOW;
                      return (
                        <div key={rec.topicId} className={`${colors.bg} border ${colors.border} rounded-xl p-4`}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${colors.badge}`}>
                                  {rec.priority}
                                </span>
                                <span className="font-bold text-sm">{rec.topicId.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').trim()}</span>
                              </div>
                              <div className="text-[11px] opacity-70 mb-2">{rec.reason}</div>
                              <div className={`w-full rounded-full h-1.5 overflow-hidden ${isDarkMode ? 'bg-white/5' : 'bg-black/5'}`}>
                                <div style={{ width: `${rec.retentionScore}%` }} className={`h-1.5 ${colors.bar}`} />
                              </div>
                              <div className="text-[9px] opacity-60 mt-1">Retention: {Math.round(rec.retentionScore)}%</div>
                            </div>
                            <button
                              onClick={() => handleReviewTopic(rec.topicId)}
                              className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-lg transition-all shadow-md active:scale-95 flex items-center gap-1.5"
                            >
                              <Icons.BookOpen className="w-3.5 h-3.5" />
                              Review
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Topic Mastery */}
              <div className="space-y-4">
                <h4 className="text-lg font-bold flex items-center gap-2">
                  <Icons.BookOpen className="text-orange-500 w-5 h-5" />
                  Topic Mastery
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.values(knowledgeStates).length === 0 && (
                    <div className={`col-span-full text-center py-12 rounded-2xl border ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-orange-50 border-orange-200'}`}>
                      <Icons.BookOpen className="w-12 h-12 mx-auto mb-3 opacity-20" />
                      <p className="text-sm opacity-50 mb-4">No topic mastery data yet. Start learning to see your progress here!</p>
                      <button
                        onClick={() => navigate('/')}
                        className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold rounded-xl transition-all active:scale-95"
                      >
                        Browse Topics
                      </button>
                    </div>
                  )}
                  {Object.values(knowledgeStates).map((entry: any) => (
                    <div key={entry.topicId} onClick={() => handleReviewTopic(entry.topicId)} className="cursor-pointer hover:scale-[1.02] transition-transform">
                      <KnowledgeStateCard entry={entry} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LearnerProfile;
