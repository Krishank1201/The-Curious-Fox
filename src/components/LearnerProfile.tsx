import React, { useEffect, useState } from 'react';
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

  useEffect(() => {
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

  return (
    <div className="max-w-6xl mx-auto animate-fade-in">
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
            <div className="flex items-center gap-3">
              <button
                className={`px-4 py-2 text-sm font-bold rounded-xl transition-all shadow-md active:scale-95 flex items-center gap-2 border ${
                  isDarkMode 
                    ? 'bg-indigo-500/10 border-indigo-500/20 hover:bg-indigo-500/20 text-indigo-400 shadow-lg shadow-indigo-500/5' 
                    : 'bg-indigo-50 border-indigo-200 hover:bg-indigo-100 text-indigo-600 shadow-sm'
                }`}
                onClick={() => {
                  const s = learnerStateService.getState(userId);
                  if (s) setLsv({ ...s });
                }}
                title="Refresh page state"
              >
                <Icons.RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              <button
                className={`px-4 py-2 text-sm font-bold rounded-xl transition-all shadow-md active:scale-95 flex items-center gap-2 border ${
                  isDarkMode 
                    ? 'bg-rose-500/15 border-rose-500/30 hover:bg-rose-500/25 text-rose-400 shadow-lg shadow-rose-500/5' 
                    : 'bg-rose-50 border-rose-200 hover:bg-rose-100 text-rose-600 shadow-sm'
                }`}
                onClick={() => {
                  learnerStateService.resetAll();
                  const s = learnerStateService.initLearner(userId);
                  setLsv(s);
                }}
                title="Reset learning progression"
              >
                <Icons.RotateCcw className="w-4 h-4" />
                Reset Progress
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column: Radar Chart */}
            <div className="flex justify-center items-start bg-orange-500/5 dark:bg-white/5 rounded-[2rem] p-6 border border-orange-500/10 dark:border-white/5 shadow-inner shrink-0 self-start">
              <LSVRadarChart lsv={lsv} />
            </div>
            
            {/* Right Column: Breakdown & Lists */}
            <div className="flex-1 space-y-8">
              {/* Dimension Table */}
              <div>
                <h3 className="text-xl font-bold mb-4 text-orange-500 flex items-center gap-2">
                  <Icons.Activity className="w-5 h-5" />
                  Dimension Breakdown
                </h3>
                <div className="overflow-x-auto rounded-2xl border border-orange-200/20 dark:border-white/10 bg-orange-500/5 dark:bg-white/5">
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
                    <tbody className="divide-y divide-orange-200/10 dark:divide-white/5">
                      {dims.map(([name, m]) => (
                        <tr key={name} className="hover:bg-orange-500/5 dark:hover:bg-white/5 transition-colors">
                          <td className="px-4 py-3 font-medium">{name.replace(/([A-Z])/g, ' $1').trim()}</td>
                          <td className="px-4 py-3 text-center font-bold text-indigo-500 dark:text-indigo-400">{Math.round(m.value)}</td>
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
              <div className="bg-orange-500/5 dark:bg-white/5 border border-orange-200/20 dark:border-white/10 rounded-[1.5rem] p-6 space-y-4">
                <h4 className="text-lg font-bold flex items-center gap-2">
                  <Icons.Sparkles className="text-orange-500 w-5 h-5" />
                  Learner Insights
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Strength Areas</span>
                    <p className="mt-1 text-sm font-medium">{strengths.join(', ')}</p>
                  </div>
                  <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">Improvement Areas</span>
                    <p className="mt-1 text-sm font-medium">{improvements.join(', ')}</p>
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
                  <div className="bg-orange-500/5 dark:bg-white/5 rounded-[1.5rem] p-5 border border-orange-200/20 dark:border-white/10">
                    <h5 className="font-bold text-sm mb-3">Retention Band Distribution</h5>
                    <div className="space-y-2">
                      {[
                        { band: 'Excellent', count: retentionBandCounts.Excellent, color: 'emerald' },
                        { band: 'Strong', count: retentionBandCounts.Strong, color: 'blue' },
                        { band: 'Stable', count: retentionBandCounts.Stable, color: 'orange' },
                        { band: 'At Risk', count: retentionBandCounts['At Risk'], color: 'amber' },
                        { band: 'Critical', count: retentionBandCounts.Critical, color: 'rose' },
                      ].map((item) => (
                        <div key={item.band} className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full bg-${item.color}-500`} />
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
                      const priorityColor = rec.priority === 'HIGH' ? 'rose' : rec.priority === 'MEDIUM' ? 'amber' : 'orange';
                      return (
                        <div key={rec.topicId} className={`bg-${priorityColor}-500/10 border border-${priorityColor}-500/20 rounded-xl p-4`}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold bg-${priorityColor}-500/30 text-${priorityColor}-300`}>
                                  {rec.priority}
                                </span>
                                <span className="font-bold text-sm">{rec.topicId}</span>
                              </div>
                              <div className="text-[11px] opacity-70 mb-2">{rec.reason}</div>
                              <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                                <div style={{ width: `${rec.retentionScore}%` }} className={`h-1.5 bg-${priorityColor}-500`} />
                              </div>
                              <div className="text-[9px] opacity-60 mt-1">Retention: {Math.round(rec.retentionScore)}%</div>
                            </div>
                            <button className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-lg transition-all shadow-md active:scale-95">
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
                  {Object.values(knowledgeStates).length === 0 && <div className="text-sm opacity-50">No topic mastery data yet.</div>}
                  {Object.values(knowledgeStates).map((entry: any) => (
                    <KnowledgeStateCard key={entry.topicId} entry={entry} />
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
