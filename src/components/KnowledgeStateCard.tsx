import React from 'react';
import { KnowledgeStateEntry } from '../types';
import * as Icons from 'lucide-react';

interface Props {
  entry: KnowledgeStateEntry;
  topicName?: string;
}

const KnowledgeStateCard: React.FC<Props> = ({ entry, topicName }) => {
  const masteryPercent = Math.round(entry.masteryScore);
  const retentionPercent = Math.round(entry.retentionScore || 100);
  const conf = (entry.confidenceScore || 0) * 100;
  const forgettingRisk = (entry.forgettingRisk || 0) * 100;
  const band = entry.retentionBand || 'Excellent';
  const daysUntilReview = entry.nextRevisionDate ? Math.ceil((entry.nextRevisionDate - Date.now()) / (24 * 60 * 60 * 1000)) : 30;
  
  // Color bands for retention
  const getBandColor = (band: string) => {
    switch (band) {
      case 'Excellent': return 'bg-emerald-500';
      case 'Strong': return 'bg-blue-500';
      case 'Stable': return 'bg-orange-500';
      case 'At Risk': return 'bg-amber-500';
      case 'Critical': return 'bg-rose-500';
      default: return 'bg-orange-500';
    }
  };

  const status = entry.status || (entry.masteryScore >= 75 ? 'Mastered' : entry.masteryScore >= 50 ? 'Developing' : 'Starting');
  const valConf = entry.validationConfidence !== undefined ? Math.round((entry.validationConfidence || 0) * 100) : null;

  return (
    <div className="p-4 rounded-2xl border bg-white/5 border-white/10 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm font-black">{topicName || entry.topicId}</div>
          <div className="text-[10px] opacity-50">Bloom: {entry.bloomLevel}</div>
        </div>
        <div className="text-right">
          <div className="text-lg font-black text-orange-500">{masteryPercent}%</div>
          <div className="text-[10px] opacity-60">Mastery</div>
        </div>
      </div>

      {/* Mastery Bar */}
      <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
        <div style={{ width: `${masteryPercent}%` }} className="h-2 bg-orange-500" />
      </div>

      {/* Retention Section */}
      <div className="bg-white/5 rounded-xl p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Icons.Brain size={14} className="text-blue-400" />
            <span className="text-[10px] font-black uppercase opacity-60">Retention</span>
          </div>
          <span className="text-sm font-bold text-white">{retentionPercent}%</span>
        </div>
        
        <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
          <div style={{ width: `${retentionPercent}%` }} className={`h-2 ${getBandColor(band)}`} />
        </div>

        <div className="flex items-center justify-between text-[9px]">
          <span className={`px-2 py-1 rounded-full font-bold ${band === 'Excellent' ? 'bg-emerald-500/20 text-emerald-300' : band === 'Strong' ? 'bg-blue-500/20 text-blue-300' : band === 'Stable' ? 'bg-orange-500/20 text-orange-300' : band === 'At Risk' ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/20 text-rose-300'}`}>{band}</span>
          <span className="opacity-60">Decay: {forgettingRisk.toFixed(1)}%/day</span>
        </div>
      </div>

      {/* Status Row */}
      <div className="flex items-center justify-between text-[11px] opacity-70">
        <span>Status: <span className="font-bold">{status}</span></span>
        <span>Conf: {conf.toFixed(0)}%</span>
      </div>

      {/* Review Status */}
      {entry.reviewRequired && (
        <div className="bg-amber-500/20 border border-amber-500/30 rounded-lg p-2 flex items-center gap-2">
          <Icons.AlertCircle size={14} className="text-amber-400 flex-shrink-0" />
          <span className="text-[10px] font-bold text-amber-200">Review recommended in {daysUntilReview} day(s)</span>
        </div>
      )}
      
      {valConf !== null && (
        <div className="text-[10px] opacity-60 text-center">Validation: {valConf}%</div>
      )}
    </div>
  );
};

export default KnowledgeStateCard;
