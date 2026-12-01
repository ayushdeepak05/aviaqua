import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Info, AlertTriangle } from 'lucide-react';
import { assessStaleWaterThreats, type WaterReading } from '../utils/waterLogic';

export function ThreatsPanel({
  hoursSinceChange,
  latestReading,
}: {
  hoursSinceChange: number;
  latestReading?: WaterReading;
}) {
  const [expanded, setExpanded] = useState(false);
  const assessment = assessStaleWaterThreats(hoursSinceChange, latestReading);

  const badgeTone =
    assessment.overallLevel === 'elevated'
      ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900'
      : assessment.overallLevel === 'moderate'
        ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900'
        : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900';

  const levelLabel =
    assessment.overallLevel === 'elevated'
      ? 'Elevated hygiene risk'
      : assessment.overallLevel === 'moderate'
        ? 'Moderate hygiene risk'
        : 'Low hygiene risk';

  return (
    <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-sky-700 dark:hover:text-sky-400 transition-colors"
        >
          {assessment.overallLevel === 'elevated' ? (
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
          )}
          <span>Stale water threats</span>
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        <span
          className={`text-xs font-medium px-2.5 py-0.5 rounded-md border ${badgeTone}`}
        >
          {levelLabel}
        </span>
      </div>

      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        General guidance (based on {hoursSinceChange.toFixed(1)}h water age
        {latestReading ? ` & ${latestReading.temperature.toFixed(1)}°C` : ''}): {assessment.summary}
      </p>

      {expanded && (
        <div className="mt-3 space-y-2.5">
          {assessment.items.map((item) => {
            const itemBadge =
              item.level === 'elevated'
                ? 'text-rose-700 dark:text-rose-400'
                : item.level === 'moderate'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400';

            return (
              <div
                key={item.id}
                className="rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {item.title}
                  </span>
                  <span className={`text-[11px] font-medium capitalize ${itemBadge}`}>
                    {item.level}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.explanation}
                </p>
              </div>
            );
          })}
          <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
            General guidance only — pH, TDS, and temperature probes cannot detect microbes or toxins directly.
          </p>
        </div>
      )}
    </div>
  );
}
