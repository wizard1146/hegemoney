"use client";

const COLORS = [
  "#34d399", // emerald
  "#60a5fa", // blue
  "#f472b6", // pink
  "#fbbf24", // amber
  "#a78bfa", // violet
  "#fb923c", // orange
  "#22d3ee", // cyan
  "#f87171", // red
];

export interface Series {
  name: string;
  points: { x: number; y: number }[];
}

export function LineChart({
  series,
  width = 900,
  height = 360,
  yLabel,
}: {
  series: Series[];
  width?: number;
  height?: number;
  yLabel?: string;
}) {
  const padding = { top: 16, right: 16, bottom: 32, left: 56 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const allX = series.flatMap((s) => s.points.map((p) => p.x));
  const allY = series.flatMap((s) => s.points.map((p) => p.y));
  const minX = Math.min(...allX, 0);
  const maxX = Math.max(...allX, 1);
  const minY = Math.min(...allY, 0);
  const maxY = Math.max(...allY, 1);

  const scaleX = (x: number) => padding.left + ((x - minX) / (maxX - minX || 1)) * innerW;
  const scaleY = (y: number) => padding.top + innerH - ((y - minY) / (maxY - minY || 1)) * innerH;

  const yTicks = 5;
  const yTickValues = Array.from({ length: yTicks + 1 }, (_, i) => minY + ((maxY - minY) * i) / yTicks);

  return (
    <div className="overflow-x-auto">
      <svg width={width} height={height} className="text-neutral-500">
        {/* gridlines + y axis labels */}
        {yTickValues.map((v, i) => (
          <g key={i}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={scaleY(v)}
              y2={scaleY(v)}
              stroke="currentColor"
              strokeOpacity={0.15}
            />
            <text x={padding.left - 8} y={scaleY(v)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="currentColor">
              {Math.round(v)}
            </text>
          </g>
        ))}
        {yLabel && (
          <text
            x={14}
            y={padding.top + innerH / 2}
            fontSize={11}
            fill="currentColor"
            textAnchor="middle"
            transform={`rotate(-90, 14, ${padding.top + innerH / 2})`}
          >
            {yLabel}
          </text>
        )}
        {/* x axis */}
        <line
          x1={padding.left}
          x2={width - padding.right}
          y1={padding.top + innerH}
          y2={padding.top + innerH}
          stroke="currentColor"
          strokeOpacity={0.3}
        />
        <text x={padding.left} y={height - 8} fontSize={11} fill="currentColor">
          tick {Math.round(minX)}
        </text>
        <text x={width - padding.right} y={height - 8} fontSize={11} fill="currentColor" textAnchor="end">
          tick {Math.round(maxX)}
        </text>

        {series.map((s, i) => {
          const d = s.points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${scaleX(p.x)} ${scaleY(p.y)}`).join(" ");
          const color = COLORS[i % COLORS.length];
          return <path key={s.name} d={d} fill="none" stroke={color} strokeWidth={2} />;
        })}
      </svg>

      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs">
        {series.map((s, i) => (
          <div key={s.name} className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
            <span className="text-neutral-400">{s.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
