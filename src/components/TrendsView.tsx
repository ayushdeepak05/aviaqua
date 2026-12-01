import React, { useMemo, useState } from 'react';
import { LineChart } from 'lucide-react';
import type { BirdSpecies, FarmSection, WaterReading } from '../utils/waterLogic';

interface TrendsViewProps {
  sections: FarmSection[];
  species: BirdSpecies[];
  readings: WaterReading[];
}

interface MetricChartProps {
  title: string;
  unit: string;
  decimals: number;
  floorZero?: boolean;
  data: WaterReading[];
  accessor: (r: WaterReading) => number;
  idealMin: number | null;
  idealMax: number | null;
  defaultMin: number;
  defaultMax: number;
  color: string;
}

function MetricLineChart({
  title,
  unit,
  decimals,
  floorZero = false,
  data,
  accessor,
  idealMin,
  idealMax,
  defaultMin,
  defaultMax,
  color,
}: MetricChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 640;
  const height = 210;
  const padLeft = 46;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const values = data.map(accessor);
  let yMin = defaultMin;
  let yMax = defaultMax;
  if (values.length > 0 || (idealMin !== null && idealMax !== null)) {
    const candidates = [...values];
    if (idealMin !== null) candidates.push(idealMin);
    if (idealMax !== null) candidates.push(idealMax);
    const minVal = Math.min(...candidates);
    const maxVal = Math.max(...candidates);
    const span = Math.max(1, maxVal - minVal);
    yMin = floorZero ? Math.max(0, minVal - span * 0.15) : minVal - span * 0.15;
    yMax = maxVal + span * 0.15;
  }

  const toX = (idx: number) =>
    data.length <= 1 ? padLeft + plotW / 2 : padLeft + (idx / (data.length - 1)) * plotW;
  const toY = (val: number) =>
    padTop + plotH - ((val - yMin) / Math.max(0.001, yMax - yMin)) * plotH;

  const points = data.map((d, idx) => `${toX(idx).toFixed(1)},${toY(accessor(d)).toFixed(1)}`).join(' ');

  const hasSafeBand = idealMin !== null && idealMax !== null;
  const bandTop = hasSafeBand ? toY(idealMax as number) : 0;
  const bandBottom = hasSafeBand ? toY(idealMin as number) : 0;

  const hovered = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1A22] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
            {title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {hasSafeBand
              ? `Safe shaded band: ${idealMin}–${idealMax}${unit}`
              : 'Safe band unshaded (set verified species ranges to display)'}
          </p>
        </div>

        {hovered ? (
          <div className="text-xs font-mono text-slate-700 dark:text-slate-200 tabular-nums">
            {accessor(hovered).toFixed(decimals)}
            {unit} · {hovered.source} ·{' '}
            {new Date(hovered.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </div>
        ) : data.length > 0 ? (
          <div className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
            Latest: {accessor(data[data.length - 1]).toFixed(decimals)}
            {unit}
          </div>
        ) : null}
      </div>

      {data.length === 0 ? (
        <div className="h-44 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
          No readings recorded for this section yet.
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[440px] h-52 select-none"
            role="img"
            aria-label={`${title} trend chart`}
          >
            {/* Horizontal grid lines */}
            {[0, 0.5, 1].map((ratio) => {
              const y = padTop + ratio * plotH;
              const labelVal = yMax - ratio * (yMax - yMin);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="currentColor"
                    strokeDasharray="3 4"
                    className="text-slate-200 dark:text-slate-800"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] font-mono"
                  >
                    {labelVal.toFixed(unit === ' ppm' ? 0 : 1)}
                  </text>
                </g>
              );
            })}

            {/* Shaded safe range band */}
            {hasSafeBand && (
              <rect
                x={padLeft}
                y={Math.min(bandTop, bandBottom)}
                width={plotW}
                height={Math.max(2, Math.abs(bandBottom - bandTop))}
                fill="rgba(22, 163, 74, 0.14)"
              />
            )}

            {/* Trend line */}
            {data.length > 1 && (
              <polyline
                fill="none"
                stroke={color}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={points}
              />
            )}

            {/* Data points */}
            {data.map((d, idx) => {
              const cx = toX(idx);
              const cy = toY(accessor(d));
              const isSensor = d.source === 'sensor';
              return (
                <circle
                  key={d.id}
                  cx={cx}
                  cy={cy}
                  r={hoveredIdx === idx ? 5.5 : 3.5}
                  fill={isSensor ? '#16A34A' : color}
                  stroke="#fff"
                  strokeWidth="1.5"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                />
              );
            })}

            {/* X-axis start/end times */}
            <text
              x={padLeft}
              y={height - 6}
              textAnchor="start"
              className="fill-slate-400 text-[10px] font-mono"
            >
              {new Date(data[0].timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </text>
            <text
              x={width - padRight}
              y={height - 6}
              textAnchor="end"
              className="fill-slate-400 text-[10px] font-mono"
            >
              {new Date(data[data.length - 1].timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </text>
          </svg>
        </div>
      )}
    </div>
  );
}

export function TrendsView({ sections, species, readings }: TrendsViewProps) {
  const [selectedSectionId, setSelectedSectionId] = useState(sections[0]?.id ?? '');

  const activeSection =
    sections.find((s) => s.id === selectedSectionId) ?? sections[0] ?? null;

  const activeSpecies = useMemo(() => {
    if (!activeSection) return null;
    return (
      species.find(
        (sp) => sp.name.toLowerCase() === activeSection.birdSpecies.toLowerCase()
      ) ?? null
    );
  }, [activeSection, species]);

  const sectionReadings = useMemo(() => {
    if (!activeSection) return [];
    return readings.filter((r) => r.sectionId === activeSection.id).slice(-28);
  }, [activeSection, readings]);

  if (sections.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1A22] p-10 text-center">
        <LineChart className="w-9 h-9 text-sky-600 mx-auto mb-3" />
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Add a farm section first to see pH, TDS, and temperature trend charts.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1A22] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label
            htmlFor="trends-section-select"
            className="text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Section:
          </label>
          <select
            id="trends-section-select"
            value={activeSection?.id ?? ''}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-medium"
          >
            {sections.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.name} ({sec.birdSpecies})
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400">
          Showing last {sectionReadings.length} readings · Green dots = live USB sensor
        </div>
      </div>

      <MetricLineChart
        title="pH Trend"
        unit=""
        decimals={2}
        data={sectionReadings}
        accessor={(r) => r.ph}
        idealMin={activeSpecies?.verified ? activeSpecies.idealPhMin : null}
        idealMax={activeSpecies?.verified ? activeSpecies.idealPhMax : null}
        defaultMin={5.5}
        defaultMax={8.5}
        color="#0284C7"
      />

      <MetricLineChart
        title="Total Dissolved Solids (TDS) Trend"
        unit=" ppm"
        decimals={0}
        floorZero
        data={sectionReadings}
        accessor={(r) => r.tds}
        idealMin={activeSpecies?.verified ? activeSpecies.idealTdsMin : null}
        idealMax={activeSpecies?.verified ? activeSpecies.idealTdsMax : null}
        defaultMin={100}
        defaultMax={700}
        color="#0D9488"
      />

      <MetricLineChart
        title="Water Temperature Trend"
        unit="°C"
        decimals={1}
        data={sectionReadings}
        accessor={(r) => r.temperature}
        idealMin={activeSpecies?.verified ? activeSpecies.idealTempMin : null}
        idealMax={activeSpecies?.verified ? activeSpecies.idealTempMax : null}
        defaultMin={18}
        defaultMax={34}
        color="#D97706"
      />
    </div>
  );
}
