import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Edit3, Save, X } from 'lucide-react';
import { validateSpeciesInput, type BirdSpecies } from '../utils/waterLogic';

interface SpeciesLibraryViewProps {
  species: BirdSpecies[];
  onSaveSpecies: (
    id: string,
    ranges: {
      idealPhMin: number;
      idealPhMax: number;
      idealTdsMin: number;
      idealTdsMax: number;
      idealTempMin: number;
      idealTempMax: number;
      notes: string;
    }
  ) => Promise<void>;
}

export function SpeciesLibraryView({ species, onSaveSpecies }: SpeciesLibraryViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [phMin, setPhMin] = useState('');
  const [phMax, setPhMax] = useState('');
  const [tdsMin, setTdsMin] = useState('');
  const [tdsMax, setTdsMax] = useState('');
  const [tempMin, setTempMin] = useState('');
  const [tempMax, setTempMax] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function startEdit(sp: BirdSpecies) {
    setEditingId(sp.id);
    setPhMin(sp.idealPhMin !== null ? String(sp.idealPhMin) : '');
    setPhMax(sp.idealPhMax !== null ? String(sp.idealPhMax) : '');
    setTdsMin(sp.idealTdsMin !== null ? String(sp.idealTdsMin) : '');
    setTdsMax(sp.idealTdsMax !== null ? String(sp.idealTdsMax) : '');
    setTempMin(sp.idealTempMin !== null ? String(sp.idealTempMin) : '');
    setTempMax(sp.idealTempMax !== null ? String(sp.idealTempMax) : '');
    setNotes(sp.notes ?? '');
    setError(null);
  }

  async function handleSave(e: React.FormEvent, id: string) {
    e.preventDefault();
    setError(null);
    const check = validateSpeciesInput({
      idealPhMin: phMin,
      idealPhMax: phMax,
      idealTdsMin: tdsMin,
      idealTdsMax: tdsMax,
      idealTempMin: tempMin,
      idealTempMax: tempMax,
      notes,
    });
    if (!check.valid || !check.parsed) {
      setError(check.error ?? 'Check your entered values.');
      return;
    }
    setSaving(true);
    try {
      await onSaveSpecies(id, check.parsed);
      setEditingId(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-4 sm:p-5 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
          <strong>Farmer verification required:</strong> AviAqua intentionally leaves all ideal
          pH, TDS, and temperature ranges empty on initial setup. Consult your avian veterinarian,
          veterinary university extension sheet, or poultry manual, enter those values below, and
          cite the source before alerts activate.
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {species.map((sp) => {
          const isEditing = editingId === sp.id;
          return (
            <div
              key={sp.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1A22] p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                    {sp.name}
                  </h3>
                </div>

                {sp.verified ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Verified with source</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-100/80 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 text-xs font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Unverified, enter values from a trusted source</span>
                  </span>
                )}
              </div>

              {isEditing ? (
                <form onSubmit={(e) => void handleSave(e, sp.id)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor={`${sp.id}-ph-min`}
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Ideal pH Min (0–14)
                      </label>
                      <input
                        id={`${sp.id}-ph-min`}
                        type="number"
                        step="0.1"
                        value={phMin}
                        onChange={(e) => setPhMin(e.target.value)}
                        placeholder="Empty"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`${sp.id}-ph-max`}
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Ideal pH Max (0–14)
                      </label>
                      <input
                        id={`${sp.id}-ph-max`}
                        type="number"
                        step="0.1"
                        value={phMax}
                        onChange={(e) => setPhMax(e.target.value)}
                        placeholder="Empty"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`${sp.id}-tds-min`}
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Ideal TDS Min (ppm)
                      </label>
                      <input
                        id={`${sp.id}-tds-min`}
                        type="number"
                        step="1"
                        value={tdsMin}
                        onChange={(e) => setTdsMin(e.target.value)}
                        placeholder="Empty"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`${sp.id}-tds-max`}
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Ideal TDS Max (ppm)
                      </label>
                      <input
                        id={`${sp.id}-tds-max`}
                        type="number"
                        step="1"
                        value={tdsMax}
                        onChange={(e) => setTdsMax(e.target.value)}
                        placeholder="Empty"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`${sp.id}-temp-min`}
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Ideal Temp Min (°C)
                      </label>
                      <input
                        id={`${sp.id}-temp-min`}
                        type="number"
                        step="0.5"
                        value={tempMin}
                        onChange={(e) => setTempMin(e.target.value)}
                        placeholder="Empty"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`${sp.id}-temp-max`}
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Ideal Temp Max (°C)
                      </label>
                      <input
                        id={`${sp.id}-temp-max`}
                        type="number"
                        step="0.5"
                        value={tempMax}
                        onChange={(e) => setTempMax(e.target.value)}
                        placeholder="Empty"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`${sp.id}-notes`}
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      Trusted Source Note (required to mark verified)
                    </label>
                    <input
                      id={`${sp.id}-notes`}
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Karnataka Vet Extension Manual p.14"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                    />
                  </div>

                  {error && (
                    <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">
                      {error}
                    </p>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save & Verify</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-3 text-sm mb-4">
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 p-3 border border-slate-100 dark:border-slate-800">
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        Ideal pH
                      </span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                        {sp.idealPhMin !== null && sp.idealPhMax !== null
                          ? `${sp.idealPhMin} – ${sp.idealPhMax}`
                          : '—'}
                      </span>
                    </div>
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 p-3 border border-slate-100 dark:border-slate-800">
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        Ideal TDS
                      </span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                        {sp.idealTdsMin !== null && sp.idealTdsMax !== null
                          ? `${sp.idealTdsMin}–${sp.idealTdsMax}`
                          : '—'}
                      </span>
                    </div>
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 p-3 border border-slate-100 dark:border-slate-800">
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        Ideal Temp
                      </span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                        {sp.idealTempMin !== null && sp.idealTempMax !== null
                          ? `${sp.idealTempMin}–${sp.idealTempMax}°C`
                          : '—'}
                      </span>
                    </div>
                  </div>

                  {sp.notes && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 mb-4">
                      <strong>Source note:</strong> {sp.notes}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => startEdit(sp)}
                    aria-label={`Edit ranges for ${sp.name}`}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{sp.verified ? 'Edit ranges' : 'Enter ranges'}</span>
                  </button>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
