import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { BookOpen, FileText, ChevronRight, ChevronDown, ListTree } from 'lucide-react';

export type MindMapNodeData = {
  label: string;
  preview: string;
  type: string;
  page: number;
  level: number;
  heading_level?: number;
  hasChildren: boolean;
  isExpanded: boolean;
  childCount: number;
  isNew: boolean;
  onToggleExpand?: () => void;
  onChat?: () => void;
  onViewPdf?: () => void;
};

const MindMapNode = ({ data }: { data: MindMapNodeData }) => {
  const isRoot = data.level === 0;
  const isHeading = data.level === 1;

  // Determine styling based on level
  const bgClass = isRoot 
    ? 'bg-gradient-to-br from-amber-500 to-orange-600 border-orange-700 shadow-orange-500/20 text-white' 
    : isHeading 
      ? 'bg-slate-800 border-slate-600 text-slate-100 shadow-lg' 
      : 'bg-slate-900 border-slate-700 text-slate-300 shadow-md';

  const titleClass = isRoot 
    ? 'text-lg font-bold' 
    : isHeading 
      ? 'text-sm font-semibold' 
      : 'text-xs font-medium';

  const Icon = isRoot ? BookOpen : isHeading ? ListTree : FileText;

  return (
    <div className={`relative flex flex-col w-[280px] rounded-xl border ${bgClass} transition-all duration-300 ${data.isNew ? 'animate-in fade-in zoom-in duration-500' : ''}`}>
      {/* Target handle (left side) */}
      {!isRoot && (
        <Handle type="target" position={Position.Left} className="w-2 h-2 !bg-amber-500 !border-0" />
      )}

      {/* Main Node Content */}
      <div className="flex flex-col p-4">
        <div className="flex items-start gap-3">
          <div className={`mt-0.5 p-1.5 rounded-md shrink-0 ${isRoot ? 'bg-white/20' : 'bg-slate-800 border border-slate-700'}`}>
            <Icon className={`w-4 h-4 ${isRoot ? 'text-white' : 'text-amber-500'}`} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className={`truncate ${titleClass}`} title={data.label}>
              {data.label}
            </h3>
            {data.preview && !isRoot && (
              <p className="text-[10px] opacity-70 mt-1 line-clamp-2 leading-tight">
                "{data.preview}"
              </p>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className={`mt-3 pt-3 flex items-center justify-between border-t ${isRoot ? 'border-white/20' : 'border-slate-700/50'}`}>
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                data.onViewPdf?.();
              }}
              className={`nodrag text-[10px] font-medium px-2 py-1 rounded transition-colors ${
                isRoot 
                  ? 'bg-white/10 hover:bg-white/20 text-white' 
                  : 'bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700'
              }`}
            >
              Page {data.page}
            </button>
          </div>

          {data.hasChildren && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                data.onToggleExpand?.();
              }}
              className={`nodrag flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded transition-colors ${
                isRoot 
                  ? 'hover:bg-white/10 text-white/90' 
                  : 'hover:bg-slate-800 text-slate-400'
              }`}
            >
              {data.childCount} subtopics
              {data.isExpanded ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Source handle (right side) */}
      {data.hasChildren && (
        <Handle type="source" position={Position.Right} className="w-2 h-2 !bg-amber-500 !border-0" />
      )}
    </div>
  );
};

export default MindMapNode;
