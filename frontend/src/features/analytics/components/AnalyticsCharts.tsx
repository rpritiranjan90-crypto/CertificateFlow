import React, { useState } from 'react';
import { TimeSeriesPoint } from '@/types/analytics';

interface TimeSeriesChartProps {
  data: TimeSeriesPoint[];
  color?: string;
  gradientId?: string;
  height?: number;
  label?: string;
  unit?: string;
}

export const TimeSeriesAreaChart: React.FC<TimeSeriesChartProps> = ({
  data = [],
  color = '#6366F1',
  gradientId = 'chartGrad',
  height = 200,
  label = 'Count',
  unit = '',
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const safeData = Array.isArray(data) ? data.filter(Boolean) : [];

  if (safeData.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-xl bg-surface-app/40 border border-surface-border text-xs text-slate-500"
        style={{ height }}
      >
        No trend data available for this range
      </div>
    );
  }

  const values = safeData.map((d) => (typeof d?.count === 'number' && !isNaN(d.count) ? d.count : 0));
  const rawMax = values.length > 0 ? Math.max(...values) : 0;
  const maxVal = Math.max(rawMax, 5); // default min scale of 5
  const minVal = 0;
  const paddingX = 40;
  const paddingY = 24;
  const width = 600; // SVG viewBox coordinate system

  const chartWidth = width - paddingX * 2;
  const chartHeight = height - paddingY * 2;
  const range = maxVal - minVal || 1;

  // Compute point coordinates
  const points = safeData.map((d, i) => {
    const val = typeof d?.count === 'number' && !isNaN(d.count) ? d.count : 0;
    const x =
      safeData.length === 1
        ? paddingX + chartWidth / 2
        : paddingX + (i / (safeData.length - 1)) * chartWidth;
    const y = paddingY + chartHeight - ((val - minVal) / range) * chartHeight;
    return { x, y, date: d?.date || '', count: val };
  });

  // Construct SVG Path
  const linePath = points.reduce((acc, pt, i) => {
    return i === 0 ? `M ${pt.x},${pt.y}` : `${acc} L ${pt.x},${pt.y}`;
  }, '');

  const firstPt = points[0] || { x: paddingX, y: paddingY + chartHeight, date: '', count: 0 };
  const lastPt = points[points.length - 1] || firstPt;
  const areaPath = `${linePath} L ${lastPt.x},${paddingY + chartHeight} L ${firstPt.x},${
    paddingY + chartHeight
  } Z`;

  return (
    <div className="relative w-full overflow-hidden select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`${label} over time chart`}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.4" />
            <stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = paddingY + chartHeight * (1 - ratio);
          const valLabel = Math.round(minVal + ratio * (maxVal - minVal));
          return (
            <g key={ratio}>
              <line
                x1={paddingX}
                y1={y}
                x2={width - paddingX}
                y2={y}
                stroke="#334155"
                strokeDasharray="3 3"
                strokeWidth="1"
                opacity="0.5"
              />
              <text
                x={paddingX - 8}
                y={y + 3}
                fill="#64748B"
                fontSize="10"
                textAnchor="end"
                fontFamily="sans-serif"
              >
                {valLabel}
              </text>
            </g>
          );
        })}

        {/* Area fill */}
        <path d={areaPath} fill={`url(#${gradientId})`} />

        {/* Primary trend line */}
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Points & Hover Interaction */}
        {points.map((pt, i) => {
          const isHovered = hoverIndex === i;
          return (
            <g
              key={pt.date + i}
              onMouseEnter={() => setHoverIndex(i)}
              onMouseLeave={() => setHoverIndex(null)}
              className="cursor-pointer"
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 6 : data.length < 20 ? 3 : 1.5}
                fill={isHovered ? '#FFFFFF' : color}
                stroke={color}
                strokeWidth={isHovered ? 3 : 1}
                className="transition-all duration-150"
              />
              {/* Invisible larger hover hit area */}
              <circle cx={pt.x} cy={pt.y} r={16} fill="transparent" />
            </g>
          );
        })}

        {/* Bottom X-axis date labels */}
        {points.length > 0 && (
          <>
            <text
              x={firstPt.x}
              y={height - 4}
              fill="#64748B"
              fontSize="10"
              textAnchor="start"
              fontFamily="sans-serif"
            >
              {firstPt.date}
            </text>
            {points.length > 2 && (
              <text
                x={width / 2}
                y={height - 4}
                fill="#64748B"
                fontSize="10"
                textAnchor="middle"
                fontFamily="sans-serif"
              >
                {points[Math.floor(points.length / 2)].date}
              </text>
            )}
            <text
              x={lastPt.x}
              y={height - 4}
              fill="#64748B"
              fontSize="10"
              textAnchor="end"
              fontFamily="sans-serif"
            >
              {lastPt.date}
            </text>
          </>
        )}
      </svg>

      {/* Interactive Tooltip Card */}
      {hoverIndex !== null && points[hoverIndex] && (
        <div
          className="absolute z-20 pointer-events-none transform -translate-x-1/2 -translate-y-full mb-2 bg-slate-900/95 border border-slate-700 px-3 py-1.5 rounded-xl shadow-2xl backdrop-blur-md text-xs animate-fadeIn"
          style={{
            left: `${(points[hoverIndex].x / width) * 100}%`,
            top: `${(points[hoverIndex].y / height) * 100}%`,
          }}
        >
          <div className="font-semibold text-white">
            {points[hoverIndex].count} {unit || label}
          </div>
          <div className="text-[10px] text-slate-400">{points[hoverIndex].date}</div>
        </div>
      )}

      {/* Screen Reader Table */}
      <table className="sr-only">
        <caption>{label} Time Series Data</caption>
        <thead>
          <tr>
            <th>Date</th>
            <th>{label}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <td>{d.date}</td>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

interface DonutItem {
  label: string;
  value: number;
  color: string;
}

export const StatusBreakdownDonut: React.FC<{
  items: DonutItem[];
  centerLabel?: string;
  size?: number;
}> = ({ items = [], centerLabel = 'Total', size = 160 }) => {
  const safeItems = Array.isArray(items)
    ? items.map((it) => ({
        label: it?.label || 'Item',
        value: typeof it?.value === 'number' && !isNaN(it.value) ? it.value : 0,
        color: it?.color || '#6366F1',
      }))
    : [];
  const total = safeItems.reduce((sum, item) => sum + item.value, 0);

  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeAngle = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="transform -rotate-90">
          {/* Background circle if total is 0 */}
          {total === 0 && (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="#334155"
              strokeWidth={strokeWidth}
              opacity="0.4"
            />
          )}

          {/* Segment arcs */}
          {total > 0 &&
            safeItems.map((item, idx) => {
              if (item.value === 0) return null;
              const ratio = item.value / total;
              const strokeDasharray = `${ratio * circumference} ${circumference}`;
              const strokeDashoffset = -cumulativeAngle * circumference;
              cumulativeAngle += ratio;

              return (
                <circle
                  key={item.label + idx}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500 ease-out"
                />
              );
            })}
        </svg>

        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-bold text-white tracking-tight leading-none">{total}</span>
          <span className="text-[10px] uppercase tracking-wider text-slate-400 mt-1 font-medium">
            {centerLabel}
          </span>
        </div>
      </div>

      {/* Legend list */}
      <div className="space-y-2 flex-grow w-full sm:w-auto">
        {safeItems.map((item, idx) => {
          const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : '0';
          return (
            <div key={item.label + idx} className="flex items-center justify-between text-xs gap-3">
              <div className="flex items-center space-x-2">
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block flex-shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-slate-300 font-medium">{item.label}</span>
              </div>
              <div className="flex items-center space-x-2 text-right">
                <span className="font-semibold text-white">{item.value}</span>
                <span className="text-[11px] text-slate-400 min-w-[36px]">({pct}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const MetricProgressBar: React.FC<{
  label: string;
  value: number;
  total: number;
  color?: string;
  subtext?: string;
}> = ({ label, value, total, color = '#6366F1', subtext }) => {
  const percentage = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;

  return (
    <div className="space-y-1.5 text-xs">
      <div className="flex justify-between items-center">
        <span className="text-slate-300 font-medium">{label}</span>
        <div className="flex items-center space-x-1.5">
          <span className="text-white font-semibold">{value}</span>
          <span className="text-[10px] text-slate-400 font-medium">({percentage}%)</span>
        </div>
      </div>
      <div className="w-full h-2 rounded-full bg-surface-app overflow-hidden border border-surface-border">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
      {subtext && <p className="text-[10px] text-slate-500">{subtext}</p>}
    </div>
  );
};
