import { storage } from './storage.js';
import { migrateFromV1 } from './migrate.js';
import { LIBRARY } from './exercises.js';
import { uid, STEP_DEFAULTS, fromDisplay, toDisplay } from './units.js';

const KEY = 'replog_v2';

export const ACCENTS = [
  { id: 'blaze', label: 'Blaze Orange', color: '#FC5200', on: '#FFFFFF' },
  { id: 'volt', label: 'Volt Lime', color: '#B8F334', on: '#0D1402' },
  { id: 'cobalt', label: 'Electric Blue', color: '#3B82F6', on: '#FFFFFF' },
  { id: 'emerald', label: 'Emerald', color: '#10B981', on: '#04130D' },
  { id: 'crimson', label: 'Crimson', color: '#F43F5E', on: '#FFFFFF' },
  { id: 'amber', label: 'Amber', color: '#F59E0B', on: '#140B00' },
  { id: 'violet', label: 'Violet', color: '#8B5CF6', on: '#FFFFFF' }
];

export const WIDGETS = [
  { id: 'next', label: 'Next workout', locked: true },
  { id: 'week', label: 'This week & streak' },
  { id: 'bodyweight', label: 'Body weight trend' }
];

const DEFAULT_SETTINGS = {
  unit: 'kg',
  theme: 'dark', // 'system' | 'dark' | 'light'
  accent: 'blaze',
  steps: { ...STEP_DEFAULTS },
  restDefault: 90,
  warmupRest: 45,
  sound: true,
  vibrate: true,
  notify: false,
  weeklyGoal: 3,
  homeWidgets: WIDGETS.map((w) => ({ id: w.id, visible: true }))
};

function freshState() {
  return {
    version: 2,
    settings: structuredClone(DEFAULT_SETTINGS),
    programs: [],
    activeProgramId: null,
    customExercises: [],
    history: [],
    bodyweight: [],
    active: null,
    meta: { onboarded: false, migratedFromV1: false, lastBackup: null, createdAt: Date.now() }
  };
}

function normalize(data) {
  const base = freshState();
  const out = { ...base, ...data };
  out.settings = { ...base.settings, ...(data.settings || {}) };
  // Migrate older accent names smoothly to Blaze default if removed
  if (!ACCENTS.some((a) => a.id === out.settings.accent)) out.settings.accent = 'blaze';
  out.settings.steps = {
    kg: out.settings.steps?.kg || out.settings.weights?.kg?.step || STEP_DEFAULTS.kg,
    lb: out.settings.steps?.lb || out.settings.weights?.lb?.step || STEP_DEFAULTS.lb
  };
  delete out.settings.weights;
  const known = new Set(out.settings.homeWidgets.map((w) => w.id));
  WIDGETS.forEach((w) => { if (!known.has(w.id)) out.settings.homeWidgets.push({ id: w.id, visible: true }); });
  out.meta = { ...base.meta, ...(data.meta || {}) };
  for (const k of ['programs', 'customExercises', 'history', 'bodyweight']) if (!Array.isArray(out[k])) out[k] = [];
  return out;
}

function load() {
  const saved = storage.get(KEY);
  if (saved && typeof saved === 'object') return normalize(saved);

  const migrated = migrateFromV1(storage);
  if (migrated) {
    const s = freshState();
    return normalize({
      ...s,
      ...migrated,
      settings: { ...s.settings, ...migrated.settings },
      meta: { ...s.meta, onboarded: true, migratedFromV1: true }
    });
  }
  return freshState();
}

export const db = $state(load());

$effect.root(() => {
  $effect(() => {
    storage.set(KEY, $state.snapshot(db));
  });
});

// ==================== Selectors ====================

const libraryById = new Map(LIBRARY.map((e) => [e.id, e]));

export function getExercise(id) {
  return libraryById.get(id) || db.customExercises.find((e) => e.id === id) || { id, name: 'Unknown exercise', muscle: 'Other', equipment: 'Other', type: 'weight' };
}

export function allExercises() {
  return [...db.customExercises.map((e) => ({ ...e, custom: true })), ...LIBRARY];
}

export function stepForUnit(u = db.settings.unit) {
  return db.settings.steps?.[u] || STEP_DEFAULTS[u] || 2.5;
}

export function activeProgram() {
  return db.programs.find((p) => p.id === db.activeProgramId) || db.programs[0] || null;
}

export function nextDay(program = activeProgram()) {
  if (!program || !program.days.length) return null;
  const last = db.history.find((h) => h.programId === program.id && h.dayId);
  if (!last) return program.days[0];
  const idx = program.days.findIndex((d) => d.id === last.dayId);
  return program.days[(idx + 1) % program.days.length] || program.days[0];
}

export function lastPerformance(exerciseId) {
  for (const h of db.history) {
    const ex = h.exercises.find((e) => e.exerciseId === exerciseId);
    if (ex && ex.sets.length) return { date: h.endedAt, sets: ex.sets };
  }
  return null;
}

// ==================== Programs ====================

export function addProgram(program, makeActive = true) {
  db.programs.push(program);
  if (makeActive || !db.activeProgramId) db.activeProgramId = program.id;
  return program;
}

export function deleteProgram(id) {
  db.programs = db.programs.filter((p) => p.id !== id);
  if (db.activeProgramId === id) db.activeProgramId = db.programs[0]?.id || null;
}

export function findDay(programId, dayId) {
  const program = db.programs.find((p) => p.id === programId);
  return { program, day: program?.days.find((d) => d.id === dayId) };
}

export function newTarget(exerciseId) {
  const ex = getExercise(exerciseId);
  const last = lastPerformance(exerciseId);
  const lw = last?.sets.filter((s) => !s.warmup).at(-1);
  const u = lw?.unit || db.settings.unit;
  const kg = lw?.kg || 0;
  const weight = lw?.weight != null ? lw.weight : toDisplay(kg, u) || 0;
  return {
    uid: uid('e_'),
    exerciseId,
    sets: 3,
    reps: ex.type === 'time' ? 30 : ex.type === 'distance' ? 0 : lw?.reps || 10,
    weight,
    unit: u,
    kg,
    sec: ex.type === 'distance' ? 600 : 0,
    km: ex.type === 'distance' ? 1 : 0,
    restSec: ex.type === 'weight' ? db.settings.restDefault : Math.min(60, db.settings.restDefault)
  };
}

export function addCustomExercise({ name, muscle, equipment, type }) {
  const ex = { id: uid('c_'), name: name.trim(), muscle, equipment, type };
  db.customExercises.push(ex);
  return ex;
}

// ==================== Live workout ====================

function setFromTarget(target, type) {
  const u = target.unit || db.settings.unit;
  const kg = type === 'weight' ? (target.kg || 0) : 0;
  const weight = type === 'weight'
    ? (target.weight != null ? target.weight : (toDisplay(kg, u) || 0))
    : 0;
  return {
    weight,
    unit: u,
    kg: type === 'weight' ? fromDisplay(weight, u) : 0,
    reps: type === 'weight' || type === 'bodyweight' ? target.reps || 0 : 0,
    sec: type === 'time' ? target.reps || target.sec || 30 : type === 'distance' ? target.sec || 0 : 0,
    km: type === 'distance' ? target.km || 0 : 0,
    warmup: false,
    done: false
  };
}

/**
 * Automatic pre-fill rule:
 * - If this exercise was logged before ("old"), use the last session's working sets (including each set's kg/lb unit).
 * - If never logged before ("new"), use the program target.
 */
export function buildSets(target) {
  const ex = getExercise(target.exerciseId);
  const count = Math.max(1, target.sets || 3);
  const last = lastPerformance(target.exerciseId);
  const lastWorking = last?.sets.filter((s) => !s.warmup) || [];
  const sets = [];
  for (let i = 0; i < count; i++) {
    const src = lastWorking[i] || lastWorking.at(-1);
    if (src) {
      const u = src.unit || db.settings.unit;
      const kg = src.kg || 0;
      const weight = src.weight != null ? src.weight : (toDisplay(kg, u) || 0);
      sets.push({
        weight,
        unit: u,
        kg: ex.type === 'weight' ? fromDisplay(weight, u) : 0,
        reps: src.reps || 0,
        sec: src.sec || 0,
        km: src.km || 0,
        warmup: false,
        done: false
      });
    } else {
      sets.push(setFromTarget(target, ex.type));
    }
  }
  return sets;
}

function liveExercise(target) {
  return {
    uid: uid('le_'),
    exerciseId: target.exerciseId,
    restSec: target.restSec || db.settings.restDefault,
    sets: buildSets(target)
  };
}

export function startWorkout(programId, dayId) {
  const { program, day } = findDay(programId, dayId);
  if (!day) return;
  db.active = {
    id: uid('w_'),
    programId: program.id,
    dayId: day.id,
    name: day.name,
    startedAt: Date.now(),
    exercises: day.exercises.map(liveExercise),
    rest: null
  };
}

export function startEmptyWorkout() {
  db.active = { id: uid('w_'), programId: null, dayId: null, name: 'Quick Workout', startedAt: Date.now(), exercises: [], rest: null };
}

export function addLiveExercise(exerciseId) {
  if (!db.active) return;
  db.active.exercises.push(liveExercise(newTarget(exerciseId)));
}

export function swapLiveExercise(liveUid, exerciseId) {
  const ex = db.active?.exercises.find((e) => e.uid === liveUid);
  if (!ex) return;
  const count = ex.sets.length;
  const target = { ...newTarget(exerciseId), sets: count };
  ex.exerciseId = exerciseId;
  ex.sets = buildSets(target);
}

export function moveItem(list, index, dir) {
  const j = index + dir;
  if (j < 0 || j >= list.length) return;
  const [item] = list.splice(index, 1);
  list.splice(j, 0, item);
}

export function startRest(seconds, label) {
  if (!db.active) return;
  const total = Math.max(5, Math.round(seconds));
  db.active.rest = { endsAt: Date.now() + total * 1000, total, label, alerted: false };
}

export function stopRest() {
  if (db.active) db.active.rest = null;
}

export function adjustRest(delta) {
  const r = db.active?.rest;
  if (!r) return;
  const remaining = Math.max(0, r.endsAt - Date.now()) + delta * 1000;
  if (remaining <= 0) { stopRest(); return; }
  r.endsAt = Date.now() + remaining;
  r.total = Math.max(r.total, Math.ceil(remaining / 1000));
  r.alerted = false;
}

export function toggleSet(liveEx, setIndex) {
  const s = liveEx.sets[setIndex];
  if (!s) return;
  s.done = !s.done;
  if (s.done) {
    s.doneAt = Date.now();
    const rest = s.warmup ? db.settings.warmupRest : liveEx.restSec || db.settings.restDefault;
    startRest(rest, getExercise(liveEx.exerciseId).name);
  }
}

// ==================== Stats helpers ====================

export const e1rm = (kg, reps) => (reps <= 0 || !kg ? 0 : reps === 1 ? kg : kg * (1 + reps / 30));

export const setVolume = (s) => (s.warmup ? 0 : (s.kg || 0) * (s.reps || 0));

export function workoutVolume(h) {
  return h.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + setVolume(s), 0), 0);
}

export function workoutSets(h) {
  return h.exercises.reduce((a, e) => a + e.sets.filter((s) => !s.warmup).length, 0);
}

export function workoutDurationSec(h) {
  return Math.max(60, Math.round(((h.endedAt || 0) - (h.startedAt || 0)) / 1000));
}

export function exerciseBests(exerciseId, history = db.history) {
  const best = { kg: 0, e1rm: 0, reps: 0, volume: 0, sec: 0, km: 0, bestSet: null };
  for (const h of history) {
    for (const ex of h.exercises) {
      if (ex.exerciseId !== exerciseId) continue;
      let vol = 0;
      for (const s of ex.sets) {
        if (s.warmup) continue;
        if ((s.kg || 0) > best.kg) {
          best.kg = s.kg || 0;
          best.bestSet = s;
        }
        best.e1rm = Math.max(best.e1rm, e1rm(s.kg, s.reps));
        best.reps = Math.max(best.reps, s.reps || 0);
        best.sec = Math.max(best.sec, s.sec || 0);
        best.km = Math.max(best.km, s.km || 0);
        vol += setVolume(s);
      }
      best.volume = Math.max(best.volume, vol);
    }
  }
  return best;
}

export function finishWorkout() {
  const a = db.active;
  if (!a) return null;
  const exercises = a.exercises
    .map((ex) => ({
      exerciseId: ex.exerciseId,
      sets: ex.sets.filter((s) => s.done).map(({ weight, unit, kg, reps, sec, km, warmup }) => ({
        weight,
        unit: unit || db.settings.unit,
        kg: kg != null ? kg : fromDisplay(weight || 0, unit || db.settings.unit),
        reps,
        sec,
        km,
        warmup
      }))
    }))
    .filter((ex) => ex.sets.length);

  if (!exercises.length) {
    db.active = null;
    return null;
  }

  const prs = [];
  for (const ex of exercises) {
    const before = exerciseBests(ex.exerciseId);
    const hadHistory = db.history.some((h) => h.exercises.some((e) => e.exerciseId === ex.exerciseId));
    if (!hadHistory) continue;
    const after = exerciseBests(ex.exerciseId, [{ exercises: [ex] }]);
    const name = getExercise(ex.exerciseId).name;
    if (after.kg > before.kg + 0.01) prs.push({ name, kind: 'Heaviest weight', kg: after.kg, set: after.bestSet });
    else if (after.e1rm > before.e1rm + 0.05) prs.push({ name, kind: 'Best est. 1RM', kg: after.e1rm });
    else if (!after.kg && after.reps > before.reps) prs.push({ name, kind: 'Most reps', reps: after.reps });
  }

  const entry = {
    id: uid('h_'),
    programId: a.programId,
    dayId: a.dayId,
    name: a.name,
    startedAt: a.startedAt,
    endedAt: Date.now(),
    prCount: prs.length,
    exercises
  };
  db.history.unshift(entry);
  db.active = null;
  return { entry, prs, sets: workoutSets(entry), durationSec: (entry.endedAt - entry.startedAt) / 1000 };
}

// ==================== Weekly & Strava-style consistency stats ====================

export function weekStart(ts = Date.now()) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  return d.getTime();
}

export function weekStats() {
  const start = weekStart();
  const thisWeek = db.history.filter((h) => h.endedAt >= start);
  const goal = db.settings.weeklyGoal || 3;
  const counts = new Map();
  db.history.forEach((h) => { const w = weekStart(h.endedAt); counts.set(w, (counts.get(w) || 0) + 1); });
  let streak = 0;
  let w = start;
  if ((counts.get(w) || 0) < goal) w = weekStart(w - 3 * 86400000);
  while ((counts.get(w) || 0) >= goal) { streak++; w = weekStart(w - 3 * 86400000); }
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const dStart = start + i * 86400000;
    return thisWeek.some((h) => h.endedAt >= dStart && h.endedAt < dStart + 86400000);
  });
  const durationSec = thisWeek.reduce((a, h) => a + workoutDurationSec(h), 0);
  const sets = thisWeek.reduce((a, h) => a + workoutSets(h), 0);
  return { count: thisWeek.length, goal, streak, days, durationSec, sets };
}

/** Last N weeks of activity for Strava-style weekly consistency chart */
export function recentWeeks(numWeeks = 12) {
  const curStart = weekStart();
  const buckets = [];
  for (let i = numWeeks - 1; i >= 0; i--) {
    // Step back i weeks safely across DST
    const d = new Date(curStart);
    d.setDate(d.getDate() - i * 7);
    const start = weekStart(d.getTime());
    const nextD = new Date(start);
    nextD.setDate(nextD.getDate() + 7);
    const end = nextD.getTime();
    const items = db.history.filter((h) => h.endedAt >= start && h.endedAt < end);
    buckets.push({
      start,
      isCurrent: i === 0,
      label: new Date(start).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      workouts: items.length,
      durationSec: items.reduce((a, h) => a + workoutDurationSec(h), 0),
      sets: items.reduce((a, h) => a + workoutSets(h), 0)
    });
  }
  return buckets;
}

// ==================== Data management ====================

export function exportJSON() {
  db.meta.lastBackup = Date.now();
  return JSON.stringify({ app: 'RepLog', ...$state.snapshot(db), exportedAt: new Date().toISOString() }, null, 2);
}

export function exportCSV() {
  const rows = [['Date', 'Workout', 'Exercise', 'Set', 'Warm-up', 'Weight', 'Unit', 'Weight (kg)', 'Reps', 'Seconds', 'Distance (km)']];
  for (const h of db.history) {
    const date = new Date(h.endedAt).toISOString();
    for (const ex of h.exercises) {
      const name = getExercise(ex.exerciseId).name;
      ex.sets.forEach((s, i) => {
        const u = s.unit || db.settings.unit;
        const w = s.weight != null ? s.weight : (s.kg ? toDisplay(s.kg, u) : '');
        rows.push([date, h.name, name, i + 1, s.warmup ? 'yes' : '', w, s.kg ? u : '', s.kg || '', s.reps || '', s.sec || '', s.km || '']);
      });
    }
  }
  return rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
}

export function importJSON(text) {
  let data;
  try { data = JSON.parse(text); } catch { return { ok: false, error: 'This file is not valid JSON.' }; }
  if (!data || typeof data !== 'object') return { ok: false, error: 'Unrecognised file.' };

  if (data.routines && !data.programs) {
    const fake = {
      get: (k) => ({ replog_programs_v1: data.routines, replog_history_v1: data.history, replog_settings_v1: data.settings }[k] ?? null),
      set: () => true
    };
    const m = migrateFromV1(fake);
    if (!m) return { ok: false, error: 'No data found in this file.' };
    data = { ...m, settings: { ...db.settings, ...m.settings } };
  }

  if (!Array.isArray(data.programs) || !Array.isArray(data.history)) return { ok: false, error: 'This doesn\u2019t look like a RepLog backup.' };
  const badHistory = data.history.some((h) => !h || !Array.isArray(h.exercises) || typeof h.endedAt !== 'number');
  const badPrograms = data.programs.some((p) => !p || !Array.isArray(p.days));
  if (badHistory || badPrograms) return { ok: false, error: 'The backup file is damaged.' };

  const next = normalize({ ...data, meta: { ...(data.meta || {}), onboarded: true } });
  delete next.app; delete next.exportedAt;
  Object.assign(db, next);
  return { ok: true, workouts: data.history.length, programs: data.programs.length };
}

export function resetAll() {
  Object.assign(db, freshState());
}

export function setUnit(unit) {
  db.settings.unit = unit;
}
