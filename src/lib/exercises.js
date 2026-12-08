/**
 * Built-in exercise library.
 * type: 'weight' (weight × reps) | 'bodyweight' (reps) | 'time' (seconds) | 'distance' (distance + time)
 */
const RAW = [
  // Chest
  ['bench-press', 'Bench Press', 'Chest', 'Barbell', 'weight'],
  ['incline-bench-press', 'Incline Bench Press', 'Chest', 'Barbell', 'weight'],
  ['decline-bench-press', 'Decline Bench Press', 'Chest', 'Barbell', 'weight'],
  ['db-bench-press', 'Dumbbell Bench Press', 'Chest', 'Dumbbell', 'weight'],
  ['incline-db-press', 'Incline Dumbbell Press', 'Chest', 'Dumbbell', 'weight'],
  ['decline-db-press', 'Decline Dumbbell Press', 'Chest', 'Dumbbell', 'weight'],
  ['db-fly', 'Dumbbell Fly', 'Chest', 'Dumbbell', 'weight'],
  ['incline-db-fly', 'Incline Dumbbell Fly', 'Chest', 'Dumbbell', 'weight'],
  ['machine-chest-press', 'Machine Chest Press', 'Chest', 'Machine', 'weight'],
  ['incline-machine-press', 'Incline Machine Press', 'Chest', 'Machine', 'weight'],
  ['pec-deck', 'Pec Deck', 'Chest', 'Machine', 'weight'],
  ['cable-fly', 'Cable Fly', 'Chest', 'Cable', 'weight'],
  ['low-cable-fly', 'Low-to-High Cable Fly', 'Chest', 'Cable', 'weight'],
  ['smith-bench-press', 'Smith Machine Bench Press', 'Chest', 'Machine', 'weight'],
  ['push-up', 'Push-Up', 'Chest', 'Bodyweight', 'bodyweight'],
  ['incline-push-up', 'Incline Push-Up', 'Chest', 'Bodyweight', 'bodyweight'],
  ['chest-dip', 'Chest Dip', 'Chest', 'Bodyweight', 'bodyweight'],

  // Back
  ['deadlift', 'Deadlift', 'Back', 'Barbell', 'weight'],
  ['barbell-row', 'Bent-Over Barbell Row', 'Back', 'Barbell', 'weight'],
  ['pendlay-row', 'Pendlay Row', 'Back', 'Barbell', 'weight'],
  ['t-bar-row', 'T-Bar Row', 'Back', 'Barbell', 'weight'],
  ['db-row', 'One-Arm Dumbbell Row', 'Back', 'Dumbbell', 'weight'],
  ['chest-supported-row', 'Chest-Supported Dumbbell Row', 'Back', 'Dumbbell', 'weight'],
  ['lat-pulldown', 'Lat Pulldown', 'Back', 'Cable', 'weight'],
  ['close-grip-pulldown', 'Close-Grip Lat Pulldown', 'Back', 'Cable', 'weight'],
  ['seated-cable-row', 'Seated Cable Row', 'Back', 'Cable', 'weight'],
  ['straight-arm-pulldown', 'Straight-Arm Pulldown', 'Back', 'Cable', 'weight'],
  ['machine-row', 'Machine Row', 'Back', 'Machine', 'weight'],
  ['assisted-pull-up', 'Assisted Pull-Up', 'Back', 'Machine', 'weight'],
  ['pull-up', 'Pull-Up', 'Back', 'Bodyweight', 'bodyweight'],
  ['chin-up', 'Chin-Up', 'Back', 'Bodyweight', 'bodyweight'],
  ['inverted-row', 'Inverted Row', 'Back', 'Bodyweight', 'bodyweight'],
  ['rack-pull', 'Rack Pull', 'Back', 'Barbell', 'weight'],
  ['back-extension', 'Back Extension', 'Back', 'Bodyweight', 'bodyweight'],
  ['shrug', 'Barbell Shrug', 'Back', 'Barbell', 'weight'],
  ['db-shrug', 'Dumbbell Shrug', 'Back', 'Dumbbell', 'weight'],

  // Shoulders
  ['ohp', 'Overhead Press', 'Shoulders', 'Barbell', 'weight'],
  ['seated-db-press', 'Seated Dumbbell Shoulder Press', 'Shoulders', 'Dumbbell', 'weight'],
  ['arnold-press', 'Arnold Press', 'Shoulders', 'Dumbbell', 'weight'],
  ['machine-shoulder-press', 'Machine Shoulder Press', 'Shoulders', 'Machine', 'weight'],
  ['lateral-raise', 'Dumbbell Lateral Raise', 'Shoulders', 'Dumbbell', 'weight'],
  ['cable-lateral-raise', 'Cable Lateral Raise', 'Shoulders', 'Cable', 'weight'],
  ['machine-lateral-raise', 'Machine Lateral Raise', 'Shoulders', 'Machine', 'weight'],
  ['front-raise', 'Dumbbell Front Raise', 'Shoulders', 'Dumbbell', 'weight'],
  ['rear-delt-fly', 'Rear Delt Fly', 'Shoulders', 'Dumbbell', 'weight'],
  ['reverse-pec-deck', 'Reverse Pec Deck', 'Shoulders', 'Machine', 'weight'],
  ['face-pull', 'Face Pull', 'Shoulders', 'Cable', 'weight'],
  ['upright-row', 'Upright Row', 'Shoulders', 'Barbell', 'weight'],
  ['pike-push-up', 'Pike Push-Up', 'Shoulders', 'Bodyweight', 'bodyweight'],

  // Biceps
  ['barbell-curl', 'Barbell Curl', 'Biceps', 'Barbell', 'weight'],
  ['ez-bar-curl', 'EZ-Bar Curl', 'Biceps', 'Barbell', 'weight'],
  ['db-curl', 'Dumbbell Curl', 'Biceps', 'Dumbbell', 'weight'],
  ['hammer-curl', 'Hammer Curl', 'Biceps', 'Dumbbell', 'weight'],
  ['incline-db-curl', 'Incline Dumbbell Curl', 'Biceps', 'Dumbbell', 'weight'],
  ['preacher-curl', 'Preacher Curl', 'Biceps', 'Barbell', 'weight'],
  ['machine-preacher-curl', 'Machine Preacher Curl', 'Biceps', 'Machine', 'weight'],
  ['concentration-curl', 'Concentration Curl', 'Biceps', 'Dumbbell', 'weight'],
  ['cable-curl', 'Cable Curl', 'Biceps', 'Cable', 'weight'],
  ['bayesian-curl', 'Bayesian Cable Curl', 'Biceps', 'Cable', 'weight'],
  ['spider-curl', 'Spider Curl', 'Biceps', 'Dumbbell', 'weight'],
  ['reverse-curl', 'Reverse Curl', 'Biceps', 'Barbell', 'weight'],

  // Triceps
  ['close-grip-bench', 'Close-Grip Bench Press', 'Triceps', 'Barbell', 'weight'],
  ['skull-crusher', 'Skull Crusher', 'Triceps', 'Barbell', 'weight'],
  ['tricep-pushdown', 'Cable Tricep Pushdown', 'Triceps', 'Cable', 'weight'],
  ['rope-pushdown', 'Rope Pushdown', 'Triceps', 'Cable', 'weight'],
  ['overhead-cable-ext', 'Overhead Cable Extension', 'Triceps', 'Cable', 'weight'],
  ['overhead-db-ext', 'Overhead Dumbbell Extension', 'Triceps', 'Dumbbell', 'weight'],
  ['db-kickback', 'Dumbbell Kickback', 'Triceps', 'Dumbbell', 'weight'],
  ['machine-dip', 'Machine Dip', 'Triceps', 'Machine', 'weight'],
  ['tricep-dip', 'Tricep Dip', 'Triceps', 'Bodyweight', 'bodyweight'],
  ['bench-dip', 'Bench Dip', 'Triceps', 'Bodyweight', 'bodyweight'],
  ['diamond-push-up', 'Diamond Push-Up', 'Triceps', 'Bodyweight', 'bodyweight'],

  // Quads
  ['squat', 'Back Squat', 'Quads', 'Barbell', 'weight'],
  ['front-squat', 'Front Squat', 'Quads', 'Barbell', 'weight'],
  ['hack-squat', 'Hack Squat', 'Quads', 'Machine', 'weight'],
  ['leg-press', 'Leg Press', 'Quads', 'Machine', 'weight'],
  ['leg-extension', 'Leg Extension', 'Quads', 'Machine', 'weight'],
  ['goblet-squat', 'Goblet Squat', 'Quads', 'Dumbbell', 'weight'],
  ['smith-squat', 'Smith Machine Squat', 'Quads', 'Machine', 'weight'],
  ['bulgarian-split-squat', 'Bulgarian Split Squat', 'Quads', 'Dumbbell', 'weight'],
  ['walking-lunge', 'Walking Lunge', 'Quads', 'Dumbbell', 'weight'],
  ['reverse-lunge', 'Reverse Lunge', 'Quads', 'Dumbbell', 'weight'],
  ['step-up', 'Step-Up', 'Quads', 'Dumbbell', 'weight'],
  ['bodyweight-squat', 'Bodyweight Squat', 'Quads', 'Bodyweight', 'bodyweight'],
  ['pistol-squat', 'Pistol Squat', 'Quads', 'Bodyweight', 'bodyweight'],
  ['wall-sit', 'Wall Sit', 'Quads', 'Bodyweight', 'time'],

  // Hamstrings & Glutes
  ['romanian-deadlift', 'Romanian Deadlift', 'Hamstrings', 'Barbell', 'weight'],
  ['db-rdl', 'Dumbbell Romanian Deadlift', 'Hamstrings', 'Dumbbell', 'weight'],
  ['stiff-leg-deadlift', 'Stiff-Leg Deadlift', 'Hamstrings', 'Barbell', 'weight'],
  ['lying-leg-curl', 'Lying Leg Curl', 'Hamstrings', 'Machine', 'weight'],
  ['seated-leg-curl', 'Seated Leg Curl', 'Hamstrings', 'Machine', 'weight'],
  ['nordic-curl', 'Nordic Hamstring Curl', 'Hamstrings', 'Bodyweight', 'bodyweight'],
  ['good-morning', 'Good Morning', 'Hamstrings', 'Barbell', 'weight'],
  ['hip-thrust', 'Barbell Hip Thrust', 'Glutes', 'Barbell', 'weight'],
  ['machine-hip-thrust', 'Machine Hip Thrust', 'Glutes', 'Machine', 'weight'],
  ['glute-bridge', 'Glute Bridge', 'Glutes', 'Bodyweight', 'bodyweight'],
  ['cable-kickback', 'Cable Glute Kickback', 'Glutes', 'Cable', 'weight'],
  ['hip-abduction', 'Hip Abduction Machine', 'Glutes', 'Machine', 'weight'],
  ['hip-adduction', 'Hip Adduction Machine', 'Legs', 'Machine', 'weight'],
  ['sumo-deadlift', 'Sumo Deadlift', 'Glutes', 'Barbell', 'weight'],
  ['kb-swing', 'Kettlebell Swing', 'Glutes', 'Kettlebell', 'weight'],

  // Calves
  ['standing-calf-raise', 'Standing Calf Raise', 'Calves', 'Machine', 'weight'],
  ['seated-calf-raise', 'Seated Calf Raise', 'Calves', 'Machine', 'weight'],
  ['leg-press-calf-raise', 'Leg Press Calf Raise', 'Calves', 'Machine', 'weight'],
  ['bw-calf-raise', 'Bodyweight Calf Raise', 'Calves', 'Bodyweight', 'bodyweight'],

  // Core
  ['plank', 'Plank', 'Core', 'Bodyweight', 'time'],
  ['side-plank', 'Side Plank', 'Core', 'Bodyweight', 'time'],
  ['hollow-hold', 'Hollow Body Hold', 'Core', 'Bodyweight', 'time'],
  ['crunch', 'Crunch', 'Core', 'Bodyweight', 'bodyweight'],
  ['cable-crunch', 'Cable Crunch', 'Core', 'Cable', 'weight'],
  ['machine-crunch', 'Machine Crunch', 'Core', 'Machine', 'weight'],
  ['hanging-leg-raise', 'Hanging Leg Raise', 'Core', 'Bodyweight', 'bodyweight'],
  ['hanging-knee-raise', 'Hanging Knee Raise', 'Core', 'Bodyweight', 'bodyweight'],
  ['lying-leg-raise', 'Lying Leg Raise', 'Core', 'Bodyweight', 'bodyweight'],
  ['russian-twist', 'Russian Twist', 'Core', 'Bodyweight', 'bodyweight'],
  ['bicycle-crunch', 'Bicycle Crunch', 'Core', 'Bodyweight', 'bodyweight'],
  ['ab-wheel', 'Ab Wheel Rollout', 'Core', 'Other', 'bodyweight'],
  ['dead-bug', 'Dead Bug', 'Core', 'Bodyweight', 'bodyweight'],
  ['mountain-climber', 'Mountain Climber', 'Core', 'Bodyweight', 'time'],
  ['pallof-press', 'Pallof Press', 'Core', 'Cable', 'weight'],
  ['woodchopper', 'Cable Woodchopper', 'Core', 'Cable', 'weight'],
  ['sit-up', 'Sit-Up', 'Core', 'Bodyweight', 'bodyweight'],

  // Forearms / full body
  ['wrist-curl', 'Wrist Curl', 'Forearms', 'Dumbbell', 'weight'],
  ['farmers-walk', "Farmer's Walk", 'Full body', 'Dumbbell', 'time'],
  ['dead-hang', 'Dead Hang', 'Forearms', 'Bodyweight', 'time'],
  ['power-clean', 'Power Clean', 'Full body', 'Barbell', 'weight'],
  ['clean-and-press', 'Clean and Press', 'Full body', 'Barbell', 'weight'],
  ['thruster', 'Thruster', 'Full body', 'Barbell', 'weight'],
  ['kb-goblet-squat', 'Kettlebell Goblet Squat', 'Full body', 'Kettlebell', 'weight'],
  ['turkish-get-up', 'Turkish Get-Up', 'Full body', 'Kettlebell', 'weight'],
  ['burpee', 'Burpee', 'Full body', 'Bodyweight', 'bodyweight'],
  ['box-jump', 'Box Jump', 'Full body', 'Bodyweight', 'bodyweight'],
  ['sled-push', 'Sled Push', 'Full body', 'Other', 'distance'],
  ['battle-ropes', 'Battle Ropes', 'Full body', 'Other', 'time'],

  // Cardio
  ['treadmill-run', 'Treadmill Run', 'Cardio', 'Machine', 'distance'],
  ['outdoor-run', 'Outdoor Run', 'Cardio', 'Other', 'distance'],
  ['walk', 'Walk', 'Cardio', 'Other', 'distance'],
  ['incline-walk', 'Incline Treadmill Walk', 'Cardio', 'Machine', 'distance'],
  ['cycling', 'Cycling', 'Cardio', 'Other', 'distance'],
  ['stationary-bike', 'Stationary Bike', 'Cardio', 'Machine', 'distance'],
  ['rowing-machine', 'Rowing Machine', 'Cardio', 'Machine', 'distance'],
  ['elliptical', 'Elliptical', 'Cardio', 'Machine', 'time'],
  ['stair-climber', 'Stair Climber', 'Cardio', 'Machine', 'time'],
  ['jump-rope', 'Jump Rope', 'Cardio', 'Other', 'time'],
  ['swimming', 'Swimming', 'Cardio', 'Other', 'distance'],
  ['hiit', 'HIIT Session', 'Cardio', 'Other', 'time']
];

export const LIBRARY = RAW.map(([id, name, muscle, equipment, type]) => ({ id, name, muscle, equipment, type }));

export const MUSCLES = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Legs', 'Core', 'Forearms', 'Full body', 'Cardio'];
export const EQUIPMENT = ['Barbell', 'Dumbbell', 'Machine', 'Cable', 'Bodyweight', 'Kettlebell', 'Band', 'Other'];
export const TYPES = [
  { id: 'weight', label: 'Weight × reps' },
  { id: 'bodyweight', label: 'Bodyweight reps' },
  { id: 'time', label: 'Time' },
  { id: 'distance', label: 'Distance + time' }
];

export const normalizeName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
