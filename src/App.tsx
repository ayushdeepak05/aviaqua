import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  Bell,
  Bird,
  Bot,
  Cloud,
  CloudOff,
  Droplets,
  Home,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Moon,
  Sun,
  Usb,
  X,
} from 'lucide-react';
import { useAviAquaStore } from './hooks/useAviAquaStore';
import { AmbientNatureBackdrop } from './components/SkiperWidgets';
import { LandingPage } from './components/LandingPage';
import { DashboardView } from './components/DashboardView';
import { SectionsManagerView } from './components/SectionsManagerView';
import { SpeciesLibraryView } from './components/SpeciesLibraryView';
import { TrendsView } from './components/TrendsView';
import { AlertsHistoryView } from './components/AlertsHistoryView';
import { AiAssistantView } from './components/AiAssistantView';

type AppView =
  | 'landing'
  | 'dashboard'
  | 'sections'
  | 'species'
  | 'trends'
  | 'alerts'
  | 'ai';

export default function App() {
  const prefersReduced = useReducedMotion();
  const store = useAviAquaStore();

  const [activeView, setActiveView] = useState<AppView>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'dashboard';
      }
    }
    return 'landing';
  });

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [aiTargetSectionId, setAiTargetSectionId] = useState<string | null>(null);
  const [aiExplainCounter, setAiExplainCounter] = useState(0);

  function navigateTo(view: AppView) {
    setActiveView(view);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function handleExplainSection(sectionId: string) {
    setAiTargetSectionId(sectionId);
    setAiExplainCounter((c) => c + 1);
    navigateTo('ai');
  }

  const navItems: Array<{
    id: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeCount?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'sections', label: 'Sections manager', icon: Layers },
    { id: 'species', label: 'Species library', icon: Bird },
    { id: 'trends', label: 'Trends', icon: Activity },
    {
      id: 'alerts',
      label: 'Alerts history',
      icon: Bell,
      badgeCount: store.activeAlertsCount,
    },
    { id: 'ai', label: 'AI Assistant', icon: Bot },
  ];

  const activeNavMeta = navItems.find((item) => item.id === activeView);

  if (activeView === 'landing') {
    return (
      <LandingPage
        darkMode={store.darkMode}
        onToggleDarkMode={() => store.setDarkMode((d) => !d)}
        onOpenDashboard={() => navigateTo('dashboard')}
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-[#F7FAFC] dark:bg-[#091117] text-slate-900 dark:text-slate-100 flex">
      <AmbientNatureBackdrop />

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 z-30 border-r border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0B151C]/95 backdrop-blur-md">
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigateTo('landing')}
            className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2 whitespace-nowrap"
          >
            <span className="inline-flex w-7 h-7 rounded-lg bg-sky-600 text-white items-center justify-center">
              <Droplets className="w-4 h-4" />
            </span>
            <span>AviAqua</span>
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center justify-between gap-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-mono font-bold tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                    }`}
                  >
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Cloud Sync / Auth Footer in Sidebar */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          {store.user ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                <Cloud className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {store.user.isAnonymous
                    ? 'Cloud Sync (Guest)'
                    : store.user.email || 'Cloud Sync Active'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void store.handleSignOut()}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <CloudOff className="w-4 h-4 shrink-0" />
                <span>Local Workspace Mode</span>
              </div>
              <button
                type="button"
                onClick={() => void store.handleGoogleSignIn()}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
              >
                Sign in with Google
              </button>
              <button
                type="button"
                onClick={() => void store.handleGuestSignIn()}
                className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Anonymous Cloud Sync
              </button>
              {store.authError && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400 leading-snug">
                  {store.authError}
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => navigateTo('landing')}
            className="w-full px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-400 inline-flex items-center justify-center gap-1.5"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0B151C] h-full flex flex-col border-r border-slate-200 dark:border-slate-800 p-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <span className="text-lg font-display font-bold flex items-center gap-2">
                <Droplets className="w-5 h-5 text-sky-600" />
                AviAqua
              </span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileNavOpen(false)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav aria-label="Mobile workspace navigation" className="mt-4 flex-1 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full px-3.5 py-3 rounded-xl text-sm font-medium flex items-center justify-between ${
                      isActive
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                      <span className="px-2 py-0.5 rounded-md text-xs font-mono font-bold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                        {item.badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              {!store.user ? (
                <button
                  type="button"
                  onClick={() => void store.handleGoogleSignIn()}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                >
                  Sign in with Google
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void store.handleSignOut()}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
                >
                  Sign out
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateTo('landing')}
                className="w-full px-3 py-2 rounded-xl text-xs text-slate-500 dark:text-slate-400"
              >
                Back to Home
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="h-16 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#091117]/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-white truncate">
              {activeNavMeta?.label ?? 'AviAqua'}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => store.setSimulationMode((v) => !v)}
              aria-pressed={store.simulationMode}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                store.simulationMode
                  ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {store.simulationMode ? 'Simulation: ON' : 'Simulation: OFF'}
            </button>

            <button
              type="button"
              onClick={() =>
                store.serialConnected ? void store.disconnectSerial() : void store.connectSerial()
              }
              className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                store.serialConnected
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-sky-600 hover:bg-sky-700 text-white'
              }`}
            >
              <Usb className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {store.serialConnected ? 'Disconnect USB' : 'Live sensor mode'}
              </span>
              <span className="sm:hidden">
                {store.serialConnected ? 'USB On' : 'USB'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => store.setDarkMode((d) => !d)}
              aria-label={store.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {store.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Visible Simulation Banner (when simulation mode is ON) */}
        {store.simulationMode && (
          <div
            role="status"
            className="bg-amber-100/90 dark:bg-amber-950/60 border-b border-amber-300 dark:border-amber-900 px-4 sm:px-6 py-2 text-center text-xs font-bold tracking-wide text-amber-950 dark:text-amber-200"
          >
            SIMULATED DATA FOR DEMONSTRATION · Connect an Arduino Uno over USB for live sensor
            readings
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeView === 'dashboard' && (
                <DashboardView
                  sections={store.sections}
                  species={store.species}
                  latestReadingsMap={store.latestReadingsMap}
                  sectionEvaluationsMap={store.sectionEvaluationsMap}
                  anySectionInAlert={store.anySectionInAlert}
                  buzzerEnabled={store.buzzerEnabled}
                  onToggleBuzzer={() => store.setBuzzerEnabled((b) => !b)}
                  onWaterChanged={(id) => void store.markWaterChanged(id)}
                  onOpenSpeciesLibrary={() => navigateTo('species')}
                  onExplainSection={handleExplainSection}
                  onAddFirstSection={() => navigateTo('sections')}
                  serialTargetSectionId={store.serialTargetSectionId}
                  onChangeSerialTarget={store.setSerialTargetSectionId}
                  onInjectSerialLine={store.injectSerialLine}
                />
              )}

              {activeView === 'sections' && (
                <SectionsManagerView
                  sections={store.sections}
                  species={store.species}
                  onAddSection={store.addSection}
                  onUpdateSection={store.updateSection}
                  onDeleteSection={store.deleteSection}
                  onMarkWaterChanged={store.markWaterChanged}
                />
              )}

              {activeView === 'species' && (
                <SpeciesLibraryView
                  species={store.species}
                  onSaveSpecies={store.saveSpecies}
                />
              )}

              {activeView === 'trends' && (
                <TrendsView
                  sections={store.sections}
                  species={store.species}
                  readings={store.readings}
                />
              )}

              {activeView === 'alerts' && (
                <AlertsHistoryView
                  alerts={store.alerts}
                  sections={store.sections}
                  onResolveAlert={store.resolveAlert}
                />
              )}

              {activeView === 'ai' && (
                <AiAssistantView
                  sections={store.sections}
                  species={store.species}
                  latestReadingsMap={store.latestReadingsMap}
                  initialSectionId={aiTargetSectionId}
                  autoExplainTrigger={aiExplainCounter}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Quiet Workspace Footer */}
        <footer className="border-t border-slate-200/80 dark:border-slate-800/80 px-4 sm:px-6 py-4 text-xs text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <span>
            CMR Institute of Technology, Bengaluru · First-Year Engineering Mini Project
          </span>
          <span>
            Team: Team Member 1 · Team Member 2 · Team Member 3 · Team Member 4
          </span>
        </footer>
      </div>

      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        <AnimatePresence>
          {store.toasts.map((toast) => {
            const toneStyle =
              toast.tone === 'alert'
                ? 'border-rose-300 bg-rose-50/98 text-rose-950 dark:border-rose-700 dark:bg-rose-950/95 dark:text-rose-100'
                : toast.tone === 'warning'
                  ? 'border-amber-300 bg-amber-50/98 text-amber-950 dark:border-amber-700 dark:bg-amber-950/95 dark:text-amber-100'
                  : toast.tone === 'success'
                    ? 'border-emerald-300 bg-emerald-50/98 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/95 dark:text-emerald-100'
                    : 'border-sky-300 bg-white/98 text-slate-900 dark:border-sky-700 dark:bg-[#0F1A22]/95 dark:text-slate-100';

            return (
              <motion.div
                key={toast.id}
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: 10 }}
                className={`pointer-events-auto rounded-xl border p-3.5 shadow-lg backdrop-blur-md flex items-start justify-between gap-3 ${toneStyle}`}
              >
                <div className="text-xs leading-relaxed">
                  <p className="font-bold">{toast.title}</p>
                  <p className="mt-0.5 opacity-90">{toast.message}</p>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => store.dismissToast(toast.id)}
                  className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
