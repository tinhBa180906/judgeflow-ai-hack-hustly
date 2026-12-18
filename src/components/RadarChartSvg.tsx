import type { CriterionScoreItem } from '../types/judgeflow.ts';

interface RadarChartSvgProps {
  items: CriterionScoreItem[];
}

/**
 * Custom crisp SVG Radar Chart (1-5 scale) with generous horizontal/vertical padding
 * inside viewBox="0 0 460 320" so Vietnamese labels never clip on screen or in 2x PNG export.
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
            fill={level % 2 === 0 ? '#F8FAFC' : 'none'}
            stroke="#CBD5E1"
            strokeWidth={level === 5 ? 1.4 : 0.9}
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
            stroke="#CBD5E1"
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
            fill="#64748B"
            fontWeight="600"
          >
            {level}
          </text>
        );
      })}

      {/* Filled score polygon */}
      <polygon
        points={polygonPoints}
        fill="rgba(232, 93, 63, 0.22)"
        stroke="#E85D3F"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />

      {/* Vertex dots */}
      {dataPoints.map((pt, idx) => (
        <circle
          key={`dot-${items[idx].criterionId}`}
          cx={pt.x}
          cy={pt.y}
          r={4.2}
          fill="#0F2942"
          stroke="#FFFFFF"
          strokeWidth={1.8}
        />
      ))}

      {/* Axis labels with safe >= 26px vertical and >= 46px horizontal padding */}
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
              fontWeight="700"
              fill="#0F2942"
            >
              {displayName}
            </text>
            <text
              x={lx}
              y={ly + 11}
              textAnchor={textAnchor}
              fontSize="10"
              fontWeight="600"
              fill="#E85D3F"
            >
              {item.score}/5 ({item.weight}%)
            </text>
          </g>
        );
      })}
    </svg>
  );
}
