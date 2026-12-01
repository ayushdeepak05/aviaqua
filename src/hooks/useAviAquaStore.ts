import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  limit,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInGuestSession,
  signInWithGooglePopup,
  signOutAccount,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  createInitialSections,
  evaluateSectionStatus,
  generateSimulatedReading,
  parseSerialReadingLine,
  SEED_SPECIES,
  type BirdSpecies,
  type FarmSection,
  type ReadingSource,
  type WaterAlert,
  type WaterReading,
} from '../utils/waterLogic';

export interface ToastNotice {
  id: string;
  title: string;
  message: string;
  tone: 'info' | 'warning' | 'alert' | 'success';
}

const STORAGE_KEY = 'aviaqua_local_workspace_v1';
const THEME_KEY = 'aviaqua_theme_dark';

interface LocalWorkspaceData {
  sections: FarmSection[];
  species: BirdSpecies[];
  readings: WaterReading[];
  alerts: WaterAlert[];
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '-');
}

function loadLocalWorkspace(): LocalWorkspaceData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalWorkspaceData>;
      if (Array.isArray(parsed.sections) && Array.isArray(parsed.species)) {
        return {
          sections: parsed.sections,
          species: parsed.species,
          readings: Array.isArray(parsed.readings) ? parsed.readings : [],
          alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
        };
      }
    }
  } catch {
    // Fallback to initial seed
  }

  const now = Date.now();
  const initialSections = createInitialSections(now);
  const initialReadings: WaterReading[] = [];

  initialSections.forEach((sec, idx) => {
    for (let step = 5; step >= 0; step--) {
      const prev = initialReadings[initialReadings.length - 1];
      const gen = generateSimulatedReading(prev, idx + step);
      initialReadings.push({
        id: makeId('read'),
        sectionId: sec.id,
        ph: gen.ph,
        tds: gen.tds,
        temperature: gen.temperature,
        timestamp: new Date(now - step * 300000).toISOString(),
        source: 'simulated',
      });
    }
  });

  return {
    sections: initialSections,
    species: SEED_SPECIES,
    readings: initialReadings,
    alerts: [],
  };
}

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

export function useAviAquaStore() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [firestoreOnline, setFirestoreOnline] = useState<boolean>(true);

  const [localData, setLocalData] = useState<LocalWorkspaceData>(() => loadLocalWorkspace());
  const [cloudSections, setCloudSections] = useState<FarmSection[]>([]);
  const [cloudSpecies, setCloudSpecies] = useState<BirdSpecies[]>([]);
  const [cloudReadings, setCloudReadings] = useState<WaterReading[]>([]);
  const [cloudAlerts, setCloudAlerts] = useState<WaterAlert[]>([]);
  const [cloudSeededForUid, setCloudSeededForUid] = useState<string | null>(null);

  const [simulationMode, setSimulationMode] = useState<boolean>(true);
  const [serialConnected, setSerialConnected] = useState<boolean>(false);
  const [serialTargetSectionId, setSerialTargetSectionId] = useState<string>('section-a');
  const [serialStatusText, setSerialStatusText] = useState<string>('USB Arduino disconnected');
  const [buzzerEnabled, setBuzzerEnabled] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const serialPortRef = useRef<{ close: () => Promise<void> } | null>(null);
  const serialReaderRef = useRef<ReadableStreamDefaultReader<string> | null>(null);
  const alertCooldownRef = useRef<Map<string, number>>(new Map());

  const isCloudMode = Boolean(user);
  const sections = isCloudMode ? cloudSections : localData.sections;
  const species = isCloudMode ? cloudSpecies : localData.species;
  const readings = isCloudMode ? cloudReadings : localData.readings;
  const alerts = isCloudMode ? cloudAlerts : localData.alerts;

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(THEME_KEY, String(darkMode));
    } catch {
      // Ignore storage failures
    }
  }, [darkMode]);

  // Persist local workspace when not signed into cloud
  useEffect(() => {
    if (!isCloudMode) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(localData));
      } catch {
        // Ignore storage quota issues
      }
    }
  }, [localData, isCloudMode]);

  // Keep valid serial target section
  useEffect(() => {
    if (sections.length > 0 && !sections.some((s) => s.id === serialTargetSectionId)) {
      setSerialTargetSectionId(sections[0].id);
    }
  }, [sections, serialTargetSectionId]);

  // Startup connection check & Auth listener
  useEffect(() => {
    testFirestoreConnection().then((ok) => setFirestoreOnline(ok));
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const pushToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    const id = makeId('toast');
    setToasts((prev) => [{ ...notice, id }, ...prev].slice(0, 2));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const playBuzzerBeep = useCallback(() => {
    if (!buzzerEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.19);
    } catch {
      // Ignore audio autoplay block
    }
  }, [buzzerEnabled]);

  // Seed initial species + demo sections in Firestore for newly signed-in user
  const seedCloudIfEmpty = useCallback(async (uid: string, existingSpeciesCount: number) => {
    if (existingSpeciesCount > 0 || cloudSeededForUid === uid) return;
    setCloudSeededForUid(uid);
    try {
      const batch = writeBatch(db);
      for (const sp of SEED_SPECIES) {
        const spId = `${sp.id}-${uid.slice(0, 8)}`;
        batch.set(doc(db, 'species', spId), {
          id: spId,
          ownerId: uid,
          name: sp.name,
          idealPhMin: null,
          idealPhMax: null,
          idealTdsMin: null,
          idealTdsMax: null,
          idealTempMin: null,
          idealTempMax: null,
          notes: '',
          verified: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const secAId = `section-a-${uid.slice(0, 8)}`;
      const secBId = `section-b-${uid.slice(0, 8)}`;
      batch.set(doc(db, 'sections', secAId), {
        id: secAId,
        ownerId: uid,
        name: 'Section A',
        birdSpecies: 'Chicken',
        birdCount: 120,
        waterChangedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'sections', secBId), {
        id: secBId,
        ownerId: uid,
        name: 'Section B',
        birdSpecies: 'Duck',
        birdCount: 40,
        waterChangedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'species/sections-seed');
    }
  }, [cloudSeededForUid]);

  // Attach Firestore real-time listeners when authenticated
  useEffect(() => {
    if (!authReady || !user) {
      setCloudSections([]);
      setCloudSpecies([]);
      setCloudReadings([]);
      setCloudAlerts([]);
      return;
    }

    const uid = user.uid;

    const unsubSections = onSnapshot(
      query(collection(db, 'sections'), where('ownerId', '==', uid)),
      (snap) => {
        const list: FarmSection[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            name: String(data.name ?? 'Section'),
            birdSpecies: String(data.birdSpecies ?? 'Chicken'),
            birdCount: Number(data.birdCount ?? 1),
            waterChangedAt: tsToIso(data.waterChangedAt),
          };
        });
        list.sort((a, b) => a.name.localeCompare(b.name));
        setCloudSections(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'sections')
    );

    const unsubSpecies = onSnapshot(
      query(collection(db, 'species'), where('ownerId', '==', uid)),
      (snap) => {
        if (snap.empty) {
          seedCloudIfEmpty(uid, 0);
        }
        const list: BirdSpecies[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            name: String(data.name ?? ''),
            idealPhMin: typeof data.idealPhMin === 'number' ? data.idealPhMin : null,
            idealPhMax: typeof data.idealPhMax === 'number' ? data.idealPhMax : null,
            idealTdsMin: typeof data.idealTdsMin === 'number' ? data.idealTdsMin : null,
            idealTdsMax: typeof data.idealTdsMax === 'number' ? data.idealTdsMax : null,
            idealTempMin: typeof data.idealTempMin === 'number' ? data.idealTempMin : null,
            idealTempMax: typeof data.idealTempMax === 'number' ? data.idealTempMax : null,
            notes: String(data.notes ?? ''),
            verified: Boolean(data.verified),
          };
        });
        list.sort((a, b) => a.name.localeCompare(b.name));
        setCloudSpecies(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'species')
    );

    const unsubReadings = onSnapshot(
      query(
        collection(db, 'readings'),
        where('ownerId', '==', uid),
        orderBy('timestamp', 'desc'),
        limit(120)
      ),
      (snap) => {
        const list: WaterReading[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            sectionId: String(data.sectionId ?? ''),
            ph: Number(data.ph ?? 7),
            tds: Number(data.tds ?? 0),
            temperature: Number(data.temperature ?? 25),
            timestamp: tsToIso(data.timestamp),
            source: data.source === 'sensor' ? 'sensor' : 'simulated',
          };
        });
        setCloudReadings(list.reverse());
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'readings')
    );

    const unsubAlerts = onSnapshot(
      query(
        collection(db, 'alerts'),
        where('ownerId', '==', uid),
        orderBy('timestamp', 'desc'),
        limit(100)
      ),
      (snap) => {
        const list: WaterAlert[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            sectionId: String(data.sectionId ?? ''),
            parameter: data.parameter === 'TDS' || data.parameter === 'Temperature' ? data.parameter : 'pH',
            value: Number(data.value ?? 0),
            message: String(data.message ?? ''),
            timestamp: tsToIso(data.timestamp),
            resolved: Boolean(data.resolved),
          };
        });
        setCloudAlerts(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'alerts')
    );

    return () => {
      unsubSections();
      unsubSpecies();
      unsubReadings();
      unsubAlerts();
    };
  }, [authReady, user, seedCloudIfEmpty]);

  const recordReading = useCallback(
    async (
      sectionId: string,
      values: { ph: number; tds: number; temperature: number },
      source: ReadingSource
    ) => {
      const targetSection = sections.find((s) => s.id === sectionId);
      if (!targetSection) return;

      const readingId = makeId('read');
      const nowIso = new Date().toISOString();
      const newReading: WaterReading = {
        id: readingId,
        sectionId,
        ph: values.ph,
        tds: values.tds,
        temperature: values.temperature,
        timestamp: nowIso,
        source,
      };

      const targetSpecies = species.find(
        (sp) => sp.name.toLowerCase() === targetSection.birdSpecies.toLowerCase()
      );
      const evaluation = evaluateSectionStatus(newReading, targetSpecies);

      const nowMs = Date.now();
      const newAlerts: WaterAlert[] = [];
      for (const breach of evaluation.breachedParams) {
        const cooldownKey = `${sectionId}:${breach.parameter}`;
        const lastAlertAt = alertCooldownRef.current.get(cooldownKey) ?? 0;
        if (nowMs - lastAlertAt >= 20000) {
          alertCooldownRef.current.set(cooldownKey, nowMs);
          newAlerts.push({
            id: makeId('alert'),
            sectionId,
            parameter: breach.parameter,
            value: breach.value,
            message: `${targetSection.name}: ${breach.message}`,
            timestamp: nowIso,
            resolved: false,
          });
        }
      }

      if (newAlerts.length > 0) {
        playBuzzerBeep();
        pushToast({
          title: `Water alert in ${targetSection.name}`,
          message: newAlerts[0].message,
          tone: 'alert',
        });
      }

      if (user) {
        try {
          await setDoc(doc(db, 'readings', readingId), {
            id: readingId,
            ownerId: user.uid,
            sectionId,
            ph: newReading.ph,
            tds: newReading.tds,
            temperature: newReading.temperature,
            timestamp: serverTimestamp(),
            source,
          });
          for (const al of newAlerts) {
            await setDoc(doc(db, 'alerts', al.id), {
              id: al.id,
              ownerId: user.uid,
              sectionId: al.sectionId,
              parameter: al.parameter,
              value: al.value,
              message: al.message.slice(0, 240),
              timestamp: serverTimestamp(),
              resolved: false,
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'readings');
        }
      } else {
        setLocalData((prev) => ({
          ...prev,
          readings: [...prev.readings.slice(-149), newReading],
          alerts: [...newAlerts, ...prev.alerts].slice(0, 120),
        }));
      }
    },
    [sections, species, user, playBuzzerBeep, pushToast]
  );

  // Simulation Mode loop (every 4.5s)
  useEffect(() => {
    if (!simulationMode || sections.length === 0) return;
    const timer = setInterval(() => {
      sections.forEach((sec, index) => {
        const latestForSection = [...readings]
          .reverse()
          .find((r) => r.sectionId === sec.id);
        const nextValues = generateSimulatedReading(latestForSection, index);
        void recordReading(sec.id, nextValues, 'simulated');
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [simulationMode, sections, readings, recordReading]);

  // Section CRUD
  const addSection = useCallback(
    async (input: { name: string; birdSpecies: string; birdCount: number }) => {
      const id = makeId('sec');
      const nowIso = new Date().toISOString();
      if (user) {
        try {
          await setDoc(doc(db, 'sections', id), {
            id,
            ownerId: user.uid,
            name: input.name.trim().slice(0, 64),
            birdSpecies: input.birdSpecies.trim().slice(0, 64),
            birdCount: Math.max(1, Math.min(100000, Math.round(input.birdCount))),
            waterChangedAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `sections/${id}`);
        }
      } else {
        setLocalData((prev) => {
          const gen = generateSimulatedReading(null, prev.sections.length);
          const initialRead: WaterReading = {
            id: makeId('read'),
            sectionId: id,
            ...gen,
            timestamp: nowIso,
            source: 'simulated',
          };
          return {
            ...prev,
            sections: [
              ...prev.sections,
              {
                id,
                name: input.name.trim(),
                birdSpecies: input.birdSpecies,
                birdCount: Math.max(1, Math.round(input.birdCount)),
                waterChangedAt: nowIso,
              },
            ],
            readings: [...prev.readings, initialRead],
          };
        });
      }
      pushToast({
        title: 'Section added',
        message: `${input.name.trim()} (${input.birdSpecies}) is now being monitored.`,
        tone: 'success',
      });
    },
    [user, pushToast]
  );

  const updateSection = useCallback(
    async (id: string, input: { name: string; birdSpecies: string; birdCount: number }) => {
      if (user) {
        try {
          await updateDoc(doc(db, 'sections', id), {
            name: input.name.trim().slice(0, 64),
            birdSpecies: input.birdSpecies.trim().slice(0, 64),
            birdCount: Math.max(1, Math.min(100000, Math.round(input.birdCount))),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `sections/${id}`);
        }
      } else {
        setLocalData((prev) => ({
          ...prev,
          sections: prev.sections.map((s) =>
            s.id === id
              ? {
                  ...s,
                  name: input.name.trim(),
                  birdSpecies: input.birdSpecies,
                  birdCount: Math.max(1, Math.round(input.birdCount)),
                }
              : s
          ),
        }));
      }
      pushToast({
        title: 'Section updated',
        message: `Saved changes to ${input.name.trim()}.`,
        tone: 'info',
      });
    },
    [user, pushToast]
  );

  const deleteSection = useCallback(
    async (id: string) => {
      if (user) {
        try {
          await deleteDoc(doc(db, 'sections', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `sections/${id}`);
        }
      } else {
        setLocalData((prev) => ({
          ...prev,
          sections: prev.sections.filter((s) => s.id !== id),
          readings: prev.readings.filter((r) => r.sectionId !== id),
          alerts: prev.alerts.filter((a) => a.sectionId !== id),
        }));
      }
      pushToast({
        title: 'Section removed',
        message: 'Section and its dashboard card were removed.',
        tone: 'info',
      });
    },
    [user, pushToast]
  );

  const markWaterChanged = useCallback(
    async (id: string) => {
      const target = sections.find((s) => s.id === id);
      const nowIso = new Date().toISOString();
      if (user) {
        try {
          await updateDoc(doc(db, 'sections', id), {
            waterChangedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `sections/${id}`);
        }
      } else {
        setLocalData((prev) => ({
          ...prev,
          sections: prev.sections.map((s) =>
            s.id === id ? { ...s, waterChangedAt: nowIso } : s
          ),
        }));
      }
      pushToast({
        title: 'Water change logged',
        message: `Timer reset for ${target?.name ?? 'section'}.`,
        tone: 'success',
      });
    },
    [sections, user, pushToast]
  );

  const saveSpecies = useCallback(
    async (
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
    ) => {
      if (user) {
        try {
          await updateDoc(doc(db, 'species', id), {
            idealPhMin: ranges.idealPhMin,
            idealPhMax: ranges.idealPhMax,
            idealTdsMin: ranges.idealTdsMin,
            idealTdsMax: ranges.idealTdsMax,
            idealTempMin: ranges.idealTempMin,
            idealTempMax: ranges.idealTempMax,
            notes: ranges.notes.slice(0, 500),
            verified: true,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `species/${id}`);
        }
      } else {
        setLocalData((prev) => ({
          ...prev,
          species: prev.species.map((sp) =>
            sp.id === id
              ? {
                  ...sp,
                  ...ranges,
                  verified: true,
                }
              : sp
          ),
        }));
      }
      pushToast({
        title: 'Species ranges saved',
        message: 'Verified ranges saved. Alerts are now enabled for sections using this bird.',
        tone: 'success',
      });
    },
    [user, pushToast]
  );

  const resolveAlert = useCallback(
    async (alertId: string) => {
      if (user) {
        try {
          await updateDoc(doc(db, 'alerts', alertId), {
            resolved: true,
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `alerts/${alertId}`);
        }
      } else {
        setLocalData((prev) => ({
          ...prev,
          alerts: prev.alerts.map((a) => (a.id === alertId ? { ...a, resolved: true } : a)),
        }));
      }
    },
    [user]
  );

  // Web Serial API connection ("pH,TDS,Temp")
  const disconnectSerial = useCallback(async () => {
    try {
      if (serialReaderRef.current) {
        await serialReaderRef.current.cancel();
        serialReaderRef.current = null;
      }
      if (serialPortRef.current) {
        await serialPortRef.current.close();
        serialPortRef.current = null;
      }
    } catch {
      // Ignore cleanup errors
    } finally {
      setSerialConnected(false);
      setSerialStatusText('USB Arduino disconnected');
    }
  }, []);

  const connectSerial = useCallback(async () => {
    const nav = navigator as unknown as {
      serial?: {
        requestPort: () => Promise<{
          open: (opts: { baudRate: number }) => Promise<void>;
          close: () => Promise<void>;
          readable: ReadableStream<Uint8Array> | null;
        }>;
      };
    };

    if (!nav.serial) {
      setSerialStatusText('Web Serial requires Chrome/Edge on desktop over HTTPS or localhost.');
      pushToast({
        title: 'Web Serial not available here',
        message: 'Use Chrome or Edge on desktop with an Arduino Uno over USB, or test using the Serial Line Tester.',
        tone: 'warning',
      });
      return;
    }

    try {
      const port = await nav.serial.requestPort();
      await port.open({ baudRate: 9600 });
      serialPortRef.current = port;
      setSerialConnected(true);
      setSimulationMode(false);
      setSerialStatusText('Live USB connected @ 9600 baud');

      pushToast({
        title: 'Arduino connected',
        message: 'Reading live pH,TDS,Temp serial lines. Simulation mode paused.',
        tone: 'success',
      });

      if (!port.readable) return;
      const decoder = new TextDecoderStream();
      void port.readable.pipeTo(decoder.writable as unknown as WritableStream<Uint8Array>);
      const reader = decoder.readable.getReader();
      serialReaderRef.current = reader;

      let buffer = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          buffer += value;
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            const parsed = parseSerialReadingLine(line);
            if (parsed) {
              await recordReading(serialTargetSectionId, parsed, 'sensor');
            }
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Serial connection failed';
      setSerialConnected(false);
      setSerialStatusText(msg);
    }
  }, [pushToast, recordReading, serialTargetSectionId]);

  const injectSerialLine = useCallback(
    async (line: string, targetSectionId?: string) => {
      const parsed = parseSerialReadingLine(line);
      if (!parsed) {
        pushToast({
          title: 'Invalid serial format',
          message: 'Expected format: pH,TDS,Temp (for example 7.1,320,26.5).',
          tone: 'warning',
        });
        return false;
      }
      const secId = targetSectionId || serialTargetSectionId;
      setSimulationMode(false);
      await recordReading(secId, parsed, 'sensor');
      pushToast({
        title: 'Sensor line recorded',
        message: `Saved sensor reading: pH ${parsed.ph}, TDS ${parsed.tds} ppm, ${parsed.temperature}°C`,
        tone: 'success',
      });
      return true;
    },
    [pushToast, recordReading, serialTargetSectionId]
  );

  const handleGoogleSignIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGooglePopup();
      pushToast({
        title: 'Signed in with Google',
        message: 'Your farm sections, species ranges, and alerts are synced to Firestore.',
        tone: 'success',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
    }
  }, [pushToast]);

  const handleGuestSignIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInGuestSession();
      pushToast({
        title: 'Anonymous cloud session active',
        message: 'Data is now persisting to Firestore.',
        tone: 'success',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Anonymous auth is not enabled in Firebase console. Use Google Sign-In instead.';
      setAuthError(msg);
    }
  }, [pushToast]);

  const handleSignOut = useCallback(async () => {
    await signOutAccount();
    pushToast({
      title: 'Signed out',
      message: 'Switched back to local browser workspace.',
      tone: 'info',
    });
  }, [pushToast]);

  // Derived latest reading & status per section
  const latestReadingsMap = useMemo(() => {
    const map = new Map<string, WaterReading>();
    for (const r of readings) {
      const prev = map.get(r.sectionId);
      if (!prev || r.timestamp >= prev.timestamp) {
        map.set(r.sectionId, r);
      }
    }
    return map;
  }, [readings]);

  const sectionEvaluationsMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof evaluateSectionStatus>>();
    for (const sec of sections) {
      const latest = latestReadingsMap.get(sec.id);
      const sp = species.find(
        (item) => item.name.toLowerCase() === sec.birdSpecies.toLowerCase()
      );
      map.set(sec.id, evaluateSectionStatus(latest, sp));
    }
    return map;
  }, [sections, species, latestReadingsMap]);

  const activeAlertsCount = useMemo(
    () => alerts.filter((a) => !a.resolved).length,
    [alerts]
  );

  const anySectionInAlert = useMemo(() => {
    for (const ev of sectionEvaluationsMap.values()) {
      if (ev.overall === 'alert') return true;
    }
    return false;
  }, [sectionEvaluationsMap]);

  return {
    darkMode,
    setDarkMode,
    user,
    authReady,
    authError,
    firestoreOnline,
    isCloudMode,
    handleGoogleSignIn,
    handleGuestSignIn,
    handleSignOut,
    sections,
    species,
    readings,
    alerts,
    latestReadingsMap,
    sectionEvaluationsMap,
    activeAlertsCount,
    anySectionInAlert,
    simulationMode,
    setSimulationMode,
    serialConnected,
    serialTargetSectionId,
    setSerialTargetSectionId,
    serialStatusText,
    connectSerial,
    disconnectSerial,
    injectSerialLine,
    buzzerEnabled,
    setBuzzerEnabled,
    toasts,
    dismissToast,
    addSection,
    updateSection,
    deleteSection,
    markWaterChanged,
    saveSpecies,
    resolveAlert,
  };
}
