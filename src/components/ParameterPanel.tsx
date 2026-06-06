
import React from 'react';
import * as Icons from 'lucide-react';

interface ParameterPanelProps {
  params: { dataset: string; k: number; maxiter: number };
  setParams: (p: any) => void;
  onRun: () => void;
  isLoading: boolean;
  isDarkMode: boolean;
}

const ParameterPanel: React.FC<ParameterPanelProps> = ({ params, setParams, onRun, isLoading, isDarkMode }) => {
  return (
    <div className={`grid md:grid-cols-4 gap-4 p-6 rounded-3xl border ${
      isDarkMode 
        ? 'bg-orange-500/5 border-orange-500/10' 
        : 'bg-white border-orange-200 shadow-md'
    }`}>
      <div className="space-y-2">
        <label className="text-[10px] font-black uppercase opacity-50 px-1">Dataset Type</label>
        <select 
          value={params.dataset}
          onChange={(e) => setParams({ ...params, dataset: e.target.value })}
          className={`w-full rounded-xl px-4 py-2 outline-none focus:border-orange-500 text-sm font-bold border transition-colors ${
            isDarkMode 
              ? 'bg-neutral-900 border-white/10 text-white' 
              : 'bg-white border-orange-200 text-slate-900'
          }`}
        >
          <option value="blobs" className={isDarkMode ? 'bg-neutral-900 text-white' : 'bg-white text-slate-900'}>Clustered Blobs</option>
          <option value="random" className={isDarkMode ? 'bg-neutral-900 text-white' : 'bg-white text-slate-900'}>Pure Random</option>
          <option value="custom" className={isDarkMode ? 'bg-neutral-900 text-white' : 'bg-white text-slate-900'}>Custom Dataset (CSV/JSON)</option>
        </select>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-black uppercase opacity-50 px-1">Number of Clusters (K): {params.k}</label>
        <input 
          type="range" min="1" max="7" step="1"
          value={params.k}
          onChange={(e) => setParams({ ...params, k: parseInt(e.target.value) })}
          className={`w-full h-2 rounded-lg appearance-none cursor-pointer accent-orange-500 ${
            isDarkMode ? 'bg-white/10' : 'bg-slate-200'
          }`}
        />
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-black uppercase opacity-50 px-1">Max Iterations: {params.maxiter}</label>
        <input 
          type="range" min="10" max="300" step="10"
          value={params.maxiter}
          onChange={(e) => setParams({ ...params, maxiter: parseInt(e.target.value) })}
          className={`w-full h-2 rounded-lg appearance-none cursor-pointer accent-orange-500 ${
            isDarkMode ? 'bg-white/10' : 'bg-slate-200'
          }`}
        />
      </div>

      <div className="flex items-end">
        <button 
          onClick={onRun}
          disabled={isLoading}
          className="w-full py-2 bg-orange-500 text-white rounded-xl font-black shadow-lg hover:bg-orange-600 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isLoading ? <Icons.Loader className="animate-spin" size={18} /> : <Icons.Zap size={18} />}
          Run K-Means
        </button>
      </div>
    </div>
  );
};

export default ParameterPanel;
