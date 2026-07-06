import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface PdfViewerProps {
  file: File | null;
  pageNumber: number;
  onClose: () => void;
  isDarkMode: boolean;
}

const PdfViewer: React.FC<PdfViewerProps> = ({ file, pageNumber, onClose, isDarkMode }) => {
  const [url, setUrl] = useState<string>('');

  useEffect(() => {
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setUrl(objectUrl);
      // We deliberately don't revoke immediately to avoid React 18 Strict Mode double-invoke issues
      // where the blob is revoked before the iframe has a chance to load it.
      return () => {
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      };
    }
  }, [file]);

  if (!file) {
    return (
      <div className={`w-full h-full flex flex-col items-center justify-center ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'}`}>
        <p>PDF file not found in local memory.</p>
        <button onClick={onClose} className="mt-4 px-4 py-2 bg-orange-500 text-white rounded-lg">Close</button>
      </div>
    );
  }

  return (
    <div className={`w-full h-full flex flex-col ${isDarkMode ? 'bg-gray-900' : 'bg-white'} border-l ${isDarkMode ? 'border-white/10' : 'border-gray-200'}`}>
      <div className={`p-4 border-b flex justify-between items-center ${isDarkMode ? 'border-white/10 bg-gray-900/80' : 'border-gray-200 bg-white/80'}`}>
        <div>
          <h2 className="font-bold text-lg truncate pr-4">{file.name}</h2>
          <p className="text-xs text-orange-500 font-medium">Page {pageNumber}</p>
        </div>
        <button onClick={onClose} className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors">
          <X size={20} />
        </button>
      </div>
      <div className="flex-1 w-full relative bg-gray-100 dark:bg-black">
        {url && (
          <iframe 
            key={`${url}-${pageNumber}`}
            src={`${url}#page=${pageNumber}&view=FitH`} 
            className="w-full h-full border-none"
            title="PDF Viewer"
          />
        )}
      </div>
    </div>
  );
};

export default PdfViewer;
