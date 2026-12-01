import React, { useState } from 'react';
import { Clock, Edit3, Plus, RefreshCw, Trash2, Check, X } from 'lucide-react';
import { formatDurationSince, type BirdSpecies, type FarmSection } from '../utils/waterLogic';

interface SectionsManagerViewProps {
  sections: FarmSection[];
  species: BirdSpecies[];
  onAddSection: (input: { name: string; birdSpecies: string; birdCount: number }) => Promise<void>;
  onUpdateSection: (
    id: string,
    input: { name: string; birdSpecies: string; birdCount: number }
  ) => Promise<void>;
  onDeleteSection: (id: string) => Promise<void>;
  onMarkWaterChanged: (id: string) => Promise<void>;
}

export function SectionsManagerView({
  sections,
  species,
  onAddSection,
  onUpdateSection,
  onDeleteSection,
  onMarkWaterChanged,
}: SectionsManagerViewProps) {
  const [name, setName] = useState('');
  const [birdSpecies, setBirdSpecies] = useState(species[0]?.name ?? 'Chicken');
  const [birdCount, setBirdCount] = useState('50');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editSpecies, setEditSpecies] = useState('');
  const [editCount, setEditCount] = useState('');

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const trimmed = name.trim();
    const countNum = Number(birdCount);
    if (!trimmed) {
      setFormError('Enter a section name (for example, Section C).');
      return;
    }
    if (!Number.isFinite(countNum) || countNum < 1 || countNum > 100000) {
      setFormError('Bird count must be between 1 and 100,000.');
      return;
    }
    setSubmitting(true);
    try {
      await onAddSection({
        name: trimmed,
        birdSpecies,
        birdCount: Math.round(countNum),
      });
      setName('');
      setBirdCount('50');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(sec: FarmSection) {
    setEditingId(sec.id);
    setEditName(sec.name);
    setEditSpecies(sec.birdSpecies);
    setEditCount(String(sec.birdCount));
  }

  async function saveEdit(id: string) {
    const trimmed = editName.trim();
    const countNum = Number(editCount);
    if (!trimmed || !Number.isFinite(countNum) || countNum < 1) return;
    await onUpdateSection(id, {
      name: trimmed,
      birdSpecies: editSpecies,
      birdCount: Math.round(countNum),
    });
    setEditingId(null);
  }

  return (
    <div className="space-y-6">
      {/* Add Section Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1A22] p-5 sm:p-6"
      >
        <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white mb-4">
          Add a monitored section
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label
              htmlFor="section-name-input"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
            >
              Section Name
            </label>
            <input
              id="section-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Section C"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="section-species-select"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
            >
              Bird Species
            </label>
            <select
              id="section-species-select"
              value={birdSpecies}
              onChange={(e) => setBirdSpecies(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            >
              {species.map((sp) => (
                <option key={sp.id} value={sp.name}>
                  {sp.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="section-count-input"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
            >
              Bird Count
            </label>
            <input
              id="section-count-input"
              type="number"
              min={1}
              max={100000}
              value={birdCount}
              onChange={(e) => setBirdCount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Section</span>
          </button>
        </div>

        {formError && (
          <p className="mt-3 text-sm text-rose-600 dark:text-rose-400" role="alert">
            {formError}
          </p>
        )}
      </form>

      {/* Sections List */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1A22] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">
            Active Farm Sections ({sections.length})
          </h2>
        </div>

        {sections.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No sections yet. Use the form above to add one.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sections.map((sec) => {
              const isEditing = editingId === sec.id;
              return (
                <div
                  key={sec.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-900/30 transition-colors"
                >
                  {isEditing ? (
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        aria-label={`Edit name for ${sec.name}`}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      />
                      <select
                        aria-label={`Edit bird species for ${sec.name}`}
                        value={editSpecies}
                        onChange={(e) => setEditSpecies(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      >
                        {species.map((sp) => (
                          <option key={sp.id} value={sp.name}>
                            {sp.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        aria-label={`Edit bird count for ${sec.name}`}
                        value={editCount}
                        onChange={(e) => setEditCount(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
                      />
                    </div>
                  ) : (
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        {sec.name}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                        <span>{sec.birdSpecies}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{sec.birdCount} birds</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums text-slate-500 dark:text-slate-400">
                          <Clock className="w-3.5 h-3.5" />
                          Water changed {formatDurationSince(sec.waterChangedAt)}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void saveEdit(sec.id)}
                          aria-label={`Save edits for ${sec.name}`}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label={`Cancel editing ${sec.name}`}
                          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => void onMarkWaterChanged(sec.id)}
                          className="px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>I changed the water</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(sec)}
                          aria-label={`Edit ${sec.name}`}
                          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteSection(sec.id)}
                          aria-label={`Delete ${sec.name}`}
                          className="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-700 dark:text-rose-400 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
