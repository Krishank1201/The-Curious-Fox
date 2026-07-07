"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  ReactFlowProvider,
  useReactFlow,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  MarkerType,
} from "@xyflow/react";
import dagre from "dagre";
import "@xyflow/react/dist/style.css";
import { XCircle } from "lucide-react";
import MindMapNode, { type MindMapNodeData } from "./MindMapNode";

export type MindMapNodePayload = {
  id: string;
  type: string;
  label: string;
  content: string;
  preview: string;
  page: number;
  level: number;
  bbox?: number[];
  page_height?: number;
  heading_level?: number;
};

export type MindMapResponse = {
  doc_id: string;
  root_id: string;
  nodes: MindMapNodePayload[];
  edges: Array<{ source: string; target: string }>;
};

type Props = {
  data: MindMapResponse;
  onClose: () => void;
  onNodeClick: (pageNum: number, searchText: string) => void;
  isDarkMode: boolean;
};

const nodeTypes = { mindmap: MindMapNode };
const NODE_W = 280;
const NODE_H = 130;

function buildChildrenMap(edges: Array<{ source: string; target: string }>) {
  const map = new Map<string, string[]>();
  for (const e of edges) {
    const list = map.get(e.source) || [];
    list.push(e.target);
    map.set(e.source, list);
  }
  return map;
}

function computeVisibleIds(
  rootId: string,
  expanded: Set<string>,
  childrenMap: Map<string, string[]>,
) {
  const visible = new Set<string>([rootId]);
  const queue = [rootId];
  while (queue.length) {
    const id = queue.shift()!;
    if (!expanded.has(id)) continue;
    for (const child of childrenMap.get(id) || []) {
      visible.add(child);
      queue.push(child);
    }
  }
  return visible;
}

function layoutMindMap(nodes: Node[], edges: Edge[]) {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "LR", nodesep: 56, ranksep: 110, marginx: 48, marginy: 48 });

  nodes.forEach((n) => g.setNode(n.id, { width: NODE_W, height: NODE_H }));
  edges.forEach((e) => g.setEdge(e.source, e.target));
  dagre.layout(g);

  return nodes.map((n) => {
    const pos = g.node(n.id);
    return {
      ...n,
      position: { x: pos.x - NODE_W / 2, y: pos.y - NODE_H / 2 },
    };
  });
}

function MindMapCanvas({
  data,
  onClose,
  onNodeClick,
  isDarkMode
}: Props) {
  const { fitView } = useReactFlow();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const prevVisibleRef = useRef<Set<string>>(new Set());
  const nodeByIdRef = useRef<Map<string, MindMapNodePayload>>(new Map());
  const childrenMapRef = useRef<Map<string, string[]>>(new Map());
  const initialFitDone = useRef(false);

  const toggleExpand = useCallback((nodeId: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  }, []);

  const applyVisibility = useCallback(
    (mindmapData: MindMapResponse, expandedIds: Set<string>, isInitial = false) => {
      const childrenMap = childrenMapRef.current;
      const visible = computeVisibleIds(mindmapData.root_id, expandedIds, childrenMap);
      const prevVisible = prevVisibleRef.current;
      const newlyVisible = [...visible].filter((id) => !prevVisible.has(id));

      const payloadById = nodeByIdRef.current;
      const flowNodes: Node[] = [];
      for (const id of visible) {
        const n = payloadById.get(id);
        if (!n) continue;
        const childIds = childrenMap.get(id) || [];
        const hasChildren = childIds.length > 0;
        const isExpanded = expandedIds.has(id);
        flowNodes.push({
          id: n.id,
          type: "mindmap",
          data: {
            label: n.label,
            preview: n.preview,
            type: n.type,
            page: n.page,
            level: n.level,
            heading_level: n.heading_level,
            hasChildren,
            isExpanded,
            childCount: childIds.length,
            isNew: !isInitial && newlyVisible.includes(n.id),
            onToggleExpand: hasChildren ? () => toggleExpand(n.id) : undefined,
            onViewPdf: () => onNodeClick(n.page, n.content),
          } satisfies MindMapNodeData,
          position: { x: 0, y: 0 },
        });
      }

      const flowEdges: Edge[] = mindmapData.edges
        .filter((e) => visible.has(e.source) && visible.has(e.target))
        .map((e, i) => ({
          id: `e-${e.source}-${e.target}-${i}`,
          source: e.source,
          target: e.target,
          type: "smoothstep",
          animated: newlyVisible.includes(e.target),
          style: { stroke: "#f59e0b", strokeWidth: 2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: "#f59e0b", width: 16, height: 16 },
        }));

      const laidOut = layoutMindMap(flowNodes, flowEdges);
      setNodes(laidOut);
      setEdges(flowEdges);
      prevVisibleRef.current = visible;

      requestAnimationFrame(() => {
        if (!initialFitDone.current || isInitial) {
          fitView({ padding: 0.35, duration: 400 });
          initialFitDone.current = true;
        } else if (newlyVisible.length) {
          fitView({ nodes: newlyVisible.map((id) => ({ id })), padding: 0.4, duration: 350 });
        }
      });
    },
    [fitView, onNodeClick, toggleExpand, setNodes, setEdges],
  );

  const rawRef = useRef<MindMapResponse | null>(null);
  rawRef.current = data;

  useEffect(() => {
    if (!data || !data.nodes) return;
    
    // Reset state on new data
    setExpanded(new Set());
    prevVisibleRef.current = new Set();
    initialFitDone.current = false;
    
    nodeByIdRef.current = new Map(data.nodes.map((n) => [n.id, n]));
    childrenMapRef.current = buildChildrenMap(data.edges);
    applyVisibility(data, new Set(), true);
  }, [data, applyVisibility]);

  useEffect(() => {
    const mindmapData = rawRef.current;
    if (!mindmapData) return;
    applyVisibility(mindmapData, expanded, false);
  }, [expanded, applyVisibility]);

  const stats = useMemo(() => {
    if (!data || !data.nodes) return { total: 0, visible: 0 };
    const visible = computeVisibleIds(data.root_id, expanded, childrenMapRef.current);
    return { total: data.nodes.length, visible: visible.size };
  }, [data, expanded]);

  return (
    <div className={`relative w-full h-full overflow-hidden ${isDarkMode ? 'bg-[#0a0e14]' : 'bg-slate-50'}`}>
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(148,163,184,0.15) 1px, transparent 0)",
          backgroundSize: "24px 24px",
        }}
      />

      {nodes.length > 0 && (
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          panOnScroll
          selectionOnDrag
          panOnDrag={[1, 2]}
          zoomOnScroll
          minZoom={0.12}
          maxZoom={1.8}
          proOptions={{ hideAttribution: true }}
          className="bg-transparent"
        >
          <Background color={isDarkMode ? "#475569" : "#cbd5e1"} gap={24} size={1} />
          <Controls
            showInteractive={false}
            className={`!border-slate-200 dark:!border-slate-700 !shadow-lg !rounded-xl overflow-hidden ${
              isDarkMode 
                ? '[&>button]:!bg-[#1e293b] [&>button]:!border-slate-700 [&>button>svg]:!fill-slate-300 hover:[&>button]:!bg-slate-700' 
                : '[&>button]:!bg-white [&>button]:!border-slate-200 [&>button>svg]:!fill-slate-700 hover:[&>button]:!bg-slate-50'
            }`}
          />
          <MiniMap
            nodeColor={(n) => {
              const t = (n.data as MindMapNodeData)?.type;
              if (t === "table") return "#8b5cf6";
              if (t === "figure") return "#10b981";
              if (t === "document") return "#f59e0b";
              return "#94a3b8";
            }}
            maskColor={isDarkMode ? "rgba(15, 23, 42, 0.7)" : "rgba(248, 250, 252, 0.7)"}
            className={`!border-slate-200 dark:!border-slate-700 !shadow-lg !rounded-xl ${
              isDarkMode ? '!bg-[#1e293b]/90' : '!bg-white/90'
            }`}
          />
        </ReactFlow>
      )}

      <div className="absolute top-4 left-4 z-20 bg-white/95 dark:bg-[#1e293b]/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 shadow-xl">
        <div className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Mind Map</div>
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[200px]">
          {data?.doc_id || "Document"}
        </div>
        <div className="text-[10px] text-slate-500 mt-0.5">
          {stats.visible} shown · {stats.total} total
        </div>
        <div className="text-[9px] text-slate-500 mt-1">Click ▶ on a node to expand</div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 z-20 bg-amber-500 hover:bg-amber-600 dark:bg-amber-600 dark:hover:bg-amber-700 text-white shadow-lg border border-amber-600 dark:border-amber-700 px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-2 transition-colors shadow-amber-500/20"
      >
        <XCircle className="w-4 h-4" /> Close Mindmap
      </button>
    </div>
  );
}

export default function MindMapView(props: Props) {
  return (
    <ReactFlowProvider>
      <MindMapCanvas {...props} />
    </ReactFlowProvider>
  );
}
