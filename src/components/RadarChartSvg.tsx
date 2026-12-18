import type { CriterionScoreItem } from '../types/judgeflow.ts';

interface RadarChartSvgProps {
  items: CriterionScoreItem[];
}

/**
 * Custom crisp SVG Radar Chart (1-5 scale) in Obsidian dark craft.
 * Preserves AG-05 viewBox="0 0 460 320" and exact label geometry so Vietnamese labels
 * never clip on screen or in 2x html-to-image PNG export.
 */
export function RadarChartSvg({ items }: RadarChartSvgProps) {
  if (items.length < 3) {
    return null;
  }

  const width = 460;
  const height = 320;
  const cx = 230;
  const cy = 160;
  const maxRadius = 90;
  const labelRadiusX = 106;
  const labelRadiusY = 112;
  const count = items.length;
  const levels = [1, 2, 3, 4, 5];

  const getPoint = (index: number, value: number, radius = maxRadius) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = (value / 5) * radius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const dataPoints = items.map((item, idx) => getPoint(idx, item.score));
  const polygonPoints = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="mx-auto block h-auto w-full max-w-[390px]"
      role="img"
      aria-label="Biểu đồ Radar 6 tiêu chí năng lực"
    >
      <defs>
        <linearGradient id="jf-radar-fill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>

      {/* Concentric polygon grid rings (1..5) */}
      {levels.map((level) => {
        const ringPoints = items
          .map((_, idx) => {
            const pt = getPoint(idx, level);
            return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
          })
          .join(' ');
        return (
          <polygon
            key={level}
            points={ringPoints}
            fill={level % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'none'}
            stroke="rgba(255,255,255,0.10)"
            strokeWidth={level === 5 ? 1.3 : 0.9}
            strokeDasharray={level === 5 ? undefined : '3 3'}
          />
        );
      })}

      {/* Axis spokes */}
      {items.map((item, idx) => {
        const end = getPoint(idx, 5);
        return (
          <line
            key={item.criterionId}
            x1={cx}
            y1={cy}
            x2={end.x}
            y2={end.y}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={1}
          />
        );
      })}

      {/* Ring level numbers along top axis */}
      {levels.map((level) => {
        const pt = getPoint(0, level);
        return (
          <text
            key={`lvl-${level}`}
            x={pt.x + 6}
            y={pt.y + 3}
            fontSize="9"
            fill="#71717A"
            fontWeight="600"
            fontFamily="JetBrains Mono, ui-monospace, monospace"
          >
            {level}
          </text>
        );
      })}

      {/* Luminous Violet-Emerald Gradient Polygon */}
      <polygon
        points={polygonPoints}
        fill="url(#jf-radar-fill)"
        fillOpacity={0.28}
        stroke="#A78BFA"
        strokeWidth={2.2}
        strokeLinejoin="round"
      />

      {/* Glowing Emerald Vertex Dots */}
      {dataPoints.map((pt, idx) => (
        <circle
          key={`dot-${items[idx].criterionId}`}
          cx={pt.x}
          cy={pt.y}
          r={4.2}
          fill="#34D399"
          stroke="#0D0F14"
          strokeWidth={2}
        />
      ))}

      {/* Axis Labels (AG-05 safe padding geometry preserved) */}
      {items.map((item, idx) => {
        const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const lx = cx + labelRadiusX * cos;
        const ly = cy + labelRadiusY * sin;

        let textAnchor: 'middle' | 'start' | 'end' = 'middle';
        if (cos > 0.25) textAnchor = 'start';
        else if (cos < -0.25) textAnchor = 'end';

        const displayName =
          item.criterionName.length > 18
            ? `${item.criterionName.slice(0, 17)}…`
            : item.criterionName;

        return (
          <g key={`label-${item.criterionId}`}>
            <text
              x={lx}
              y={ly - 4}
              textAnchor={textAnchor}
              fontSize="11"
              fontWeight="600"
              fill="#F4F4F5"
            >
              {displayName}
            </text>
            <text
              x={lx}
              y={ly + 11}
              textAnchor={textAnchor}
              fontSize="10"
              fontWeight="600"
              fill="#34D399"
              fontFamily="JetBrains Mono, ui-monospace, monospace"
            >
              {item.score}/5 ({item.weight}%)
            </text>
          </g>
        );
      })}
    </svg>
  );
}
