import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Loader2, Send, ShieldAlert, Sparkles } from 'lucide-react';
import {
  getHoursSince,
  type BirdSpecies,
  type FarmSection,
  type LanguageCode,
  type WaterReading,
} from '../utils/waterLogic';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: LanguageCode;
}

interface AiAssistantViewProps {
  sections: FarmSection[];
  species: BirdSpecies[];
  latestReadingsMap: Map<string, WaterReading>;
  initialSectionId?: string | null;
  autoExplainTrigger?: number;
}

export function AiAssistantView({
  sections,
  species,
  latestReadingsMap,
  initialSectionId,
  autoExplainTrigger = 0,
}: AiAssistantViewProps) {
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    initialSectionId || sections[0]?.id || ''
  );
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastHandledTriggerRef = useRef<number>(0);

  useEffect(() => {
    if (initialSectionId && sections.some((s) => s.id === initialSectionId)) {
      setSelectedSectionId(initialSectionId);
    } else if (!selectedSectionId && sections[0]) {
      setSelectedSectionId(sections[0].id);
    }
  }, [initialSectionId, sections, selectedSectionId]);

  const activeSection = useMemo(
    () => sections.find((s) => s.id === selectedSectionId) ?? sections[0] ?? null,
    [sections, selectedSectionId]
  );

  const activeSpecies = useMemo(() => {
    if (!activeSection) return null;
    return (
      species.find(
        (sp) => sp.name.toLowerCase() === activeSection.birdSpecies.toLowerCase()
      ) ?? null
    );
  }, [activeSection, species]);

  async function requestAdvice(mode: 'explain' | 'chat', customQuestion?: string) {
    if (!activeSection) return;
    setError(null);
    setLoading(true);

    const userLabel =
      mode === 'explain'
        ? `Explain ${activeSection.name} (${activeSection.birdSpecies})`
        : customQuestion || '';

    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        role: 'user',
        text: userLabel,
        language,
      },
    ]);

    const latest = latestReadingsMap.get(activeSection.id);
    const hours = getHoursSince(activeSection.waterChangedAt);

    try {
      const resp = await fetch('/api/ai/advise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectionName: activeSection.name,
          birdSpecies: activeSection.birdSpecies,
          birdCount: activeSection.birdCount,
          hoursSinceWaterChange: hours,
          latestReading: latest
            ? {
                ph: latest.ph,
                tds: latest.tds,
                temperature: latest.temperature,
                source: latest.source,
              }
            : null,
          speciesRanges: activeSpecies
            ? {
                verified: activeSpecies.verified,
                idealPhMin: activeSpecies.idealPhMin,
                idealPhMax: activeSpecies.idealPhMax,
                idealTdsMin: activeSpecies.idealTdsMin,
                idealTdsMax: activeSpecies.idealTdsMax,
                idealTempMin: activeSpecies.idealTempMin,
                idealTempMax: activeSpecies.idealTempMax,
                notes: activeSpecies.notes,
              }
            : null,
          language,
          question: customQuestion,
          mode,
        }),
      });

      const data = (await resp.json()) as { advice?: string; error?: string };
      if (!resp.ok || !data.advice) {
        throw new Error(data.error || 'Unable to get response from Gemini Advisor.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.advice as string,
          language,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error calling AI Advisor.');
    } finally {
      setLoading(false);
    }
  }

  // Trigger one-click explain if navigated from Dashboard card
  useEffect(() => {
    if (
      autoExplainTrigger > 0 &&
      autoExplainTrigger !== lastHandledTriggerRef.current &&
      activeSection
    ) {
      lastHandledTriggerRef.current = autoExplainTrigger;
      void requestAdvice('explain');
    }
  });

  function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || loading) return;
    setQuestion('');
    void requestAdvice('chat', trimmed);
  }

  return (
    <div className="space-y-5">
      {/* Advisory Disclaimer */}
      <div className="rounded-2xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/20 p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-sky-700 dark:text-sky-400 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
          <strong>General guidance only:</strong> Sensor readings (pH, TDS, temperature) are
          physical/chemical indicators and <strong>cannot confirm bacteria, toxins, or disease</strong>.
          AviAqua AI does not make medical diagnoses—consult a veterinarian if birds show signs of
          illness.
        </p>
      </div>

      {/* Controls Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1A22] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label
              htmlFor="ai-section-select"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Farm Section
            </label>
            <select
              id="ai-section-select"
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

          <div>
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Response Language
            </span>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl">
              {[
                { code: 'en' as const, label: 'English' },
                { code: 'hi' as const, label: 'हिन्दी' },
                { code: 'kn' as const, label: 'ಕನ್ನಡ' },
              ].map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLanguage(item.code)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    language === item.code
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!activeSection || loading}
          onClick={() => void requestAdvice('explain')}
          className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>Explain this section</span>
        </button>
      </div>

      {/* Conversation Area */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1A22] flex flex-col min-h-[360px]">
        <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[480px]">
          {messages.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-center px-4">
              <Bot className="w-10 h-10 text-sky-600 dark:text-sky-400 mb-3" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
                Ask about your water readings
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">
                Click <strong>Explain this section</strong> for a 4-point plain-language summary, or
                ask a question below in English, Hindi, or Kannada.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
              <span>Preparing simple water guidance...</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSendChat}
          className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3"
        >
          <input
            type="text"
            aria-label="Ask AviAqua AI Advisor"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question about drinker cleaning, warm water, or TDS..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={!question.trim() || !activeSection || loading}
            aria-label="Send question"
            className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
}
