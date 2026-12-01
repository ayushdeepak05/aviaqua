import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_SPECIES,
  assessStaleWaterThreats,
  evaluateParameterStatus,
  evaluateSectionStatus,
  formatDurationSince,
  hasCompleteRanges,
  parseSerialReadingLine,
  validateSpeciesInput,
  type BirdSpecies,
  type WaterReading,
} from './waterLogic';

test('seeded species contain all 7 expected birds with empty unverified ranges', () => {
  const names = SEED_SPECIES.map((s) => s.name);
  assert.deepEqual(names, [
    'Chicken',
    'Duck',
    'Quail',
    'Pigeon',
    'Parrot',
    'Budgerigar',
    'Turkey',
  ]);
  for (const sp of SEED_SPECIES) {
    assert.equal(sp.verified, false);
    assert.equal(sp.idealPhMin, null);
    assert.equal(sp.idealPhMax, null);
    assert.equal(sp.idealTdsMin, null);
    assert.equal(sp.idealTdsMax, null);
    assert.equal(sp.idealTempMin, null);
    assert.equal(sp.idealTempMax, null);
    assert.equal(hasCompleteRanges(sp), false);
  }
});

test('parseSerialReadingLine parses valid pH,TDS,Temp lines and rejects malformed input', () => {
  assert.deepEqual(parseSerialReadingLine('7.1,320,26.5\r\n'), {
    ph: 7.1,
    tds: 320,
    temperature: 26.5,
  });
  assert.deepEqual(parseSerialReadingLine(' 6.85 , 410.4 , 24.2 '), {
    ph: 6.85,
    tds: 410,
    temperature: 24.2,
  });
  assert.equal(parseSerialReadingLine('7.1,320'), null);
  assert.equal(parseSerialReadingLine('abc,320,26.5'), null);
  assert.equal(parseSerialReadingLine('15.2,320,26.5'), null); // pH > 14
  assert.equal(parseSerialReadingLine('7.1,-5,26.5'), null); // negative TDS
  assert.equal(parseSerialReadingLine(''), null);
});

test('evaluateSectionStatus returns unconfigured when species is unverified', () => {
  const reading: WaterReading = {
    id: 'r1',
    sectionId: 'sec1',
    ph: 7.2,
    tds: 300,
    temperature: 25,
    timestamp: new Date().toISOString(),
    source: 'simulated',
  };
  const evalResult = evaluateSectionStatus(reading, SEED_SPECIES[0]);
  assert.equal(evalResult.overall, 'unconfigured');
  assert.equal(evalResult.breachedParams.length, 0);
});

test('evaluateSectionStatus detects normal, warning, and alert states accurately', () => {
  const verifiedChicken: BirdSpecies = {
    id: 'chicken',
    name: 'Chicken',
    idealPhMin: 6.5,
    idealPhMax: 7.5,
    idealTdsMin: 0,
    idealTdsMax: 500,
    idealTempMin: 18,
    idealTempMax: 26,
    notes: 'Entered by user from poultry extension guide',
    verified: true,
  };

  assert.equal(evaluateParameterStatus(7.0, 6.5, 7.5), 'normal');
  assert.equal(evaluateParameterStatus(6.55, 6.5, 7.5), 'warning');
  assert.equal(evaluateParameterStatus(8.2, 6.5, 7.5), 'alert');

  const outOfRangeReading: WaterReading = {
    id: 'r2',
    sectionId: 'sec1',
    ph: 8.3,
    tds: 620,
    temperature: 22,
    timestamp: new Date().toISOString(),
    source: 'sensor',
  };

  const res = evaluateSectionStatus(outOfRangeReading, verifiedChicken);
  assert.equal(res.overall, 'alert');
  assert.equal(res.ph, 'alert');
  assert.equal(res.tds, 'alert');
  assert.equal(res.temperature, 'normal');
  assert.equal(res.breachedParams.length, 2);
});

test('validateSpeciesInput requires valid bounds and non-empty source notes', () => {
  const missingNotes = validateSpeciesInput({
    idealPhMin: '6.5',
    idealPhMax: '7.5',
    idealTdsMin: '0',
    idealTdsMax: '500',
    idealTempMin: '18',
    idealTempMax: '26',
    notes: ' ',
  });
  assert.equal(missingNotes.valid, false);

  const invertedRange = validateSpeciesInput({
    idealPhMin: '8.0',
    idealPhMax: '6.5',
    idealTdsMin: '0',
    idealTdsMax: '500',
    idealTempMin: '18',
    idealTempMax: '26',
    notes: 'Vet manual',
  });
  assert.equal(invertedRange.valid, false);

  const ok = validateSpeciesInput({
    idealPhMin: '6.5',
    idealPhMax: '7.5',
    idealTdsMin: '0',
    idealTdsMax: '500',
    idealTempMin: '18',
    idealTempMax: '26',
    notes: 'Local avian vet advisory sheet',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.parsed?.idealPhMin, 6.5);
});

test('assessStaleWaterThreats scales risk with hours since water change and warm temperature', () => {
  const fresh = assessStaleWaterThreats(2, { ph: 7.0, tds: 220, temperature: 23 });
  assert.equal(fresh.overallLevel, 'low');
  assert.equal(fresh.items.length, 5);

  const staleWarm = assessStaleWaterThreats(19, { ph: 7.8, tds: 580, temperature: 31 });
  assert.equal(staleWarm.overallLevel, 'elevated');
});

test('formatDurationSince formats elapsed durations cleanly', () => {
  const now = Date.parse('2026-11-26T12:00:00Z');
  assert.equal(formatDurationSince('2026-11-26T12:00:00Z', now), 'Just now');
  assert.equal(formatDurationSince('2026-11-26T11:35:00Z', now), '25m ago');
  assert.equal(formatDurationSince('2026-11-26T09:45:00Z', now), '2h 15m ago');
});
