import type { ExerciseCatalogItem } from '../data/exercises';
import type { LoggedSet } from './progression';

export interface WeightRecommendationInput {
  exercise: ExerciseCatalogItem;
  trainingExperience: 'beginner' | 'returning' | 'intermediate' | 'advanced';
  bodyWeightKg: number;
  ageYears: number;
  /** Optional known strength reference e.g. Dumbbell Bench 25 kg per hand × 12 reps */
  dbBenchPerHandKg?: number | null;
  dbBenchReps?: number | null;
  /** Most recent completed session sets for this exact exercise (if logged before) */
  lastLoggedSets?: LoggedSet[];
  isConservativeComfort?: boolean;
}

export interface SuggestedSetPlan {
  setNumber: number;
  kind: 'Warm-up' | 'Working';
  reps: number;
  weightKg: number;
}

export interface ExerciseWeightRecommendation {
  workingWeightKg: number;
  suggestedSets: SuggestedSetPlan[];
  unitNote: string;
  rationale: string;
}

function roundToGymIncrement(kg: number): number {
  if (kg <= 0) return 0;
  if (kg < 12) {
    return Math.max(2.5, Math.round(kg / 1.25) * 1.25);
  }
  return Math.max(2.5, Math.round(kg / 2.5) * 2.5);
}

/**
 * Computes conservative, experience- and benchmark-calibrated set-by-set starting weights.
 * Supports both novice lifters (safe low % of bodyweight) and experienced lifters (e.g. 25 kg DB bench × 12).
 */
export function recommendStartingWeights(
  input: WeightRecommendationInput
): ExerciseWeightRecommendation {
  const { exercise, trainingExperience, bodyWeightKg, ageYears } = input;

  if (
    exercise.isBodyweightOnly ||
    exercise.bodyWeightLoadFactor === 0 ||
    exercise.muscleGroupCategory === 'cardio_mobility' ||
    exercise.muscleGroupCategory === 'core'
  ) {
    const setsCount = trainingExperience === 'beginner' || trainingExperience === 'returning' ? 2 : 3;
    const defaultReps = exercise.muscleGroupCategory === 'core' ? 10 : 12;
    return {
      workingWeightKg: 0,
      suggestedSets: Array.from({ length: setsCount }, (_, idx) => ({
        setNumber: idx + 1,
        kind: 'Working',
        reps: defaultReps,
        weightKg: 0,
      })),
      unitNote: 'Bodyweight / band tension',
      rationale: 'Focus on smooth, controlled reps with 2–3 reps in reserve.',
    };
  }

  // 1. If user already logged completed sets on this exact exercise, honor real history!
  const completedHistory = (input.lastLoggedSets ?? []).filter((s) => s.completed && s.weightKg > 0);
  if (completedHistory.length > 0) {
    const topWeight = Math.max(...completedHistory.map((s) => s.weightKg));
    const avgReps = Math.round(
      completedHistory.reduce((sum, s) => sum + s.reps, 0) / completedHistory.length
    );
    const warmupWeight = roundToGymIncrement(topWeight * 0.6);
    const workingSetsCount =
      trainingExperience === 'beginner' || trainingExperience === 'returning' ? 2 : 3;

    const sets: SuggestedSetPlan[] =
      trainingExperience === 'intermediate' || trainingExperience === 'advanced'
        ? [
            { setNumber: 1, kind: 'Warm-up', reps: 10, weightKg: warmupWeight },
            ...Array.from({ length: workingSetsCount }, (_, i) => ({
              setNumber: i + 2,
              kind: 'Working' as const,
              reps: Math.max(8, Math.min(12, avgReps)),
              weightKg: topWeight,
            })),
          ]
        : Array.from({ length: workingSetsCount }, (_, i) => ({
            setNumber: i + 1,
            kind: 'Working' as const,
            reps: Math.max(8, Math.min(12, avgReps)),
            weightKg: topWeight,
          }));

    return {
      workingWeightKg: topWeight,
      suggestedSets: sets,
      unitNote: exercise.name.toLowerCase().includes('dumbbell') ? 'kg per dumbbell' : 'kg total',
      rationale: `Calibrated from your previous logged session (${topWeight} kg).`,
    };
  }

  // 2. If user shared a Dumbbell Bench strength benchmark (e.g., 25 kg × 12 reps), scale via Epley 12RM ratio
  const expFactor =
    trainingExperience === 'beginner'
      ? 0.72
      : trainingExperience === 'returning'
        ? 0.85
        : trainingExperience === 'intermediate'
          ? 1.15
          : 1.35;

  const ageComfortFactor =
    input.isConservativeComfort ? 0.75 : ageYears >= 60 ? 0.75 : ageYears >= 50 ? 0.85 : 1.0;

  let workingWeightKg: number;
  let rationale: string;

  if (
    input.dbBenchPerHandKg &&
    input.dbBenchPerHandKg > 0 &&
    exercise.dbBenchRatio &&
    !input.isConservativeComfort
  ) {
    const benchReps = input.dbBenchReps ?? 10;
    // Normalize user's benchmark to a ~10-12 rep working equivalent using Epley formula
    const est1Rm = input.dbBenchPerHandKg * (1 + benchReps / 30);
    const est12RmEquivalent = est1Rm / (1 + 10 / 30);
    workingWeightKg = roundToGymIncrement(
      est12RmEquivalent * exercise.dbBenchRatio * ageComfortFactor
    );
    rationale = `Scaled from your ${input.dbBenchPerHandKg} kg × ${benchReps} DB press benchmark${
      ageYears >= 50 ? ' with joint-safe age scaling' : ''
    }.`;
  } else {
    const safeBw = Math.max(45, Math.min(120, bodyWeightKg || 70));
    workingWeightKg = roundToGymIncrement(
      safeBw * exercise.bodyWeightLoadFactor * expFactor * ageComfortFactor
    );
    rationale =
      trainingExperience === 'beginner' || trainingExperience === 'returning' || ageYears >= 55
        ? 'Conservative starter weight—if Set 1 feels very easy after 12 clean reps, adjust up slightly.'
        : 'Estimated intermediate starting load from your profile—adjust by 2.5 kg after Set 1 if needed.';
  }

  const isExperienced = trainingExperience === 'intermediate' || trainingExperience === 'advanced';
  const warmupKg = roundToGymIncrement(workingWeightKg * 0.6);

  const suggestedSets: SuggestedSetPlan[] = isExperienced
    ? [
        { setNumber: 1, kind: 'Warm-up', reps: 12, weightKg: warmupKg },
        { setNumber: 2, kind: 'Working', reps: 10, weightKg: workingWeightKg },
        { setNumber: 3, kind: 'Working', reps: 10, weightKg: workingWeightKg },
        { setNumber: 4, kind: 'Working', reps: 8, weightKg: workingWeightKg },
      ]
    : [
        { setNumber: 1, kind: 'Working', reps: 10, weightKg: workingWeightKg },
        { setNumber: 2, kind: 'Working', reps: 10, weightKg: workingWeightKg },
      ];

  return {
    workingWeightKg,
    suggestedSets,
    unitNote: exercise.name.toLowerCase().includes('dumbbell') ? 'kg per dumbbell' : 'kg total',
    rationale,
  };
}
