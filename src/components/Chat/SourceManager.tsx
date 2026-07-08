import React, { useState } from 'react';
import { Upload, FileText, X } from 'lucide-react';
import { UploadedSource } from '../../services/chatApi';

interface SourceManagerProps {
  chatId: string;
  sources: UploadedSource[];
  onUpload: (file: File) => Promise<void>;
  onDelete: (filename: string) => Promise<void>;
  onViewMindmap: (filename: string) => void;
  isDarkMode: boolean;
}

const SourceManager: React.FC<SourceManagerProps> = ({ chatId, sources, onUpload, onDelete, onViewMindmap, isDarkMode }) => {
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      await onUpload(file);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className={`w-80 h-full border-l ${isDarkMode ? 'border-white/10' : 'border-orange-200'} flex flex-col`}>
      <div className="p-4 border-b border-inherit">
        <h3 className="font-bold text-sm uppercase tracking-wider">Sources</h3>
      </div>
      <div className="p-4">
        <label className={`flex items-center justify-center gap-2 w-full py-3 rounded-xl border-2 border-dashed cursor-pointer transition-all ${
          isDarkMode 
            ? 'border-white/20 hover:border-orange-500/50 hover:bg-white/5' 
            : 'border-orange-200 hover:border-orange-500 hover:bg-orange-50'
        }`}>
          <Upload size={18} />
          <span className="text-sm font-medium">Upload PDF/DOCX</span>
          <input type="file" accept=".pdf,.docx,.doc" onChange={handleFileChange} className="hidden" disabled={isUploading} />
        </label>
        {isUploading && <p className="text-xs text-center mt-2 opacity-60">Uploading & processing...</p>}
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {sources.map(src => (
          <div key={src.id} className={`flex flex-col gap-2 text-sm p-3 rounded-xl transition-colors ${isDarkMode ? 'bg-white/5 border border-white/10' : 'bg-orange-50 border border-orange-100'}`}>
            <div className="flex items-center gap-2">
              <FileText size={14} className="text-orange-500 flex-shrink-0" />
              <span className="truncate flex-1 font-bold" title={src.source_name}>{src.source_name}</span>
              <button 
                onClick={() => onDelete(src.source_name)}
                className="p-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all"
                title="Delete Source"
              >
                <X size={14} />
              </button>
            </div>
            
            <button 
              onClick={() => onViewMindmap(src.source_name)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-blue-500/10 text-blue-500 hover:bg-blue-500 hover:text-white transition-all font-bold text-xs"
              title="Generate Mindmap"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M18 9v2a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9"></path><circle cx="6" cy="6" r="3"></circle><circle cx="18" cy="6" r="3"></circle><path d="M12 15v6"></path></svg>
              Generate Mind Map
            </button>
          </div>
        ))}
        {sources.length === 0 && (
          <div className="text-center text-xs opacity-50 mt-8">
            No uploaded sources. Add PDFs or DOCXs to enhance answers.
          </div>
        )}
      </div>
    </div>
  );
};

export default SourceManager;