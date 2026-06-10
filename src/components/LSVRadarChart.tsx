import React from 'react';
import { LearnerStateVector } from '../types';

interface Props {
  lsv: LearnerStateVector;
  size?: number;
  isDarkMode?: boolean;
}

const dimsOrder = [
  'ConceptualUnderstanding',
  'PracticalApplication',
  'VisualAffinity',
  'SelfLearningAbility',
  'LearningPace',
  'Engagement',
  'MetacognitiveAccuracy',
  'Proactivity',
] as const;

const LSVRadarChart: React.FC<Props> = ({ lsv, size = 360, isDarkMode = true }) => {
  const center = size / 2;
  const radius = Math.min(140, size / 2 - 30);

  const metrics = dimsOrder.map((d) => ({
    name: d,
    metric: lsv.dimensions[d as keyof typeof lsv.dimensions],
  }));

  // compute points on polygon
  const angleStep = (2 * Math.PI) / metrics.length;
  const points = metrics.map((m, i) => {
    const value = m.metric?.value ?? 50; // 0-100
    const r = (value / 100) * radius;
    const angle = -Math.PI / 2 + i * angleStep; // start at top
    const x = center + r * Math.cos(angle);
    const y = center + r * Math.sin(angle);
    return { x, y, label: m.name, value, confidence: m.metric?.confidence ?? 0 };
  });

  const polygonPath = points.map((p) => `${p.x},${p.y}`).join(' ');

  // average confidence for stroke opacity
  const avgConf = metrics.reduce((s, m) => s + (m.metric?.confidence ?? 0), 0) / metrics.length;

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Grid */}
        {[0.2, 0.4, 0.6, 0.8, 1].map((s, i) => (
          <circle key={i} cx={center} cy={center} r={radius * s} fill="none" stroke="#e6a24b" opacity={0.12} />
        ))}

        {/* Axes */}
        {points.map((p, i) => (
          <line key={`axis-${i}`} x1={center} y1={center} x2={p.x} y2={p.y} stroke="#e6a24b" opacity={0.12} />
        ))}

        {/* Labels */}
        {points.map((p, i) => (
          <text key={`label-${i}`} x={p.x} y={p.y} fill={isDarkMode ? '#ccc' : '#333'} fontSize={10} textAnchor="middle" dy={p.y < center ? -8 : 12}>
            {p.label.replace(/([A-Z])/g, ' $1').trim()}
          </text>
        ))}

        {/* Data polygon */}
        <polygon
          points={polygonPath}
          fill="rgba(59,130,246,0.18)"
          stroke="#3b82f6"
          strokeWidth="2"
          strokeLinejoin="round"
          opacity={0.6 + avgConf * 0.4}
        />

        {/* Data points */}
        {points.map((p, i) => (
          <circle key={`dot-${i}`} cx={p.x} cy={p.y} r={4} fill="#3b82f6" />
        ))}
      </svg>
    </div>
  );
};

export default LSVRadarChart;
