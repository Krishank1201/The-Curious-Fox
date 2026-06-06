import React, { useState, useRef } from 'react';
import * as Icons from 'lucide-react';

interface DatasetUploadPanelProps {
  topicId: 'kmeans' | 'pca' | 'apriori';
  onDataLoaded: (data: any) => void;
  isDarkMode: boolean;
}

export const DatasetUploadPanel: React.FC<DatasetUploadPanelProps> = ({ topicId, onDataLoaded, isDarkMode }) => {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Data templates as download strings
  const templates = {
    kmeans: {
      name: 'kmeans_template.csv',
      mime: 'text/csv',
      content: `Feature_X,Feature_Y,Feature_Z\n1.2,2.5,0.8\n3.4,1.1,4.2\n2.1,3.8,1.5\n-1.5,2.0,0.5\n4.5,0.5,3.9\n0.5,4.0,2.1\n-2.2,-1.1,-0.5\n3.0,1.8,2.7\n1.9,2.2,0.9\n-0.8,3.5,1.2\n-1.2,2.8,0.7\n2.5,1.5,3.3`
    },
    pca: {
      name: 'pca_template.csv',
      mime: 'text/csv',
      content: `Dimension_1,Dimension_2,Dimension_3,Dimension_4\n5.1,3.5,1.4,0.2\n4.9,3.0,1.4,0.2\n4.7,3.2,1.3,0.2\n4.6,3.1,1.5,0.2\n5.0,3.6,1.4,0.2\n5.4,3.9,1.7,0.4\n4.6,3.4,1.4,0.3\n5.0,3.4,1.5,0.2\n4.4,2.9,1.4,0.2\n4.9,3.1,1.5,0.1\n5.4,3.7,1.5,0.2\n4.8,3.4,1.6,0.2`
    },
    apriori: {
      name: 'apriori_template.txt',
      mime: 'text/plain',
      content: `Bread,Milk,Eggs\nBread,Butter\nMilk,Butter,Diaper,Beer\nBread,Milk,Butter\nMilk,Diaper,Beer\nBread,Eggs\nMilk,Eggs,Butter\nBread,Milk,Diaper,Beer\nBread,Milk,Eggs,Butter`
    }
  };

  const currentTemplate = templates[topicId];

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    setError(null);
    setSuccessInfo(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) {
        setError("Dr. Fox: The file appears to be empty.");
        return;
      }

      try {
        if (topicId === 'kmeans' || topicId === 'pca') {
          // Parse as CSV or JSON
          let points: number[][] = [];
          let colNames: string[] = [];

          if (file.name.endsWith('.json')) {
            let parsed;
            try {
              parsed = JSON.parse(text);
            } catch (je) {
              setError("Dr. Fox: The JSON file is malformed and could not be parsed.");
              return;
            }
            if (Array.isArray(parsed)) {
              if (parsed.every(row => Array.isArray(row))) {
                points = parsed.map(row => row.map((val: any) => Number(val)));
              } else if (parsed.every(row => typeof row === 'object' && row !== null)) {
                // object array
                const keys = Object.keys(parsed[0]);
                colNames = keys;
                points = parsed.map(row => keys.map(k => Number(row[k])));
              }
            } else {
              setError("Dr. Fox: JSON dataset must be an array of coordinate rows or array of objects.");
              return;
            }
          } else {
            // Assume CSV
            const rows = text.split('\n').map(row => row.trim()).filter(Boolean);
            if (rows.length > 0) {
              const firstRow = rows[0].split(',');
              const hasHeader = firstRow.some(val => isNaN(Number(val.trim())));
              let startIdx = 0;
              if (hasHeader) {
                colNames = firstRow.map(name => name.trim());
                startIdx = 1;
              }

              // Check non-numeric ratio in data rows (excluding header)
              let totalCells = 0;
              let nonNumericCells = 0;
              const testRowsCount = Math.min(15, rows.length - startIdx);
              for (let i = startIdx; i < startIdx + testRowsCount; i++) {
                const cells = rows[i].split(',').map(c => c.trim()).filter(Boolean);
                cells.forEach(cell => {
                  totalCells++;
                  if (isNaN(Number(cell))) {
                    nonNumericCells++;
                  }
                });
              }

              const nonNumericRatio = totalCells > 0 ? nonNumericCells / totalCells : 0;
              if (nonNumericRatio > 0.25) {
                setError(`Dr. Fox: This file appears to contain transactional lists or descriptive text (contains ${Math.round(nonNumericRatio * 100)}% non-numeric cells) and is not suitable for ${topicId === 'kmeans' ? 'K-Means' : 'PCA'}. ${topicId === 'kmeans' ? 'K-Means' : 'PCA'} requires numeric coordinates.`);
                return;
              }

              for (let i = startIdx; i < rows.length; i++) {
                const vals = rows[i].split(',').map(val => Number(val.trim()));
                if (vals.every(val => !isNaN(val))) {
                  points.push(vals);
                }
              }
            }
          }

          // Validations
          if (points.length < 10) {
            setError(`Dr. Fox: Dataset too small or contains non-numeric rows. Found only ${points.length} valid numeric coordinate rows, but I need at least 10 rows for meaningful analysis.`);
            return;
          }

          const colCount = points[0]?.length || 0;
          const minCols = topicId === 'kmeans' ? 2 : 3;

          if (colCount < minCols) {
            if (topicId === 'pca') {
              setError(`Dr. Fox: PCA requires at least 3 numeric dimensions/columns to perform 3D projection, but this dataset contains only ${colCount} columns.`);
            } else {
              setError(`Dr. Fox: K-Means requires at least 2 numeric dimensions/columns, but this dataset contains only ${colCount} columns.`);
            }
            return;
          }

          setSuccessInfo(`Successfully parsed custom dataset: ${points.length} samples with ${colCount} numeric features.`);
          onDataLoaded(points);
        } else if (topicId === 'apriori') {
          // Parse transactions from CSV/TXT
          let transactions: string[][] = [];
          const rows = text.split('\n').map(row => row.trim()).filter(Boolean);

          // Check if the lines contain numeric coordinates rather than transaction text
          let totalCells = 0;
          let numericCells = 0;
          const testRowsCount = Math.min(15, rows.length);
          for (let i = 0; i < testRowsCount; i++) {
            const cells = rows[i].split(',').map(c => c.trim()).filter(Boolean);
            cells.forEach(cell => {
              totalCells++;
              if (!isNaN(Number(cell))) {
                numericCells++;
              }
            });
          }

          const numericRatio = totalCells > 0 ? numericCells / totalCells : 0;
          if (numericRatio > 0.8) {
            setError(`Dr. Fox: This file appears to contain numeric coordinates (${Math.round(numericRatio * 100)}% numbers), which is not suitable for Apriori. Apriori requires transaction lists containing text items (e.g. Milk, Bread).`);
            return;
          }

          rows.forEach(row => {
            const items = row.split(',').map(item => item.trim()).filter(Boolean);
            if (items.length > 0) {
              transactions.push(items);
            }
          });

          if (transactions.length < 5) {
            setError(`Dr. Fox: Not enough transactions. Found only ${transactions.length} lists, but I require at least 5 transactions.`);
            return;
          }

          // Count unique items
          const uniqueItems = new Set<string>();
          transactions.forEach(t => t.forEach(i => uniqueItems.add(i)));

          // Check if unique items are mostly numbers
          let numItemsCount = 0;
          uniqueItems.forEach(item => {
            if (!isNaN(Number(item))) {
              numItemsCount++;
            }
          });
          const numItemsRatio = uniqueItems.size > 0 ? numItemsCount / uniqueItems.size : 0;
          if (numItemsRatio > 0.6) {
            setError(`Dr. Fox: This dataset contains mostly numeric items. Apriori expects transaction logs containing named products (e.g. Bread, Milk) rather than coordinates or indices.`);
            return;
          }

          setSuccessInfo(`Successfully loaded transaction logs: ${transactions.length} records parsed, containing ${uniqueItems.size} unique items.`);
          onDataLoaded(transactions);
        }
      } catch (err) {
        setError(`Dr. Fox: Failed to parse document. Please ensure file structure matches templates.`);
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerInput = () => {
    fileInputRef.current?.click();
  };

  const downloadTemplate = () => {
    const blob = new Blob([currentTemplate.content], { type: currentTemplate.mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentTemplate.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`p-8 rounded-[2.5rem] border transition-all ${
      isDarkMode 
        ? 'bg-black/40 border-white/10 text-white' 
        : 'bg-orange-50/10 border-orange-500/20 text-slate-800'
    }`}>
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-6">
        <div>
          <h4 className="text-lg font-black tracking-tight flex items-center gap-2">
            <Icons.UploadCloud className="text-orange-500" /> Custom Dataset Studio
          </h4>
          <p className="text-xs opacity-50 font-medium mt-1">
            Upload your customized dataset to visualize it instantly without coding.
          </p>
        </div>
        <button
          onClick={downloadTemplate}
          className={`px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-wider flex items-center gap-2 border transition-all ${
            isDarkMode 
              ? 'bg-white/5 border-white/10 hover:bg-white/10 hover:text-white' 
              : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Icons.Download size={14} /> Download Template
        </button>
      </div>

      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={triggerInput}
        className={`relative border-2 border-dashed rounded-3xl p-10 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[180px] ${
          dragActive 
            ? 'border-orange-500 bg-orange-500/5' 
            : isDarkMode 
              ? 'border-white/10 hover:border-white/30 hover:bg-white/5' 
              : 'border-orange-500/20 hover:border-orange-500/40 hover:bg-orange-50/20'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept={topicId === 'apriori' ? '.csv,.txt' : '.csv,.json'}
          onChange={handleChange}
        />

        <div className="w-14 h-14 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 mb-4">
          <Icons.FileSpreadsheet size={28} />
        </div>

        <p className="text-sm font-black mb-1">
          Drag & drop your file here, or <span className="text-orange-500 underline">browse</span>
        </p>
        <p className="text-[10px] opacity-40 font-bold uppercase tracking-widest">
          {topicId === 'apriori' ? 'CSV or TXT format (comma-separated items)' : 'CSV or JSON format'}
        </p>
      </div>

      {error && (
        <div className="mt-6 p-5 rounded-2xl border border-red-500/20 bg-red-500/5 text-red-400 text-xs font-semibold flex items-start gap-3">
          <Icons.AlertTriangle className="shrink-0 text-red-500" size={16} />
          <div>
            <p className="font-bold uppercase text-[9px] tracking-wider mb-1">Analysis Warning</p>
            <p>{error}</p>
          </div>
        </div>
      )}

      {successInfo && (
        <div className="mt-6 p-5 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 text-emerald-400 text-xs font-semibold flex items-start gap-3">
          <Icons.CheckCircle2 className="shrink-0 text-emerald-500" size={16} />
          <div>
            <p className="font-bold uppercase text-[9px] tracking-wider mb-1">Dataset Loaded</p>
            <p>{successInfo}</p>
          </div>
        </div>
      )}

      <div className="mt-6 rounded-2xl bg-black/20 p-5 border border-white/5 space-y-3">
        <h5 className="text-[10px] font-black uppercase tracking-widest opacity-40">Expected Template Structure</h5>
        {topicId === 'kmeans' && (
          <pre className="text-[10px] font-mono opacity-60 leading-relaxed overflow-x-auto">
            Feature1,Feature2,Feature3<br />
            1.2,2.5,0.8<br />
            3.4,1.1,4.2<br />
            ... (minimum 10 rows, 2+ columns)
          </pre>
        )}
        {topicId === 'pca' && (
          <pre className="text-[10px] font-mono opacity-60 leading-relaxed overflow-x-auto">
            Feature1,Feature2,Feature3,Feature4<br />
            5.1,3.5,1.4,0.2<br />
            4.9,3.0,1.4,0.2<br />
            ... (minimum 10 rows, 3+ columns)
          </pre>
        )}
        {topicId === 'apriori' && (
          <pre className="text-[10px] font-mono opacity-60 leading-relaxed overflow-x-auto">
            Bread,Milk,Eggs<br />
            Bread,Butter<br />
            Milk,Butter,Diaper,Beer<br />
            ... (minimum 5 transaction rows)
          </pre>
        )}
      </div>
    </div>
  );
};
