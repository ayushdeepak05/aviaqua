import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  BellRing,
  Cpu,
  Droplets,
  Moon,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import { AmbientNatureBackdrop, SpotlightCard } from './SkiperWidgets';

interface LandingPageProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenDashboard: () => void;
}

const HOW_IT_WORKS = [
  {
    step: '01. Sense',
    icon: Droplets,
    title: 'Submerged water probes',
    description:
      'An Arduino Uno reads analog pH, Total Dissolved Solids (TDS), and waterproof DS18B20 temperature probes placed in the bird drinker line.',
  },
  {
    step: '02. Process',
    icon: Cpu,
    title: 'USB serial & range checks',
    description:
      'Readings stream over USB serial as comma-separated values (pH, TDS, Temp) and are compared only against trusted ranges you save for each species.',
  },
  {
    step: '03. Display',
    icon: Activity,
    title: 'Clear mobile gauges',
    description:
      'Live animated dials, water-age timers, and safe-band trend charts help farmers inspect every shed section quickly from a phone or laptop.',
  },
  {
    step: '04. Alert',
    icon: BellRing,
    title: 'Instant hardware & screen alerts',
    description:
      'When a reading leaves your verified range, AviAqua logs the event, triggers an alert toast, and mirrors the physical red LED and buzzer on screen.',
  },
];

export function LandingPage({
  darkMode,
  onToggleDarkMode,
  onOpenDashboard,
}: LandingPageProps) {
  const prefersReduced = useReducedMotion();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [hwImgFailed, setHwImgFailed] = useState(false);

  return (
    <div className="relative min-h-screen bg-[#F7FAFC] dark:bg-[#091117] text-slate-900 dark:text-slate-100">
      <AmbientNatureBackdrop />

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="relative z-20 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#091117]/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="text-xl font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <span className="inline-flex w-7 h-7 rounded-lg bg-sky-600 text-white items-center justify-center">
              <Droplets className="w-4 h-4" />
            </span>
            AviAqua
          </a>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <a
              href="#how-it-works"
              className="hover:text-sky-700 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              How it works
            </a>
            <a
              href="#hardware"
              className="hover:text-sky-700 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              Hardware
            </a>
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="hover:text-sky-700 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="md:hidden p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2"
            >
              <span>Open dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400 mb-3">
                CMR Institute of Technology, Bengaluru · Mini Project
              </p>
              <h1
                className="font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08] mb-5"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
              >
                Clean water for every bird.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mb-8">
                AviAqua pairs an Arduino Uno sensor node (pH, TDS, and water temperature) with a
                bird-farm dashboard so farmers can track water age, compare readings against
                trusted species ranges, and get clear multilingual guidance.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="px-6 py-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-base font-semibold transition-colors inline-flex items-center gap-2.5 whitespace-nowrap"
                >
                  <span>Open dashboard</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </motion.div>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-sky-50 dark:bg-slate-900 relative">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_aviaqua_farm_1795715079446.jpg"
                    alt="Clean open-air poultry and bird drinking water station at sunrise"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[300px] flex flex-col items-center justify-center p-8 bg-gradient-to-br from-sky-100 to-emerald-100 dark:from-sky-950 dark:to-emerald-950">
                    <Droplets className="w-12 h-12 text-sky-600 dark:text-sky-400 mb-3" />
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      AviAqua Bird Drinker Monitoring Station
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-slate-200/80 dark:border-slate-800/80"
        >
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white mb-3">
              How it works
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-base leading-relaxed">
              Four straightforward steps connect physical Arduino sensors in the poultry shed to
              actionable drinker maintenance alerts.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {HOW_IT_WORKS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.4, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                >
                  <SpotlightCard
                    accent={idx % 2 === 0 ? 'sky' : 'green'}
                    className="p-6 h-full"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-mono font-semibold text-sky-700 dark:text-sky-400">
                        {item.step}
                      </span>
                      <Icon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.description}
                    </p>
                  </SpotlightCard>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Hardware & Honesty Split */}
        <section
          id="hardware"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-slate-200/80 dark:border-slate-800/80"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5">
              <div className="h-full min-h-[260px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1A22]">
                {!hwImgFailed ? (
                  <img
                    src="/src/assets/images/hardware_arduino_sensors_1795715079297.jpg"
                    alt="Arduino Uno prototype connected to pH, TDS, and DS18B20 temperature probes"
                    referrerPolicy="no-referrer"
                    onError={() => setHwImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-6 bg-slate-100 dark:bg-slate-900">
                    <Cpu className="w-10 h-10 text-sky-600 mb-2" />
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Arduino Uno · pH + TDS + Temperature Probes
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center">
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white mb-4">
                Built around transparent sensor data
              </h2>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
                Connect your Arduino Uno directly via Chrome Web Serial at{' '}
                <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-sky-700 dark:text-sky-300">
                  9600 baud
                </code>{' '}
                sending{' '}
                <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-emerald-700 dark:text-emerald-300">
                  pH,TDS,Temp
                </code>{' '}
                lines—or keep Simulation Mode enabled to demonstrate the dashboard before plugging in
                hardware.
              </p>

              <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-4 flex items-start gap-3 mb-6">
                <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  <strong>No guessed species ranges:</strong> Seeded bird profiles intentionally
                  start empty and unverified until you enter values from a trusted veterinary or
                  agricultural handbook.
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <span>Launch monitoring workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-[#091117]/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-slate-600 dark:text-slate-400">
          <div>
            <p className="font-medium text-slate-800 dark:text-slate-200">
              CMR Institute of Technology, Bengaluru · First-Year Engineering Mini Project
            </p>
            <p className="mt-1 text-xs">
              Project Team (Placeholders): Team Member 1 · Team Member 2 · Team Member 3 · Team Member 4
            </p>
          </div>
          <div className="flex items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={onOpenDashboard}
              className="hover:text-sky-700 dark:hover:text-sky-400 transition-colors"
            >
              Dashboard
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
