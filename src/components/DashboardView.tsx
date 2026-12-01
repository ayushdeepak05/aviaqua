import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Droplet,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RadialGauge, SpotlightCard } from './SkiperWidgets';
import { ThreatsPanel } from './ThreatsPanel';
import {
  formatDurationSince,
  getHoursSince,
  type BirdSpecies,
  type FarmSection,
  type SectionEvaluation,
  type WaterReading,
} from '../utils/waterLogic';

interface DashboardViewProps {
  sections: FarmSection[];
  species: BirdSpecies[];
  latestReadingsMap: Map<string, WaterReading>;
  sectionEvaluationsMap: Map<string, SectionEvaluation>;
  anySectionInAlert: boolean;
  buzzerEnabled: boolean;
  onToggleBuzzer: () => void;
  onWaterChanged: (sectionId: string) => void;
  onOpenSpeciesLibrary: () => void;
  onExplainSection: (sectionId: string) => void;
  onAddFirstSection: () => void;
  serialTargetSectionId: string;
  onChangeSerialTarget: (sectionId: string) => void;
  onInjectSerialLine: (line: string, sectionId: string) => Promise<boolean>;
}

export function DashboardView({
  sections,
  species,
  latestReadingsMap,
  sectionEvaluationsMap,
  anySectionInAlert,
  buzzerEnabled,
  onToggleBuzzer,
  onWaterChanged,
  onOpenSpeciesLibrary,
  onExplainSection,
  onAddFirstSection,
  serialTargetSectionId,
  onChangeSerialTarget,
  onInjectSerialLine,
}: DashboardViewProps) {
  const prefersReduced = useReducedMotion();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [sampleSerialLine, setSampleSerialLine] = useState('7.1,320,26.5');

  // Refresh time-since-water-change display every 30s
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  async function handleTestSerialSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onInjectSerialLine(sampleSerialLine, serialTargetSectionId);
  }

  return (
    <div className="space-y-6">
      {/* Hardware Mirror & Serial Quick Input Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1A22] px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {/* Hardware Red LED Mirror */}
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span
                data-testid="hardware-red-led"
                aria-label={anySectionInAlert ? 'Hardware red LED active' : 'Hardware LED standby'}
                className={`w-4 h-4 rounded-full transition-colors ${
                  anySectionInAlert
                    ? 'bg-rose-600 shadow-[0_0_12px_rgba(220,38,38,0.85)]'
                    : 'bg-emerald-500/80'
                }`}
              />
              {anySectionInAlert && !prefersReduced && (
                <span className="absolute inset-1 rounded-lg border-2 border-rose-500/60 animate-ping" />
              )}
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Arduino Hardware Mirror
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {anySectionInAlert
                  ? 'Red LED ON · Buzzer triggered (out-of-range reading)'
                  : 'LED nominal · Buzzer silent'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleBuzzer}
            aria-label={buzzerEnabled ? 'Mute browser buzzer tone' : 'Enable browser buzzer tone'}
            className={`px-3 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              buzzerEnabled
                ? 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {buzzerEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{buzzerEnabled ? 'Buzzer Audio On' : 'Buzzer Muted'}</span>
          </button>
        </div>

        {/* Serial Line Input Helper ("pH,TDS,Temp") */}
        <form
          onSubmit={handleTestSerialSubmit}
          className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1A22] px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3"
        >
          <div className="flex-1 min-w-0">
            <label
              htmlFor="serial-line-input"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
            >
              Sensor Serial Line Input (format: <span className="font-mono">pH,TDS,Temp</span>)
            </label>
            <div className="flex items-center gap-2">
              <select
                aria-label="Target section for serial reading"
                value={serialTargetSectionId}
                onChange={(e) => onChangeSerialTarget(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100"
              >
                {sections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.name}
                  </option>
                ))}
              </select>
              <input
                id="serial-line-input"
                type="text"
                value={sampleSerialLine}
                onChange={(e) => setSampleSerialLine(e.target.value)}
                placeholder="7.1,320,26.5"
                className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={sections.length === 0}
            className="sm:self-end px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 h-[38px]"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Record Sensor Line</span>
          </button>
        </form>
      </div>

      {/* Empty State */}
      {sections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1A22] p-10 text-center">
          <Droplet className="w-10 h-10 text-sky-600 dark:text-sky-400 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
            No bird sections configured
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-5">
            Create your first farm section to monitor drinking water pH, TDS, temperature, and
            water-change age.
          </p>
          <button
            type="button"
            onClick={onAddFirstSection}
            className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors"
          >
            Add First Section
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {sections.map((section) => {
            const latest = latestReadingsMap.get(section.id);
            const sp = species.find(
              (item) => item.name.toLowerCase() === section.birdSpecies.toLowerCase()
            );
            const evalRes = sectionEvaluationsMap.get(section.id) ?? {
              overall: 'unconfigured',
              ph: 'unconfigured',
              tds: 'unconfigured',
              temperature: 'unconfigured',
              breachedParams: [],
            };
            const hoursSince = getHoursSince(section.waterChangedAt, nowMs);
            const accent =
              evalRes.overall === 'alert'
                ? 'rose'
                : evalRes.overall === 'warning'
                  ? 'amber'
                  : evalRes.overall === 'normal'
                    ? 'green'
                    : 'sky';

            return (
              <SpotlightCard key={section.id} accent={accent} className="p-5 sm:p-6">
                {/* Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                  <div>
                    <h3 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                      {section.name}
                    </h3>
                    <div className="mt-1 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                      <span>{section.birdSpecies}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{section.birdCount} birds</span>
                      {latest && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize font-mono text-xs">
                            {latest.source}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div>
                    {evalRes.overall === 'unconfigured' ? (
                      <button
                        type="button"
                        onClick={onOpenSpeciesLibrary}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Set ideal ranges to enable alerts</span>
                      </button>
                    ) : evalRes.overall === 'alert' ? (
                      <motion.span
                        animate={prefersReduced ? undefined : { scale: [1, 1.04, 1] }}
                        transition={{ repeat: Infinity, duration: 1.8 }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-bold"
                      >
                        <AlertCircle className="w-4 h-4" />
                        <span>Alert</span>
                      </motion.span>
                    ) : evalRes.overall === 'warning' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-semibold">
                        <AlertTriangle className="w-4 h-4" />
                        <span>Warning</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Normal</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Live Animated Gauges */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <RadialGauge
                    label="pH Level"
                    value={latest ? latest.ph : null}
                    unit=""
                    decimals={2}
                    minScale={4}
                    maxScale={10}
                    idealMin={sp?.verified ? sp.idealPhMin : null}
                    idealMax={sp?.verified ? sp.idealPhMax : null}
                    status={evalRes.ph}
                  />
                  <RadialGauge
                    label="TDS"
                    value={latest ? latest.tds : null}
                    unit=" ppm"
                    decimals={0}
                    minScale={0}
                    maxScale={1200}
                    idealMin={sp?.verified ? sp.idealTdsMin : null}
                    idealMax={sp?.verified ? sp.idealTdsMax : null}
                    status={evalRes.tds}
                  />
                  <RadialGauge
                    label="Temp"
                    value={latest ? latest.temperature : null}
                    unit="°C"
                    decimals={1}
                    minScale={10}
                    maxScale={45}
                    idealMin={sp?.verified ? sp.idealTempMin : null}
                    idealMax={sp?.verified ? sp.idealTempMax : null}
                    status={evalRes.temperature}
                  />
                </div>

                {/* Water Age & Quick Actions */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                    <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    <span>Water changed:</span>
                    <strong className="font-semibold text-slate-900 dark:text-white tabular-nums">
                      {formatDurationSince(section.waterChangedAt, nowMs)}
                    </strong>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onWaterChanged(section.id)}
                      className="px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>I changed the water</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onExplainSection(section.id)}
                      className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>Explain this section</span>
                    </button>
                  </div>
                </div>

                {/* Threats Panel */}
                <ThreatsPanel hoursSinceChange={hoursSince} latestReading={latest} />
              </SpotlightCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
