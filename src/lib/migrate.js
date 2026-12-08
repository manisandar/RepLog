import { LIBRARY, normalizeName } from './exercises.js';
import { uid, KG_PER_LB } from './units.js';

export function migrateFromV1(storage) {
  const rawPrograms = storage.get('replog_programs_v1') || storage.get('replog_routines_v1');
  const rawHistory = storage.get('replog_history_v1');
  const rawSettings = storage.get('replog_settings_v1') || {};
  if (!Array.isArray(rawPrograms) && !Array.isArray(rawHistory)) return null;

  storage.set('replog_v1_backup', {
    programs: rawPrograms, history: rawHistory, settings: rawSettings, savedAt: Date.now()
  });

  const normUnit = (u) => (u === 'lbs' || u === 'lb' ? 'lb' : 'kg');
  const oldUnit = normUnit(rawSettings.unit);
  const toKg = (w, u) => (normUnit(u) === 'lb' ? (Number(w) || 0) * KG_PER_LB : Number(w) || 0);

  const byName = new Map(LIBRARY.map((e) => [normalizeName(e.name), e.id]));
  const customExercises = [];
  const resolve = (name) => {
    const key = normalizeName(name);
    if (byName.has(key)) return byName.get(key);
    const id = uid('c_');
    customExercises.push({ id, name: String(name || 'Exercise').trim(), muscle: 'Other', equipment: 'Other', type: 'weight' });
    byName.set(key, id);
    return id;
  };

  const unitByOldExId = new Map();
  const days = (rawPrograms || []).map((p) => ({
    id: uid('d_'),
    oldId: p.id,
    name: p.name || 'Workout',
    exercises: (p.exercises || []).map((ex) => {
      const exUnit = normUnit(ex.unit || rawSettings.unit);
      unitByOldExId.set(ex.id, exUnit);
      return {
        uid: uid('e_'),
        exerciseId: resolve(ex.name),
        sets: ex.targetSets || 3,
        reps: ex.targetReps || 10,
        weight: Number(ex.targetWeight) || 0,
        unit: exUnit,
        kg: toKg(ex.targetWeight, exUnit),
        restSec: ex.restTimeSec || 90
      };
    })
  }));

  const program = days.length ? { id: uid('p_'), name: 'My Program', days: days.map(({ oldId, ...d }) => d) } : null;
  const dayIdByOld = new Map(days.map((d) => [d.oldId, d.id]));

  const history = (rawHistory || []).map((h) => {
    const startedAt = (h.date || Date.now()) - (h.durationSec || 0) * 1000;
    return {
      id: uid('h_'),
      programId: program ? program.id : null,
      dayId: dayIdByOld.get(h.routineId) || null,
      name: h.routineName || 'Workout',
      startedAt,
      endedAt: h.date || Date.now(),
      exercises: (h.exercises || []).map((ex) => {
        const u = unitByOldExId.get(ex.id) || oldUnit;
        return {
          exerciseId: resolve(ex.name),
          sets: (ex.sets || []).map((s) => ({
            weight: Number(s.weight) || 0,
            unit: u,
            kg: toKg(s.weight, u),
            reps: Number(s.reps) || 0,
            warmup: false
          }))
        };
      })
    };
  }).sort((a, b) => b.endedAt - a.endedAt);

  return {
    programs: program ? [program] : [],
    activeProgramId: program ? program.id : null,
    customExercises,
    history,
    settings: {
      unit: oldUnit,
      sound: rawSettings.soundEnabled !== false,
      restDefault: rawSettings.defaultRestTimeSec || 90
    }
  };
}
