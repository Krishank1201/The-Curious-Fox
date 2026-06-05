import React, { useState } from 'react';
import { Upload, FileText, X } from 'lucide-react';
import { UploadedSource } from '../../services/chatApi';

interface SourceManagerProps {
  chatId: string;
  sources: UploadedSource[];
  onUpload: (file: File) => Promise<void>;
  isDarkMode: boolean;
}

const SourceManager: React.FC<SourceManagerProps> = ({ chatId, sources, onUpload, isDarkMode }) => {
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
          <span className="text-sm font-medium">Upload PDF</span>
          <input type="file" accept=".pdf" onChange={handleFileChange} className="hidden" disabled={isUploading} />
        </label>
        {isUploading && <p className="text-xs text-center mt-2 opacity-60">Uploading & processing...</p>}
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {sources.map(src => (
          <div key={src.id} className="flex items-center gap-2 text-sm p-2 rounded-lg bg-white/5">
            <FileText size={14} className="text-orange-500" />
            <span className="truncate flex-1">{src.source_name}</span>
          </div>
        ))}
        {sources.length === 0 && (
          <div className="text-center text-xs opacity-50 mt-8">
            No uploaded sources. Add PDFs to enhance answers.
          </div>
        )}
      </div>
    </div>
  );
};

export default SourceManager;