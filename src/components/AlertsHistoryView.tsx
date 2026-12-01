import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { FarmSection, WaterAlert } from '../utils/waterLogic';

interface AlertsHistoryViewProps {
  alerts: WaterAlert[];
  sections: FarmSection[];
  onResolveAlert: (id: string) => Promise<void>;
}

export function AlertsHistoryView({
  alerts,
  sections,
  onResolveAlert,
}: AlertsHistoryViewProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'resolved'>('all');

  const sectionNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sections) {
      map.set(s.id, s.name);
    }
    return map;
  }, [sections]);

  const filtered = useMemo(() => {
    if (filter === 'active') return alerts.filter((a) => !a.resolved);
    if (filter === 'resolved') return alerts.filter((a) => a.resolved);
    return alerts;
  }, [alerts, filter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1A22] px-5 py-4">
        <div>
          <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">
            Alerts History
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Out-of-range events are logged once a section&apos;s bird species has verified ranges.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl">
          {(['all', 'active', 'resolved'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors whitespace-nowrap ${
                filter === tab
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1A22] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <CheckCircle2 className="w-9 h-9 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              No {filter === 'all' ? '' : filter} alerts logged
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Verify a bird species&apos; safe ranges in Species Library to activate automatic
              threshold alerts.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((al) => (
              <div
                key={al.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  {al.resolved ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {al.message}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{sectionNames.get(al.sectionId) ?? al.sectionId}</span>
                      <span aria-hidden="true">·</span>
                      <span>Parameter: {al.parameter}</span>
                      <span aria-hidden="true">·</span>
                      <span>Value: {al.value}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(al.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  {al.resolved ? (
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
                      Resolved
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void onResolveAlert(al.id)}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
