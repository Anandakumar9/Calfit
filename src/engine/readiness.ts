import { EXERCISE_CATALOG } from '../data/exercises';
import type { PlannedWorkoutDay } from './workoutPlanner';

export interface DailyReadinessInput {
  plannedDay: PlannedWorkoutDay;
  sleepHoursLastNight: number | null;
  energyLevel: 'low' | 'moderate' | 'good';
  soreMuscleGroups: string[]; // e.g., ['legs', 'push']
  recentTrainedMusclesYesterday: string[];
  sharpPainOrSymptoms: boolean;
  cycleSymptomsAffectingTraining?: boolean;
  missedSessionsCount?: number;
  eligibleExerciseIds: string[];
}

export type ReadinessOutcomeType =
  | 'complete_planned'
  | 'reduced_volume'
  | 'lower_intensity'
  | 'alternative_session'
  | 'active_recovery'
  | 'rest_day'
  | 'stop_and_seek_care';

export interface DailyReadinessRecommendation {
  statusLabel: 'Feeling ready' | 'Consider an easier session' | 'Recovery may be useful' | 'Pause & check symptoms';
  recommendationType: ReadinessOutcomeType;
  adaptedDay: PlannedWorkoutDay;
  ruleIds: string[];
  whatChanged: string;
  influencingFactors: string[];
  safetyNotes: string[];
  requiresUserConfirmation: boolean;
}

/**
 * Deterministic daily readiness & recovery adaptation engine (PRD Section 54).
 * Never punishes missed sessions, never infers diagnoses, and never overrides medical safety rules.
 */
export function adaptTodayWorkout(input: DailyReadinessInput): DailyReadinessRecommendation {
  const factors: string[] = [];
  const ruleIds: string[] = [];
  const safetyNotes: string[] = [];

  // 1. Acute symptom stop rule
  if (input.sharpPainOrSymptoms) {
    ruleIds.push('READINESS_STOP_ACUTE_SYMPTOMS');
    safetyNotes.push(
      'Because you reported sharp pain, dizziness, chest discomfort, or concerning symptoms, training is paused. Please rest and seek qualified medical assessment if symptoms persist.'
    );
    return {
      statusLabel: 'Pause & check symptoms',
      recommendationType: 'stop_and_seek_care',
      adaptedDay: {
        ...input.plannedDay,
        sessionType: 'rest',
        title: 'Session Paused for Safety',
        exercises: [],
        rationale: 'Acute pain or concerning symptoms reported.',
      },
      ruleIds,
      whatChanged: 'Paused today’s planned exercises.',
      influencingFactors: ['Reported pain or concerning physical symptoms'],
      safetyNotes,
      requiresUserConfirmation: true,
    };
  }

  // Already a planned rest/recovery day
  if (input.plannedDay.sessionType === 'rest') {
    ruleIds.push('READINESS_PLANNED_REST');
    return {
      statusLabel: 'Feeling ready',
      recommendationType: 'rest_day',
      adaptedDay: input.plannedDay,
      ruleIds,
      whatChanged: 'No change — today is already scheduled as a recovery day.',
      influencingFactors: ['Weekly programme schedule'],
      safetyNotes,
      requiresUserConfirmation: true,
    };
  }

  if (input.missedSessionsCount && input.missedSessionsCount > 0) {
    ruleIds.push('READINESS_NO_MAKEUP_PUNISHMENT');
    factors.push('Missed sessions recently — resuming normally without double volume');
  }

  const soreOverlap = input.plannedDay.focusMuscles.some(
    (m) => input.soreMuscleGroups.includes(m) || input.recentTrainedMusclesYesterday.includes(m)
  );

  const lowSleep = input.sleepHoursLastNight !== null && input.sleepHoursLastNight < 6;
  const lowEnergy = input.energyLevel === 'low' || Boolean(input.cycleSymptomsAffectingTraining);

  if (lowSleep) factors.push(`Short sleep logged (${input.sleepHoursLastNight} h)`);
  if (input.energyLevel === 'low') factors.push('Low self-reported energy');
  if (input.cycleSymptomsAffectingTraining) {
    factors.push('User-reported cycle symptoms affecting training comfort');
    ruleIds.push('READINESS_USER_REPORTED_SYMPTOMS');
  }
  if (soreOverlap) {
    factors.push(`Recent soreness/work in planned muscles (${input.plannedDay.focusMuscles.join(', ')})`);
  }

  // 2. Muscle soreness overlap -> switch away from sore muscle group (e.g., legs sore -> upper body or mobility)
  if (soreOverlap && input.plannedDay.sessionType === 'resistance') {
    const eligibleSet = new Set(input.eligibleExerciseIds);
    const nonSoreExercises = EXERCISE_CATALOG.filter(
      (ex) =>
        eligibleSet.has(ex.id) &&
        ex.muscleGroupCategory !== 'cardio_mobility' &&
        !input.soreMuscleGroups.includes(ex.muscleGroupCategory) &&
        !input.recentTrainedMusclesYesterday.includes(ex.muscleGroupCategory)
    ).slice(0, 4);

    if (nonSoreExercises.length >= 2) {
      ruleIds.push('READINESS_ROTATE_AWAY_FROM_SORENESS');
      return {
        statusLabel: 'Consider an easier session',
        recommendationType: 'alternative_session',
        adaptedDay: {
          ...input.plannedDay,
          title: 'Alternative Session (Fresh Muscle Groups)',
          focusMuscles: Array.from(new Set(nonSoreExercises.map((e) => e.muscleGroupCategory))),
          exercises: nonSoreExercises.map((e) => ({
            exerciseId: e.id,
            name: e.name,
            muscleGroupCategory: e.muscleGroupCategory,
            pattern: e.pattern,
            sets: 2,
            repRange: '8–12',
            targetEffort: '2–3 RIR',
            restSeconds: 75,
            instructions: e.instructions,
          })),
          rationale: 'Rotated to non-sore muscle groups so previously trained muscles can recover.',
        },
        ruleIds,
        whatChanged: 'Swapped sore muscle groups for fresher movement patterns.',
        influencingFactors: factors,
        safetyNotes,
        requiresUserConfirmation: true,
      };
    }

    ruleIds.push('READINESS_ACTIVE_RECOVERY_SORENESS');
    const mobility = EXERCISE_CATALOG.filter(
      (e) => eligibleSet.has(e.id) && e.muscleGroupCategory === 'cardio_mobility'
    );
    return {
      statusLabel: 'Recovery may be useful',
      recommendationType: 'active_recovery',
      adaptedDay: {
        ...input.plannedDay,
        sessionType: 'cardio_mobility',
        title: 'Gentle Active Recovery & Mobility',
        exercises: mobility.map((e) => ({
          exerciseId: e.id,
          name: e.name,
          muscleGroupCategory: e.muscleGroupCategory,
          pattern: e.pattern,
          sets: 1,
          repRange: '15–20 min',
          targetEffort: 'Easy pace',
          restSeconds: 0,
          instructions: e.instructions,
        })),
        rationale: 'Light mobility offered while primary muscles recover.',
      },
      ruleIds,
      whatChanged: 'Adjusted to gentle mobility & walking.',
      influencingFactors: factors,
      safetyNotes,
      requiresUserConfirmation: true,
    };
  }

  // 3. Low sleep AND low energy -> reduced volume
  if ((lowSleep && lowEnergy) || (lowEnergy && input.plannedDay.exercises.length > 0)) {
    ruleIds.push('READINESS_REDUCED_VOLUME');
    return {
      statusLabel: 'Consider an easier session',
      recommendationType: 'reduced_volume',
      adaptedDay: {
        ...input.plannedDay,
        title: `${input.plannedDay.title} (Lighter Volume)`,
        exercises: input.plannedDay.exercises.map((ex) => ({
          ...ex,
          sets: Math.max(1, ex.sets - 1),
          targetEffort: '3–4 RIR (leave plenty in reserve)',
        })),
        rationale: 'Reduced working sets so you can stay consistent without adding heavy fatigue.',
      },
      ruleIds,
      whatChanged: 'Trimmed 1 working set per exercise and lowered target effort.',
      influencingFactors: factors,
      safetyNotes,
      requiresUserConfirmation: true,
    };
  }

  // 4. Only short sleep -> lower intensity, keep session
  if (lowSleep) {
    ruleIds.push('READINESS_LOWER_INTENSITY');
    return {
      statusLabel: 'Consider an easier session',
      recommendationType: 'lower_intensity',
      adaptedDay: {
        ...input.plannedDay,
        exercises: input.plannedDay.exercises.map((ex) => ({
          ...ex,
          targetEffort: '3 RIR (focus on crisp technique)',
        })),
      },
      ruleIds,
      whatChanged: 'Kept planned exercises with slightly conservative effort.',
      influencingFactors: factors,
      safetyNotes,
      requiresUserConfirmation: true,
    };
  }

  // 5. Normal readiness
  ruleIds.push('READINESS_NORMAL_PLANNED');
  if (factors.length === 0) factors.push('Sleep, energy, and recovery look steady');
  return {
    statusLabel: 'Feeling ready',
    recommendationType: 'complete_planned',
    adaptedDay: input.plannedDay,
    ruleIds,
    whatChanged: 'No modification needed — ready for today’s planned session.',
    influencingFactors: factors,
    safetyNotes,
    requiresUserConfirmation: true,
  };
}
