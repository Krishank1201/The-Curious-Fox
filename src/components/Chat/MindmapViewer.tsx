import React, { useRef, useEffect, useState } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { X, ExternalLink } from 'lucide-react';

interface MindmapViewerProps {
  data: {
    nodes: any[];
    links: any[];
  };
  onClose: () => void;
  onNodeClick: (pageNum: number) => void;
  isDarkMode: boolean;
}

const MindmapViewer: React.FC<MindmapViewerProps> = ({ data, onClose, onNodeClick, isDarkMode }) => {
  const fgRef = useRef<any>();
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      setDimensions({
        width: containerRef.current.offsetWidth,
        height: containerRef.current.offsetHeight
      });
    }
  }, []);

  useEffect(() => {
    // Add some random spread to initial positions so they burst out
    const updatedNodes = data.nodes.map(n => ({
      ...n,
      x: (Math.random() - 0.5) * 100,
      y: (Math.random() - 0.5) * 100
    }));
    
    if (fgRef.current) {
      fgRef.current.d3Force('charge').strength(-400);
      fgRef.current.zoom(1.5, 1000);
    }
  }, [data]);

  return (
    <div className={`flex-1 flex flex-col ${isDarkMode ? 'bg-gray-900' : 'bg-white'} overflow-hidden relative`}>
      <div className={`p-4 border-b flex justify-between items-center z-10 shadow-sm ${isDarkMode ? 'border-white/10 bg-gray-900/80 backdrop-blur' : 'border-gray-200 bg-white/80 backdrop-blur'}`}>
        <div>
          <h2 className="font-bold text-lg">Document Mindmap</h2>
          <p className="text-xs opacity-60">Click on any node to jump to its source page in the PDF.</p>
        </div>
        <button onClick={onClose} className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors">
          <X size={20} />
        </button>
      </div>
      
      <div className="flex-1 w-full h-full relative" ref={containerRef}>
        <ForceGraph2D
          ref={fgRef}
          width={dimensions.width}
          height={dimensions.height}
          graphData={data}
          nodeLabel="id"
          nodeColor={(node: any) => {
            const colors = isDarkMode 
              ? ['#f97316', '#3b82f6', '#10b981', '#a855f7', '#ec4899'] 
              : ['#ea580c', '#2563eb', '#059669', '#9333ea', '#db2777'];
            return colors[(node.group || 0) % colors.length];
          }}
          nodeRelSize={8}
          linkColor={() => isDarkMode ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)'}
          linkWidth={2}
          linkDirectionalArrowLength={3.5}
          linkDirectionalArrowRelPos={1}
          onNodeClick={(node: any) => {
            const page = node.page_num || node.pageNum || node.pageNumber || 1;
            onNodeClick(page);
          }}
          nodeCanvasObject={(node: any, ctx, globalScale) => {
            const label = node.id;
            const fontSize = 12/globalScale;
            ctx.font = `${fontSize}px Inter, sans-serif`;
            const textWidth = ctx.measureText(label).width;
            const bckgDimensions = [textWidth, fontSize].map(n => n + fontSize * 0.5); // some padding
            
            ctx.fillStyle = isDarkMode ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.8)';
            ctx.fillRect(node.x - bckgDimensions[0] / 2, node.y - bckgDimensions[1] / 2, bckgDimensions[0], bckgDimensions[1]);
            
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const colors = isDarkMode 
              ? ['#f97316', '#3b82f6', '#10b981', '#a855f7', '#ec4899'] 
              : ['#ea580c', '#2563eb', '#059669', '#9333ea', '#db2777'];
            ctx.fillStyle = colors[(node.group || 0) % colors.length];
            ctx.fillText(label, node.x, node.y);
            
            node.__bckgDimensions = bckgDimensions; // to re-use in nodePointerAreaPaint
          }}
          nodePointerAreaPaint={(node: any, color, ctx) => {
            ctx.fillStyle = color;
            const bckgDimensions = node.__bckgDimensions;
            bckgDimensions && ctx.fillRect(node.x - bckgDimensions[0] / 2, node.y - bckgDimensions[1] / 2, bckgDimensions[0], bckgDimensions[1]);
          }}
        />
      </div>
    </div>
  );
};

export default MindmapViewer;
