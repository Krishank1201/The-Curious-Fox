import React, { useEffect, useState } from 'react';
import * as Icons from 'lucide-react';
import learnerStateService from '../services/learnerStateService';
import knowledgeStateService from '../services/knowledgeStateService';
import reviewRecommendationService from '../services/reviewRecommendationService';
import forgettingCurveService from '../services/forgettingCurveService';
import KnowledgeStateCard from './KnowledgeStateCard';
import LSVRadarChart from './LSVRadarChart';
import { LearnerStateVector } from '../types';

interface Props {
  userId?: string;
}

const formatDate = (ms?: number) => (ms ? new Date(ms).toLocaleString() : '—');

const LearnerProfile: React.FC<Props> = ({ userId = 'me' }) => {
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

  if (!lsv) return <div>Loading profile...</div>;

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
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">Learner Profile</h2>
      <div className="flex gap-6">
        <div>
          <LSVRadarChart lsv={lsv} />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold">Dimension Breakdown</h3>
          <table className="w-full text-sm mt-2 table-auto">
            <thead>
              <tr>
                <th className="text-left">Dimension</th>
                <th>Value</th>
                <th>Confidence</th>
                <th>Evidence</th>
                <th>Last Updated</th>
              </tr>
            </thead>
            <tbody>
              {dims.map(([name, m]) => (
                <tr key={name} className="border-t">
                  <td className="py-2">{name.replace(/([A-Z])/g, ' $1').trim()}</td>
                  <td className="text-center">{Math.round(m.value)}</td>
                  <td className="text-center">{(m.confidence || 0).toFixed(2)}</td>
                  <td className="text-center">{m.evidenceCount || 0}</td>
                  <td className="text-center">{formatDate(m.lastUpdated)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4">
            <h4 className="font-semibold">Learner Insights</h4>
            <p className="mt-2">Strength areas: {strengths.join(', ')}</p>
            <p className="mt-1">Improvement areas: {improvements.join(', ')}</p>
          </div>

          <div className="mt-6">
            <h4 className="font-semibold mb-3">📊 Forgetting Analytics</h4>
            {revisionMetrics && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 text-center">
                  <div className="text-2xl font-black text-blue-400">{Math.round(revisionMetrics.averageRetention)}%</div>
                  <div className="text-[10px] opacity-60 mt-1">Avg Retention</div>
                </div>
                <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-3 text-center">
                  <div className="text-2xl font-black text-orange-400">{revisionMetrics.atRiskCount}</div>
                  <div className="text-[10px] opacity-60 mt-1">At Risk (&lt;50%)</div>
                </div>
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg p-3 text-center">
                  <div className="text-2xl font-black text-rose-400">{revisionMetrics.criticalCount}</div>
                  <div className="text-[10px] opacity-60 mt-1">Critical (&lt;40%)</div>
                </div>
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-center">
                  <div className="text-2xl font-black text-amber-400">{revisionMetrics.highPriorityCount}</div>
                  <div className="text-[10px] opacity-60 mt-1">High Priority</div>
                </div>
              </div>
            )}

            {retentionBandCounts && (
              <div className="bg-white/5 rounded-lg p-4 mb-6 border border-white/10">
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

          {revisionQueue.length > 0 && (
            <div className="mt-6">
              <h4 className="font-semibold mb-3">🎯 Topics At Risk (Review Recommended)</h4>
              <div className="space-y-2 mb-6">
                {revisionQueue.slice(0, 5).map((rec, idx) => {
                  const priorityColor = rec.priority === 'HIGH' ? 'rose' : rec.priority === 'MEDIUM' ? 'amber' : 'orange';
                  const topicEntry = knowledgeStates[rec.topicId];
                  return (
                    <div key={rec.topicId} className={`bg-${priorityColor}-500/10 border border-${priorityColor}-500/20 rounded-lg p-3`}>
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
                        <button className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-lg transition-all">
                          Review
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-6">
            <h4 className="font-semibold mb-3">📋 Topic Mastery</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.values(knowledgeStates).length === 0 && <div className="text-sm opacity-50">No topic mastery data yet.</div>}
              {Object.values(knowledgeStates).map((entry: any) => (
                <KnowledgeStateCard key={entry.topicId} entry={entry} />
              ))}
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <button
              className="px-3 py-1 bg-indigo-600 text-white rounded"
              onClick={() => {
                const s = learnerStateService.getState(userId);
                if (s) setLsv({ ...s });
              }}
            >
              Refresh
            </button>
            <button
              className="px-3 py-1 bg-gray-200 rounded"
              onClick={() => {
                learnerStateService.resetAll();
                const s = learnerStateService.initLearner(userId);
                setLsv(s);
              }}
            >
              Reset (dev)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LearnerProfile;
