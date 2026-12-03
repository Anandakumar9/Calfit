import type { ExerciseMotionKey } from './exercises';

const CDN_BASE = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises';

/**
 * Verified Unlicense (Public Domain) real-human two-frame exercise demonstrations
 * from yuhonas/free-exercise-db (start position 0.jpg <-> peak contraction 1.jpg).
 */
const FOLDER_BY_EXERCISE_ID: Record<string, string> = {
  ex_bw_squat: 'Bodyweight_Squat',
  ex_goblet_squat: 'Dumbbell_Squat',
  ex_barbell_back_squat: 'Barbell_Full_Squat',
  ex_leg_press: 'Leg_Press',
  ex_glute_bridge: 'Butt_Lift_Bridge',
  ex_db_rdl: 'Romanian_Deadlift',
  ex_leg_curl: 'Lying_Leg_Curls',
  ex_split_squat: 'Split_Squat_with_Dumbbells',
  ex_calf_raise: 'Standing_Calf_Raises',
  ex_incline_pushup: 'Incline_Push-Up',
  ex_pushup: 'Pushups',
  ex_db_floor_press: 'Dumbbell_Bench_Press',
  ex_incline_db_press: 'Incline_Dumbbell_Press',
  ex_barbell_bench_press: 'Barbell_Bench_Press_-_Medium_Grip',
  ex_cable_chest_fly: 'Flat_Bench_Cable_Flyes',
  ex_band_chest_press: 'Bench_Press_-_With_Bands',
  ex_db_overhead_press: 'Dumbbell_One-Arm_Shoulder_Press',
  ex_band_lateral_raise: 'Side_Lateral_Raise',
  ex_triceps_pushdown: 'Triceps_Pushdown',
  ex_lat_pulldown: 'Wide-Grip_Lat_Pulldown',
  ex_seated_cable_row: 'Seated_Cable_Rows',
  ex_db_row: 'One-Arm_Dumbbell_Row',
  ex_chest_supported_row: 'Dumbbell_Incline_Row',
  ex_pullup_assisted: 'Band_Assisted_Pull-Up',
  ex_cable_face_pull: 'Face_Pull',
  ex_db_bicep_curl: 'Dumbbell_Bicep_Curl',
  ex_band_row: 'Back_Flyes_-_With_Bands',
  ex_prone_y_t_w: 'Superman',
  ex_dead_bug: 'Dead_Bug',
  ex_bird_dog: 'Superman',
  ex_plank_forearm: 'Plank',
  ex_brisk_walk: 'Walking_Treadmill',
  ex_mobility_flow: 'Cat_Stretch',
};

const FOLDER_BY_MOTION_KEY: Record<ExerciseMotionKey, string> = {
  squat: 'Bodyweight_Squat',
  leg_press: 'Leg_Press',
  hinge: 'Romanian_Deadlift',
  lunge: 'Bodyweight_Walking_Lunge',
  leg_curl: 'Lying_Leg_Curls',
  calf_raise: 'Standing_Calf_Raises',
  bench_press: 'Dumbbell_Bench_Press',
  incline_press: 'Incline_Dumbbell_Press',
  cable_fly: 'Flat_Bench_Cable_Flyes',
  pushup: 'Pushups',
  overhead_press: 'Dumbbell_One-Arm_Shoulder_Press',
  lateral_raise: 'Side_Lateral_Raise',
  triceps_pushdown: 'Triceps_Pushdown',
  lat_pulldown: 'Wide-Grip_Lat_Pulldown',
  seated_row: 'Seated_Cable_Rows',
  db_row: 'One-Arm_Dumbbell_Row',
  pullup: 'Band_Assisted_Pull-Up',
  face_pull: 'Face_Pull',
  bicep_curl: 'Dumbbell_Bicep_Curl',
  prone_pull: 'Superman',
  band_row: 'Back_Flyes_-_With_Bands',
  core_brace: 'Dead_Bug',
  plank: 'Plank',
  walk: 'Walking_Treadmill',
  mobility: 'Cat_Stretch',
};

export function getPublicDomainDemoFrames(
  exerciseId?: string,
  motionKey?: ExerciseMotionKey
): [string, string] | null {
  const folder =
    (exerciseId && FOLDER_BY_EXERCISE_ID[exerciseId]) ||
    (motionKey && FOLDER_BY_MOTION_KEY[motionKey]);
  if (!folder) return null;
  return [`${CDN_BASE}/${folder}/0.jpg`, `${CDN_BASE}/${folder}/1.jpg`];
}

export interface CalisthenicsStarterItem {
  exerciseId: string;
  starterDose: string;
  focusBenefit: string;
  progressionTip: string;
}

export const BEGINNER_CALISTHENICS_STARTER: CalisthenicsStarterItem[] = [
  {
    exerciseId: 'ex_incline_pushup',
    starterDose: '2–3 sets × 8–12 reps',
    focusBenefit: 'Builds chest, shoulders & push strength gently without wrist overload.',
    progressionTip: 'Move to lower bench or floor push-ups once 3×12 feels smooth.',
  },
  {
    exerciseId: 'ex_bw_squat',
    starterDose: '2–3 sets × 10–15 reps',
    focusBenefit: 'Strengthens quads, glutes & everyday knee stability.',
    progressionTip: 'Tap lightly to a chair first; build depth calmly at your pace.',
  },
  {
    exerciseId: 'ex_glute_bridge',
    starterDose: '2–3 sets × 12–15 reps',
    focusBenefit: 'Wakes up glutes & protects lower back from sitting hours.',
    progressionTip: 'Pause 2 seconds at the top with ribs tucked down.',
  },
  {
    exerciseId: 'ex_dead_bug',
    starterDose: '2–3 sets × 6–8 each side',
    focusBenefit: 'Deep core stability & zero neck strain while bracing cleanly.',
    progressionTip: 'Keep your lower back gently touching the mat throughout.',
  },
  {
    exerciseId: 'ex_plank_forearm',
    starterDose: '2–3 sets × 20–35s hold',
    focusBenefit: 'Teaches full-body tension from shoulders through glutes.',
    progressionTip: 'Start on knees or hands elevated on a bench if form sags.',
  },
  {
    exerciseId: 'ex_prone_y_t_w',
    starterDose: '2–3 sets × 8–10 reps',
    focusBenefit: 'Strengthens posture muscles & upper back with zero equipment.',
    progressionTip: 'Lift hands 2 inches off mat with thumbs pointing slightly up.',
  },
];
