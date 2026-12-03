import type { BodyRegion, ExerciseCatalogItem, ExerciseMotionKey } from '../data/exercises';
import { filterEligibleExercises, type EligibilityContext } from './exerciseEligibility';

export interface PlannedExerciseDose {
  exerciseId: string;
  name: string;
  muscleGroupCategory: ExerciseCatalogItem['muscleGroupCategory'];
  bodyRegion?: BodyRegion;
  pattern: ExerciseCatalogItem['pattern'];
  motionKey?: ExerciseMotionKey;
  sets: number;
  repRange: string;
  targetEffort: string;
  restSeconds: number;
  instructions: string;
}

export interface PlannedWorkoutDay {
  dayIndex: number; // 0 = Day 1 ... 6 = Day 7
  dayLabel: string;
  sessionType: 'resistance' | 'cardio_mobility' | 'rest';
  title: string;
  focusMuscles: string[];
  warmupMinutes: number;
  exercises: PlannedExerciseDose[];
  rationale: string;
}

export interface WeeklyWorkoutPlan {
  programmeVersion: string;
  splitName: string;
  days: PlannedWorkoutDay[];
  safetyNotices: string[];
  ruleIds: string[];
}

export interface PlannerInput extends EligibilityContext {
  primaryGoal:
    | 'lose_fat'
    | 'build_muscle'
    | 'recomposition'
    | 'general_fitness'
    | 'maintain'
    | 'strength_endurance';
  trainingDaysPerWeek: number;
  sessionDurationMinutes: number;
  prefersDailyMovement?: boolean;
  rotationSeed?: number;
}

function scoreExerciseForUser(
  ex: ExerciseCatalogItem,
  experience: PlannerInput['trainingExperience'],
  equipment: string[]
): number {
  const hasGymGear = equipment.some((eq) =>
    ['full_gym', 'dumbbells', 'barbell_plates', 'bench', 'pullup_bar'].includes(eq)
  );
  const isExperienced = experience === 'intermediate' || experience === 'advanced';
  let score = 0;

  if (hasGymGear) {
    // Prefer loaded gym / dumbbell / cable equipment over bodyweight or resistance bands
    if (!ex.isBodyweightOnly) score += 20;
    if (ex.equipmentRequired.includes('full_gym') || ex.equipmentRequired.includes('dumbbells')) {
      score += 10;
    }
    if (
      ex.equipmentRequired.length === 1 &&
      (ex.equipmentRequired[0] === 'resistance_bands' || ex.equipmentRequired[0] === 'bodyweight')
    ) {
      score -= 15;
    }
  }

  if (isExperienced) {
    if (ex.difficulty === 'intermediate' || ex.difficulty === 'advanced') score += 12;
  } else {
    if (ex.beginnerSuitable) score += 8;
  }

  return score;
}

function pickByPattern(
  pool: ExerciseCatalogItem[],
  patterns: ExerciseCatalogItem['pattern'][],
  seed: number,
  usedIds: Set<string>,
  experience: PlannerInput['trainingExperience'],
  equipment: string[]
): ExerciseCatalogItem | null {
  const candidates = pool.filter((e) => patterns.includes(e.pattern) && !usedIds.has(e.id));
  if (candidates.length === 0) return null;

  // Sort strictly by suitability score (highest first), using seed only among top-tier ties
  const ranked = [...candidates].sort(
    (a, b) => scoreExerciseForUser(b, experience, equipment) - scoreExerciseForUser(a, experience, equipment)
  );
  const topScore = scoreExerciseForUser(ranked[0], experience, equipment);
  const topTier = ranked.filter((e) => scoreExerciseForUser(e, experience, equipment) >= topScore - 2);
  const chosen = topTier[seed % topTier.length];
  usedIds.add(chosen.id);
  return chosen;
}

/**
 * Returns swap candidates strictly filtered to the same body region (e.g. upper stays upper, lower stays lower),
 * sorted with exact matching movement pattern first unless showAll is explicitly enabled.
 */
export function getSwapCandidates(
  eligible: ExerciseCatalogItem[],
  current: { exerciseId: string; pattern: string; muscleGroupCategory: string; bodyRegion?: BodyRegion },
  showAll = false
): ExerciseCatalogItem[] {
  const currentCatalog = eligible.find((e) => e.id === current.exerciseId);
  const targetRegion: BodyRegion =
    current.bodyRegion ??
    currentCatalog?.bodyRegion ??
    (current.muscleGroupCategory === 'legs'
      ? 'lower'
      : current.muscleGroupCategory === 'push' || current.muscleGroupCategory === 'pull'
        ? 'upper'
        : current.muscleGroupCategory === 'core'
          ? 'core'
          : 'cardio_mobility');

  const filtered = eligible.filter((e) => {
    if (e.id === current.exerciseId) return false;
    if (showAll) return true;
    return e.bodyRegion === targetRegion;
  });

  return filtered.sort((a, b) => {
    const aSamePattern = a.pattern === current.pattern ? 1 : 0;
    const bSamePattern = b.pattern === current.pattern ? 1 : 0;
    if (aSamePattern !== bSamePattern) return bSamePattern - aSamePattern;
    return Number(Boolean(a.isBodyweightOnly)) - Number(Boolean(b.isBodyweightOnly));
  });
}

function buildDose(
  ex: ExerciseCatalogItem,
  experience: PlannerInput['trainingExperience'],
  goal: PlannerInput['primaryGoal']
): PlannedExerciseDose {
  if (ex.muscleGroupCategory === 'cardio_mobility') {
    return {
      exerciseId: ex.id,
      name: ex.name,
      muscleGroupCategory: ex.muscleGroupCategory,
      bodyRegion: ex.bodyRegion,
      pattern: ex.pattern,
      motionKey: ex.motionKey,
      sets: 1,
      repRange: '15–25 min',
      targetEffort: 'Easy conversational pace',
      restSeconds: 0,
      instructions: ex.instructions,
    };
  }

  const isBeginner = experience === 'beginner' || experience === 'returning';
  const sets = isBeginner ? 2 : experience === 'intermediate' ? 3 : 4;
  const repRange =
    goal === 'strength_endurance' && !isBeginner
      ? '6–10'
      : goal === 'build_muscle'
      ? '8–12'
      : '8–12';
  const targetEffort = isBeginner ? '3–4 RIR (stop well before strain)' : '1–3 RIR';
  const restSeconds = ex.pattern === 'squat' || ex.pattern === 'hinge' ? 90 : 75;

  return {
    exerciseId: ex.id,
    name: ex.name,
    muscleGroupCategory: ex.muscleGroupCategory,
    bodyRegion: ex.bodyRegion,
    pattern: ex.pattern,
    motionKey: ex.motionKey,
    sets,
    repRange,
    targetEffort,
    restSeconds,
    instructions: ex.instructions,
  };
}

/**
 * Pure deterministic weekly workout builder.
 * Never uses age or sex alone to set training level; responds to experience, equipment, limitations, and schedule.
 */
export function generateWeeklyWorkoutPlan(input: PlannerInput): WeeklyWorkoutPlan {
  const { eligible } = filterEligibleExercises(input);
  const lowRiskOnly = Boolean(
    input.hasClinicianRestriction || input.isMinor || input.isPregnantOrBreastfeeding
  );
  const seed = input.rotationSeed ?? 0;
  const safetyNotices: string[] = [
    'Stop any movement immediately if you feel sharp pain, dizziness, chest pain, or unusual breathlessness.',
  ];
  const ruleIds: string[] = ['RULE_EQUIPMENT_FILTER', 'RULE_LIMITATION_FILTER'];

  if (lowRiskOnly) {
    ruleIds.push('RULE_CLINICIAN_LOW_RISK_ONLY');
    safetyNotices.push(
      'Because a medical restriction, pregnancy, or youth flag was noted, intense resistance programming is paused; only gentle walking and mobility are scheduled.'
    );
  }

  const isBeginner = input.trainingExperience === 'beginner' || input.trainingExperience === 'returning';
  // Even if user prefers daily activity (6-7 days), beginners/moderate schedules cap hard lifting at 2-3 days + mix cardio/mobility!
  const requestedDays = Math.min(7, Math.max(0, input.trainingDaysPerWeek));
  const maxResistanceDays = lowRiskOnly
    ? 0
    : isBeginner
    ? Math.min(3, Math.max(2, requestedDays))
    : input.trainingExperience === 'intermediate'
    ? Math.min(4, Math.max(2, requestedDays))
    : Math.min(5, Math.max(2, requestedDays));

  if (requestedDays >= 6 && !lowRiskOnly) {
    ruleIds.push('RULE_DAILY_ACTIVITY_RECOVERY_CAP');
  }

  let splitName = 'Balanced Full-Body Starter';
  if (lowRiskOnly) {
    splitName = 'Gentle Movement & Mobility';
  } else if (isBeginner) {
    splitName = `${maxResistanceDays}-Day Conservative Full-Body`;
  } else if (maxResistanceDays >= 4) {
    splitName = `${maxResistanceDays}-Day Upper / Lower Split`;
  } else {
    splitName = `${maxResistanceDays}-Day Full-Body Strength`;
  }

  const maxExercisesPerSession =
    input.sessionDurationMinutes <= 20 ? 3 : input.sessionDurationMinutes <= 30 ? 4 : 5;

  const days: PlannedWorkoutDay[] = [];
  const resistanceScheduleIndices =
    maxResistanceDays === 0
      ? new Set<number>()
      : maxResistanceDays === 2
      ? new Set([0, 3])
      : maxResistanceDays === 3
      ? new Set([0, 2, 4])
      : maxResistanceDays === 4
      ? new Set([0, 1, 3, 4])
      : new Set([0, 1, 2, 4, 5]);

  let resCount = 0;

  for (let d = 0; d < 7; d++) {
    const dayLabel = `Day ${d + 1}`;
    const isResistanceDay = resistanceScheduleIndices.has(d);

    if (isResistanceDay) {
      const usedIds = new Set<string>();
      const sessionExercises: ExerciseCatalogItem[] = [];
      const isUpperLower = !isBeginner && maxResistanceDays >= 4;
      const isUpper = isUpperLower && resCount % 2 === 0;
      const isLower = isUpperLower && resCount % 2 === 1;

      if (isUpper) {
        const p1 = pickByPattern(eligible, ['push'], seed + resCount, usedIds, input.trainingExperience, input.equipment);
        const l1 = pickByPattern(eligible, ['pull'], seed + resCount, usedIds, input.trainingExperience, input.equipment);
        const p2 = pickByPattern(eligible, ['push'], seed + resCount + 1, usedIds, input.trainingExperience, input.equipment);
        const l2 = pickByPattern(eligible, ['pull'], seed + resCount + 1, usedIds, input.trainingExperience, input.equipment);
        const c1 = pickByPattern(eligible, ['core'], seed + resCount, usedIds, input.trainingExperience, input.equipment);
        [p1, l1, p2, l2, c1].forEach((x) => x && sessionExercises.push(x));
      } else if (isLower) {
        const s1 = pickByPattern(eligible, ['squat'], seed + resCount, usedIds, input.trainingExperience, input.equipment);
        const h1 = pickByPattern(eligible, ['hinge'], seed + resCount, usedIds, input.trainingExperience, input.equipment);
        const lu = pickByPattern(eligible, ['lunge', 'squat'], seed + resCount + 1, usedIds, input.trainingExperience, input.equipment);
        const c1 = pickByPattern(eligible, ['core'], seed + resCount + 1, usedIds, input.trainingExperience, input.equipment);
        [s1, h1, lu, c1].forEach((x) => x && sessionExercises.push(x));
      } else {
        // Full-body session covering balanced movement patterns
        const sq = pickByPattern(eligible, ['squat', 'lunge'], seed + resCount, usedIds, input.trainingExperience, input.equipment);
        const pu = pickByPattern(eligible, ['push'], seed + resCount, usedIds, input.trainingExperience, input.equipment);
        const hg = pickByPattern(eligible, ['hinge'], seed + resCount, usedIds, input.trainingExperience, input.equipment);
        const pl = pickByPattern(eligible, ['pull'], seed + resCount, usedIds, input.trainingExperience, input.equipment);
        const cr = pickByPattern(eligible, ['core'], seed + resCount, usedIds, input.trainingExperience, input.equipment);
        [sq, pu, hg, pl, cr].forEach((x) => x && sessionExercises.push(x));
      }

      const trimmed = sessionExercises.slice(0, maxExercisesPerSession);
      const focusMuscles = Array.from(
        new Set(trimmed.map((e) => e.muscleGroupCategory))
      );
      const title = isUpper
        ? 'Upper Body Strength'
        : isLower
        ? 'Lower Body & Core'
        : `Full-Body Session ${resCount + 1}`;

      resCount += 1;

      days.push({
        dayIndex: d,
        dayLabel,
        sessionType: 'resistance',
        title,
        focusMuscles,
        warmupMinutes: 5,
        exercises: trimmed.map((e) => buildDose(e, input.trainingExperience, input.primaryGoal)),
        rationale: isBeginner
          ? 'Conservative full-body volume (2 working sets, 3–4 RIR) matched to your equipment and movement comfort.'
          : `Structured ${title.toLowerCase()} matched to ${input.sessionDurationMinutes}-min schedule and equipment.`,
      });
    } else if (requestedDays >= 5 || lowRiskOnly) {
      // Active recovery / walking / mobility on non-lifting days for high-frequency preference
      const recoveryItems = eligible
        .filter((e) => e.muscleGroupCategory === 'cardio_mobility')
        .slice(0, 2);
      days.push({
        dayIndex: d,
        dayLabel,
        sessionType: d === 6 ? 'rest' : 'cardio_mobility',
        title: d === 6 ? 'Planned Rest Day' : 'Active Recovery & Mobility',
        focusMuscles: ['cardio_mobility'],
        warmupMinutes: 0,
        exercises:
          d === 6
            ? []
            : recoveryItems.map((e) => buildDose(e, input.trainingExperience, input.primaryGoal)),
        rationale:
          d === 6
            ? 'Dedicated rest day supports tissue recovery and consistent weekly adherence.'
            : 'Light walking and mobility satisfy daily movement without overloading sore muscles.',
      });
    } else {
      days.push({
        dayIndex: d,
        dayLabel,
        sessionType: 'rest',
        title: 'Rest & Recovery Day',
        focusMuscles: [],
        warmupMinutes: 0,
        exercises: [],
        rationale: 'Planned recovery day between strength sessions.',
      });
    }
  }

  return {
    programmeVersion: '1.0.0',
    splitName,
    days,
    safetyNotices,
    ruleIds,
  };
}
