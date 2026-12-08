import { uid } from './units.js';

const t = (exerciseId, sets, reps, kg = 0, restSec = 90) => ({ exerciseId, sets, reps, kg, unit: 'kg', restSec });

export const TEMPLATES = [
  {
    id: 'ppl',
    name: 'Push / Pull / Legs',
    level: 'Popular',
    daysPerWeek: '3–6d/wk',
    description: 'Classic 3-day split for balanced strength and muscle.',
    days: [
      { name: 'Push', exercises: [t('bench-press', 4, 8, 50, 120), t('incline-db-press', 3, 10, 18, 90), t('seated-db-press', 3, 10, 14, 90), t('lateral-raise', 3, 15, 6, 60), t('tricep-pushdown', 3, 12, 20, 60)] },
      { name: 'Pull', exercises: [t('lat-pulldown', 4, 10, 45, 90), t('barbell-row', 4, 8, 45, 120), t('face-pull', 3, 15, 15, 60), t('db-curl', 3, 12, 10, 60), t('hammer-curl', 2, 12, 10, 60)] },
      { name: 'Legs', exercises: [t('squat', 4, 8, 60, 150), t('romanian-deadlift', 3, 10, 50, 120), t('leg-press', 3, 12, 100, 90), t('lying-leg-curl', 3, 12, 30, 60), t('standing-calf-raise', 4, 15, 40, 60)] }
    ]
  },
  {
    id: 'upper-lower',
    name: 'Upper / Lower',
    level: '4d/wk',
    daysPerWeek: '4d/wk',
    description: 'Train every muscle group twice a week.',
    days: [
      { name: 'Upper A', exercises: [t('bench-press', 4, 6, 50, 150), t('barbell-row', 4, 8, 45, 120), t('seated-db-press', 3, 10, 14, 90), t('lat-pulldown', 3, 10, 45, 90), t('tricep-pushdown', 3, 12, 20, 60), t('db-curl', 3, 12, 10, 60)] },
      { name: 'Lower A', exercises: [t('squat', 4, 6, 60, 180), t('romanian-deadlift', 3, 8, 50, 120), t('leg-press', 3, 12, 100, 90), t('lying-leg-curl', 3, 12, 30, 60), t('standing-calf-raise', 4, 12, 40, 60)] },
      { name: 'Upper B', exercises: [t('ohp', 4, 6, 30, 150), t('pull-up', 4, 8, 0, 120), t('incline-db-press', 3, 10, 18, 90), t('seated-cable-row', 3, 10, 40, 90), t('lateral-raise', 3, 15, 6, 60), t('hammer-curl', 3, 12, 10, 60)] },
      { name: 'Lower B', exercises: [t('deadlift', 3, 5, 80, 180), t('bulgarian-split-squat', 3, 10, 12, 90), t('leg-extension', 3, 12, 35, 60), t('seated-leg-curl', 3, 12, 30, 60), t('hanging-leg-raise', 3, 12, 0, 60)] }
    ]
  },
  {
    id: 'full-body',
    name: 'Full Body A/B',
    level: '2–3d/wk',
    daysPerWeek: '2–3d/wk',
    description: 'Simple alternating full-body sessions.',
    days: [
      { name: 'Workout A', exercises: [t('squat', 3, 8, 30, 120), t('bench-press', 3, 8, 30, 120), t('barbell-row', 3, 8, 30, 90), t('lateral-raise', 2, 12, 5, 60), t('plank', 3, 30, 0, 45)] },
      { name: 'Workout B', exercises: [t('romanian-deadlift', 3, 8, 30, 120), t('ohp', 3, 8, 20, 120), t('lat-pulldown', 3, 10, 30, 90), t('leg-press', 2, 12, 60, 90), t('db-curl', 2, 12, 8, 60)] }
    ]
  },
  {
    id: 'home',
    name: 'Home Bodyweight',
    level: 'No gear',
    daysPerWeek: '3d/wk',
    description: 'Zero equipment bodyweight circuit.',
    days: [
      { name: 'Full Circuit', exercises: [t('push-up', 3, 10, 0, 60), t('bodyweight-squat', 3, 15, 0, 60), t('inverted-row', 3, 8, 0, 60), t('glute-bridge', 3, 15, 0, 45), t('plank', 3, 30, 0, 45), t('mountain-climber', 3, 30, 0, 45)] }
    ]
  }
];

export function programFromTemplate(tpl) {
  return {
    id: uid('p_'),
    name: tpl.name,
    days: tpl.days.map((d) => ({
      id: uid('d_'),
      name: d.name,
      exercises: d.exercises.map((e) => ({ uid: uid('e_'), ...e }))
    }))
  };
}

export function recommendTemplate({ experience, daysPerWeek, equipment }) {
  const byId = (id) => TEMPLATES.find((x) => x.id === id);
  if (equipment === 'none') return byId('home');
  if (experience === 'beginner' || daysPerWeek <= 2) return byId('full-body');
  if (daysPerWeek === 4) return byId('upper-lower');
  return byId('ppl');
}
