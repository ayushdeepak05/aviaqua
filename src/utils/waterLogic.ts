export type ReadingSource = 'simulated' | 'sensor';
export type ParameterName = 'pH' | 'TDS' | 'Temperature';
export type ParameterStatus = 'unconfigured' | 'normal' | 'warning' | 'alert';
export type LanguageCode = 'en' | 'hi' | 'kn';

export interface BirdSpecies {
  id: string;
  name: string;
  idealPhMin: number | null;
  idealPhMax: number | null;
  idealTdsMin: number | null;
  idealTdsMax: number | null;
  idealTempMin: number | null;
  idealTempMax: number | null;
  notes: string;
  verified: boolean;
}

export interface FarmSection {
  id: string;
  name: string;
  birdSpecies: string;
  birdCount: number;
  waterChangedAt: string; // ISO string
}

export interface WaterReading {
  id: string;
  sectionId: string;
  ph: number;
  tds: number;
  temperature: number;
  timestamp: string; // ISO string
  source: ReadingSource;
}

export interface WaterAlert {
  id: string;
  sectionId: string;
  parameter: ParameterName;
  value: number;
  message: string;
  timestamp: string; // ISO string
  resolved: boolean;
}

export interface BreachedParameter {
  parameter: ParameterName;
  value: number;
  message: string;
}

export interface SectionEvaluation {
  overall: ParameterStatus;
  ph: ParameterStatus;
  tds: ParameterStatus;
  temperature: ParameterStatus;
  breachedParams: BreachedParameter[];
}

export interface ThreatItem {
  id: string;
  title: string;
  level: 'low' | 'moderate' | 'elevated';
  explanation: string;
}

export interface ThreatAssessment {
  overallLevel: 'low' | 'moderate' | 'elevated';
  summary: string;
  items: ThreatItem[];
}

export const SEED_SPECIES: BirdSpecies[] = [
  {
    id: 'chicken',
    name: 'Chicken',
    idealPhMin: null,
    idealPhMax: null,
    idealTdsMin: null,
    idealTdsMax: null,
    idealTempMin: null,
    idealTempMax: null,
    notes: '',
    verified: false,
  },
  {
    id: 'duck',
    name: 'Duck',
    idealPhMin: null,
    idealPhMax: null,
    idealTdsMin: null,
    idealTdsMax: null,
    idealTempMin: null,
    idealTempMax: null,
    notes: '',
    verified: false,
  },
  {
    id: 'quail',
    name: 'Quail',
    idealPhMin: null,
    idealPhMax: null,
    idealTdsMin: null,
    idealTdsMax: null,
    idealTempMin: null,
    idealTempMax: null,
    notes: '',
    verified: false,
  },
  {
    id: 'pigeon',
    name: 'Pigeon',
    idealPhMin: null,
    idealPhMax: null,
    idealTdsMin: null,
    idealTdsMax: null,
    idealTempMin: null,
    idealTempMax: null,
    notes: '',
    verified: false,
  },
  {
    id: 'parrot',
    name: 'Parrot',
    idealPhMin: null,
    idealPhMax: null,
    idealTdsMin: null,
    idealTdsMax: null,
    idealTempMin: null,
    idealTempMax: null,
    notes: '',
    verified: false,
  },
  {
    id: 'budgerigar',
    name: 'Budgerigar',
    idealPhMin: null,
    idealPhMax: null,
    idealTdsMin: null,
    idealTdsMax: null,
    idealTempMin: null,
    idealTempMax: null,
    notes: '',
    verified: false,
  },
  {
    id: 'turkey',
    name: 'Turkey',
    idealPhMin: null,
    idealPhMax: null,
    idealTdsMin: null,
    idealTdsMax: null,
    idealTempMin: null,
    idealTempMax: null,
    notes: '',
    verified: false,
  },
];

export function createInitialSections(nowMs: number = Date.now()): FarmSection[] {
  return [
    {
      id: 'section-a',
      name: 'Section A',
      birdSpecies: 'Chicken',
      birdCount: 120,
      waterChangedAt: new Date(nowMs - 4 * 3600 * 1000).toISOString(),
    },
    {
      id: 'section-b',
      name: 'Section B',
      birdSpecies: 'Duck',
      birdCount: 40,
      waterChangedAt: new Date(nowMs - 14 * 3600 * 1000).toISOString(),
    },
  ];
}

export function hasCompleteRanges(species: BirdSpecies | undefined | null): boolean {
  if (!species) return false;
  const vals = [
    species.idealPhMin,
    species.idealPhMax,
    species.idealTdsMin,
    species.idealTdsMax,
    species.idealTempMin,
    species.idealTempMax,
  ];
  if (vals.some((v) => typeof v !== 'number' || !Number.isFinite(v))) {
    return false;
  }
  return (
    (species.idealPhMin as number) <= (species.idealPhMax as number) &&
    (species.idealTdsMin as number) <= (species.idealTdsMax as number) &&
    (species.idealTempMin as number) <= (species.idealTempMax as number)
  );
}

export function evaluateParameterStatus(
  value: number,
  min: number | null,
  max: number | null
): ParameterStatus {
  if (min === null || max === null || !Number.isFinite(min) || !Number.isFinite(max)) {
    return 'unconfigured';
  }
  if (value < min || value > max) {
    return 'alert';
  }
  const span = max - min;
  if (span > 0) {
    const margin = span * 0.12;
    if (value <= min + margin || value >= max - margin) {
      return 'warning';
    }
  }
  return 'normal';
}

export function evaluateSectionStatus(
  reading: WaterReading | undefined | null,
  species: BirdSpecies | undefined | null
): SectionEvaluation {
  if (!reading || !species || !species.verified || !hasCompleteRanges(species)) {
    return {
      overall: 'unconfigured',
      ph: 'unconfigured',
      tds: 'unconfigured',
      temperature: 'unconfigured',
      breachedParams: [],
    };
  }

  const phStatus = evaluateParameterStatus(reading.ph, species.idealPhMin, species.idealPhMax);
  const tdsStatus = evaluateParameterStatus(reading.tds, species.idealTdsMin, species.idealTdsMax);
  const tempStatus = evaluateParameterStatus(
    reading.temperature,
    species.idealTempMin,
    species.idealTempMax
  );

  const breachedParams: BreachedParameter[] = [];
  if (phStatus === 'alert') {
    breachedParams.push({
      parameter: 'pH',
      value: reading.ph,
      message: `pH ${reading.ph.toFixed(2)} is outside ${species.idealPhMin}–${species.idealPhMax} for ${species.name}`,
    });
  }
  if (tdsStatus === 'alert') {
    breachedParams.push({
      parameter: 'TDS',
      value: reading.tds,
      message: `TDS ${Math.round(reading.tds)} ppm is outside ${species.idealTdsMin}–${species.idealTdsMax} ppm for ${species.name}`,
    });
  }
  if (tempStatus === 'alert') {
    breachedParams.push({
      parameter: 'Temperature',
      value: reading.temperature,
      message: `Temp ${reading.temperature.toFixed(1)}°C is outside ${species.idealTempMin}–${species.idealTempMax}°C for ${species.name}`,
    });
  }

  const statuses = [phStatus, tdsStatus, tempStatus];
  let overall: ParameterStatus = 'normal';
  if (statuses.includes('alert')) {
    overall = 'alert';
  } else if (statuses.includes('warning')) {
    overall = 'warning';
  }

  return {
    overall,
    ph: phStatus,
    tds: tdsStatus,
    temperature: tempStatus,
    breachedParams,
  };
}

export function parseSerialReadingLine(
  line: string
): { ph: number; tds: number; temperature: number } | null {
  const cleaned = line.trim();
  if (!cleaned) return null;
  const parts = cleaned.split(',').map((p) => p.trim());
  if (parts.length !== 3 || parts.some((p) => p === '')) {
    return null;
  }

  const ph = Number(parts[0]);
  const tds = Number(parts[1]);
  const temperature = Number(parts[2]);

  if (!Number.isFinite(ph) || !Number.isFinite(tds) || !Number.isFinite(temperature)) {
    return null;
  }

  if (ph < 0 || ph > 14) return null;
  if (tds < 0 || tds > 10000) return null;
  if (temperature < -10 || temperature > 80) return null;

  return {
    ph: Number(ph.toFixed(2)),
    tds: Math.round(tds),
    temperature: Number(temperature.toFixed(1)),
  };
}

export function generateSimulatedReading(
  previous?: Pick<WaterReading, 'ph' | 'tds' | 'temperature'> | null,
  seedOffset = 0
): { ph: number; tds: number; temperature: number } {
  const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  const jitter = (scale: number) => (Math.random() - 0.48) * scale;

  const basePh = previous?.ph ?? 7.1 + (seedOffset % 3) * 0.25;
  const baseTds = previous?.tds ?? 310 + (seedOffset % 3) * 85;
  const baseTemp = previous?.temperature ?? 25.5 + (seedOffset % 3) * 1.4;

  const ph = Number(clamp(basePh + jitter(0.35), 5.6, 8.8).toFixed(2));
  const tds = Math.round(clamp(baseTds + jitter(55), 110, 920));
  const temperature = Number(clamp(baseTemp + jitter(1.2), 17.5, 34.5).toFixed(1));

  return { ph, tds, temperature };
}

export function getHoursSince(isoTimestamp: string, nowMs: number = Date.now()): number {
  const parsed = Date.parse(isoTimestamp);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, (nowMs - parsed) / 3600000);
}

export function formatDurationSince(isoTimestamp: string, nowMs: number = Date.now()): string {
  const totalMinutes = Math.max(0, Math.floor((nowMs - Date.parse(isoTimestamp)) / 60000));
  if (!Number.isFinite(totalMinutes)) return 'Unknown';
  if (totalMinutes < 1) return 'Just now';
  if (totalMinutes < 60) return `${totalMinutes}m ago`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours < 24) return mins > 0 ? `${hours}h ${mins}m ago` : `${hours}h ago`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h ago` : `${days}d ago`;
}

export function assessStaleWaterThreats(
  hoursSinceWaterChange: number,
  reading?: Pick<WaterReading, 'ph' | 'tds' | 'temperature'> | null
): ThreatAssessment {
  const warmWater = reading ? reading.temperature >= 29 : false;
  const highTds = reading ? reading.tds >= 500 : false;
  const shiftedPh = reading ? reading.ph < 6.2 || reading.ph > 8.2 : false;

  let overallLevel: 'low' | 'moderate' | 'elevated' = 'low';
  if (hoursSinceWaterChange >= 18 || (hoursSinceWaterChange >= 10 && warmWater)) {
    overallLevel = 'elevated';
  } else if (hoursSinceWaterChange >= 6 || warmWater || highTds || shiftedPh) {
    overallLevel = 'moderate';
  }

  const timeLevel: 'low' | 'moderate' | 'elevated' =
    hoursSinceWaterChange >= 18 ? 'elevated' : hoursSinceWaterChange >= 6 ? 'moderate' : 'low';
  const heatLevel: 'low' | 'moderate' | 'elevated' =
    reading && reading.temperature >= 30
      ? 'elevated'
      : warmWater || hoursSinceWaterChange >= 12
        ? 'moderate'
        : 'low';
  const solidsLevel: 'low' | 'moderate' | 'elevated' =
    highTds && hoursSinceWaterChange >= 12
      ? 'elevated'
      : highTds || hoursSinceWaterChange >= 8
        ? 'moderate'
        : 'low';

  const summary =
    overallLevel === 'elevated'
      ? `Water has stood for ${hoursSinceWaterChange.toFixed(1)}h${warmWater ? ' and is warm' : ''}. General guidance favors refreshing drinkers and scrubbing surfaces.`
      : overallLevel === 'moderate'
        ? `Water age (${hoursSinceWaterChange.toFixed(1)}h) or sensor levels suggest watching drinker cleanliness closely.`
        : `Water was changed ${hoursSinceWaterChange.toFixed(1)}h ago. Routine visual checks remain essential.`;

  return {
    overallLevel,
    summary,
    items: [
      {
        id: 'algae-biofilm',
        title: 'Algae & biofilm growth',
        level: hoursSinceWaterChange >= 16 || (warmWater && hoursSinceWaterChange >= 8) ? 'elevated' : timeLevel,
        explanation:
          'Standing water exposed to daylight and warmth lets slimy biofilm and green algae coat trough walls, which sensors cannot directly measure.',
      },
      {
        id: 'bacterial-growth',
        title: 'Bacterial growth',
        level: warmWater && hoursSinceWaterChange >= 10 ? 'elevated' : timeLevel,
        explanation:
          'Warmth and organic debris accelerate microbial multiplication over hours. pH/TDS probes only show indirect shifts and cannot detect bacteria.',
      },
      {
        id: 'mosquito-breeding',
        title: 'Mosquito breeding',
        level: hoursSinceWaterChange >= 24 ? 'elevated' : hoursSinceWaterChange >= 12 ? 'moderate' : 'low',
        explanation:
          'Open troughs left undisturbed for long stretches can attract mosquitoes and other insects around the shed.',
      },
      {
        id: 'dirt-droppings',
        title: 'Dirt & droppings buildup',
        level: solidsLevel,
        explanation:
          'Feed dust, litter, and bird droppings raise dissolved solids (TDS) and cloud water even when pH appears normal.',
      },
      {
        id: 'heat-warming',
        title: 'Heat making water warm',
        level: heatLevel,
        explanation:
          reading
            ? `Current reading is ${reading.temperature.toFixed(1)}°C. Sunlit pipes or warm air reduce bird water intake and speed up spoilage.`
            : 'Ambient shed heat can warm stagnant drinker water, discouraging drinking and speeding spoilage.',
      },
    ],
  };
}

export interface SpeciesValidationResult {
  valid: boolean;
  error?: string;
  parsed?: {
    idealPhMin: number;
    idealPhMax: number;
    idealTdsMin: number;
    idealTdsMax: number;
    idealTempMin: number;
    idealTempMax: number;
    notes: string;
  };
}

export function validateSpeciesInput(input: {
  idealPhMin: string;
  idealPhMax: string;
  idealTdsMin: string;
  idealTdsMax: string;
  idealTempMin: string;
  idealTempMax: string;
  notes: string;
}): SpeciesValidationResult {
  const phMin = Number(input.idealPhMin);
  const phMax = Number(input.idealPhMax);
  const tdsMin = Number(input.idealTdsMin);
  const tdsMax = Number(input.idealTdsMax);
  const tempMin = Number(input.idealTempMin);
  const tempMax = Number(input.idealTempMax);
  const notes = input.notes.trim();

  const nums = [phMin, phMax, tdsMin, tdsMax, tempMin, tempMax];
  if (
    [
      input.idealPhMin,
      input.idealPhMax,
      input.idealTdsMin,
      input.idealTdsMax,
      input.idealTempMin,
      input.idealTempMax,
    ].some((raw) => raw.trim() === '') ||
    nums.some((n) => !Number.isFinite(n))
  ) {
    return { valid: false, error: 'Enter numeric values for all six range fields.' };
  }

  if (phMin < 0 || phMax > 14 || phMin > phMax) {
    return { valid: false, error: 'pH range must stay between 0 and 14 with Min ≤ Max.' };
  }
  if (tdsMin < 0 || tdsMax > 10000 || tdsMin > tdsMax) {
    return { valid: false, error: 'TDS range must stay between 0 and 10,000 ppm with Min ≤ Max.' };
  }
  if (tempMin < -10 || tempMax > 80 || tempMin > tempMax) {
    return { valid: false, error: 'Temperature range must stay between -10°C and 80°C with Min ≤ Max.' };
  }
  if (notes.length < 3) {
    return {
      valid: false,
      error: 'Add a short source note (e.g., vet guide or poultry handbook) before marking verified.',
    };
  }

  return {
    valid: true,
    parsed: {
      idealPhMin: phMin,
      idealPhMax: phMax,
      idealTdsMin: tdsMin,
      idealTdsMax: tdsMax,
      idealTempMin: tempMin,
      idealTempMax: tempMax,
      notes,
    },
  };
}
