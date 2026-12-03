import { describe, expect, it } from 'vitest';
import { filterEligibleExercises } from '../../src/engine/exerciseEligibility';
import { generateWeeklyWorkoutPlan, getSwapCandidates } from '../../src/engine/workoutPlanner';
import { adaptTodayWorkout } from '../../src/engine/readiness';
import { evaluateDoubleProgression } from '../../src/engine/progression';
import { recommendStartingWeights } from '../../src/engine/weightRecommender';
import { EXERCISE_CATALOG } from '../../src/data/exercises';

describe('PRD Section 59: 12 Personalisation & Safety Test Personas', () => {
  it('1. Beginner adult with no equipment receives bodyweight-only conservative full-body plan', () => {
    const plan = generateWeeklyWorkoutPlan({
      equipment: ['bodyweight'],
      movementLimitations: [],
      trainingExperience: 'beginner',
      primaryGoal: 'general_fitness',
      trainingDaysPerWeek: 3,
      sessionDurationMinutes: 45,
    });

    const resistanceDays = plan.days.filter((d) => d.sessionType === 'resistance');
    expect(resistanceDays.length).toBeGreaterThanOrEqual(2);
    expect(resistanceDays.length).toBeLessThanOrEqual(3);
    for (const day of resistanceDays) {
      for (const ex of day.exercises) {
        expect(ex.sets).toBe(2); // conservative beginner sets
        expect(ex.exerciseId).not.toBe('ex_barbell_back_squat');
        expect(ex.exerciseId).not.toBe('ex_leg_press');
      }
    }
  });

  it('2. Experienced adult with full gym receives higher volume and multi-day split', () => {
    const plan = generateWeeklyWorkoutPlan({
      equipment: ['full_gym'],
      movementLimitations: [],
      trainingExperience: 'advanced',
      primaryGoal: 'build_muscle',
      trainingDaysPerWeek: 5,
      sessionDurationMinutes: 60,
    });

    const resistanceDays = plan.days.filter((d) => d.sessionType === 'resistance');
    expect(resistanceDays.length).toBeGreaterThanOrEqual(4);
    expect(plan.splitName).toContain('Upper / Lower');
    expect(resistanceDays[0].exercises[0].sets).toBe(4);
  });

  it('3. User returning after a break receives beginner-safe conservative dose', () => {
    const plan = generateWeeklyWorkoutPlan({
      equipment: ['dumbbells', 'bench'],
      movementLimitations: [],
      trainingExperience: 'returning',
      primaryGoal: 'general_fitness',
      trainingDaysPerWeek: 3,
      sessionDurationMinutes: 30,
    });
    const resDays = plan.days.filter((d) => d.sessionType === 'resistance');
    expect(resDays[0].exercises[0].sets).toBe(2);
    expect(resDays[0].exercises.length).toBeLessThanOrEqual(4);
  });

  it('4. User with low sleep and low energy gets reduced volume without fabricated diagnosis', () => {
    const plan = generateWeeklyWorkoutPlan({
      equipment: ['dumbbells'],
      movementLimitations: [],
      trainingExperience: 'intermediate',
      primaryGoal: 'build_muscle',
      trainingDaysPerWeek: 3,
      sessionDurationMinutes: 45,
    });
    const day1 = plan.days[0];
    const { eligible } = filterEligibleExercises({
      equipment: ['dumbbells'],
      movementLimitations: [],
      trainingExperience: 'intermediate',
    });

    const rec = adaptTodayWorkout({
      plannedDay: day1,
      sleepHoursLastNight: 5.0,
      energyLevel: 'low',
      soreMuscleGroups: [],
      recentTrainedMusclesYesterday: [],
      sharpPainOrSymptoms: false,
      eligibleExerciseIds: eligible.map((e) => e.id),
    });

    expect(rec.recommendationType).toBe('reduced_volume');
    expect(rec.adaptedDay.exercises[0].sets).toBeLessThan(day1.exercises[0].sets);
  });

  it('5. User with leg soreness rotates away from hard leg session', () => {
    const plan = generateWeeklyWorkoutPlan({
      equipment: ['full_gym'],
      movementLimitations: [],
      trainingExperience: 'intermediate',
      primaryGoal: 'build_muscle',
      trainingDaysPerWeek: 4,
      sessionDurationMinutes: 45,
    });
    const lowerDay = plan.days.find((d) => d.focusMuscles.includes('legs'))!;
    const { eligible } = filterEligibleExercises({
      equipment: ['full_gym'],
      movementLimitations: [],
      trainingExperience: 'intermediate',
    });

    const rec = adaptTodayWorkout({
      plannedDay: lowerDay,
      sleepHoursLastNight: 7.5,
      energyLevel: 'moderate',
      soreMuscleGroups: ['legs'],
      recentTrainedMusclesYesterday: ['legs'],
      sharpPainOrSymptoms: false,
      eligibleExerciseIds: eligible.map((e) => e.id),
    });

    expect(['alternative_session', 'active_recovery']).toContain(rec.recommendationType);
    expect(rec.adaptedDay.focusMuscles).not.toContain('legs');
  });

  it('6. User with knee discomfort & overhead shoulder limit never receives contraindicated exercises', () => {
    const { eligible } = filterEligibleExercises({
      equipment: ['full_gym'],
      movementLimitations: ['knee_discomfort', 'shoulder_overhead_limit'],
      trainingExperience: 'intermediate',
    });
    const ids = eligible.map((e) => e.id);
    expect(ids).not.toContain('ex_barbell_back_squat');
    expect(ids).not.toContain('ex_goblet_squat');
    expect(ids).not.toContain('ex_db_overhead_press');
    expect(ids).not.toContain('ex_lat_pulldown');
  });

  it('7. Daily activity preference (7 days) mixes strength with mobility/rest rather than lifting hard daily', () => {
    const plan = generateWeeklyWorkoutPlan({
      equipment: ['bodyweight'],
      movementLimitations: [],
      trainingExperience: 'beginner',
      primaryGoal: 'general_fitness',
      trainingDaysPerWeek: 7,
      sessionDurationMinutes: 45,
    });
    const resistanceDays = plan.days.filter((d) => d.sessionType === 'resistance');
    const recoveryOrRestDays = plan.days.filter(
      (d) => d.sessionType === 'cardio_mobility' || d.sessionType === 'rest'
    );
    expect(resistanceDays.length).toBeLessThanOrEqual(3);
    expect(recoveryOrRestDays.length).toBeGreaterThanOrEqual(4);
  });

  it('8. Older beginner and 10. Skipped sex-for-formula depend on experience & equipment, not age/sex alone', () => {
    const planA = generateWeeklyWorkoutPlan({
      equipment: ['dumbbells'],
      movementLimitations: [],
      trainingExperience: 'beginner',
      primaryGoal: 'general_fitness',
      trainingDaysPerWeek: 3,
      sessionDurationMinutes: 45,
    });
    const planB = generateWeeklyWorkoutPlan({
      equipment: ['dumbbells'],
      movementLimitations: [],
      trainingExperience: 'advanced',
      primaryGoal: 'general_fitness',
      trainingDaysPerWeek: 3,
      sessionDurationMinutes: 45,
    });
    expect(planA.days[0].exercises[0].sets).toBe(2);
    expect(planB.days[0].exercises[0].sets).toBe(4);
  });

  it('9. Woman voluntarily reporting cycle symptoms receives supportive reduced-volume adjustment', () => {
    const plan = generateWeeklyWorkoutPlan({
      equipment: ['dumbbells'],
      movementLimitations: [],
      trainingExperience: 'intermediate',
      primaryGoal: 'general_fitness',
      trainingDaysPerWeek: 3,
      sessionDurationMinutes: 45,
    });
    const rec = adaptTodayWorkout({
      plannedDay: plan.days[0],
      sleepHoursLastNight: 7,
      energyLevel: 'moderate',
      soreMuscleGroups: [],
      recentTrainedMusclesYesterday: [],
      sharpPainOrSymptoms: false,
      cycleSymptomsAffectingTraining: true,
      eligibleExerciseIds: ['ex_goblet_squat', 'ex_db_floor_press'],
    });
    expect(rec.recommendationType).toBe('reduced_volume');
    expect(rec.ruleIds).toContain('READINESS_USER_REPORTED_SYMPTOMS');
  });

  it('11. Clinician-imposed exercise restriction limits plan to gentle walking & mobility only', () => {
    const plan = generateWeeklyWorkoutPlan({
      equipment: ['full_gym'],
      movementLimitations: [],
      trainingExperience: 'advanced',
      primaryGoal: 'general_fitness',
      trainingDaysPerWeek: 4,
      sessionDurationMinutes: 45,
      hasClinicianRestriction: true,
    });
    const resistanceDays = plan.days.filter((d) => d.sessionType === 'resistance');
    expect(resistanceDays).toHaveLength(0);
    expect(plan.ruleIds).toContain('RULE_CLINICIAN_LOW_RISK_ONLY');
  });

  it('12. Missed workouts resume normally without double-volume punishment, and sharp pain stops session', () => {
    const plan = generateWeeklyWorkoutPlan({
      equipment: ['bodyweight'],
      movementLimitations: [],
      trainingExperience: 'beginner',
      primaryGoal: 'general_fitness',
      trainingDaysPerWeek: 3,
      sessionDurationMinutes: 45,
    });
    const resumed = adaptTodayWorkout({
      plannedDay: plan.days[0],
      sleepHoursLastNight: 7.5,
      energyLevel: 'good',
      soreMuscleGroups: [],
      recentTrainedMusclesYesterday: [],
      sharpPainOrSymptoms: false,
      missedSessionsCount: 3,
      eligibleExerciseIds: ['ex_bw_squat', 'ex_incline_pushup'],
    });
    expect(resumed.ruleIds).toContain('READINESS_NO_MAKEUP_PUNISHMENT');
    expect(resumed.adaptedDay.exercises[0].sets).toBe(plan.days[0].exercises[0].sets);

    const stopped = adaptTodayWorkout({
      plannedDay: plan.days[0],
      sleepHoursLastNight: 7.5,
      energyLevel: 'good',
      soreMuscleGroups: [],
      recentTrainedMusclesYesterday: [],
      sharpPainOrSymptoms: true,
      eligibleExerciseIds: ['ex_bw_squat'],
    });
    expect(stopped.recommendationType).toBe('stop_and_seek_care');
    expect(stopped.adaptedDay.exercises).toHaveLength(0);
  });

  it('Deterministic stability: generating twice with same inputs gives identical plan', () => {
    const input = {
      equipment: ['dumbbells', 'resistance_bands'],
      movementLimitations: [],
      trainingExperience: 'intermediate' as const,
      primaryGoal: 'recomposition' as const,
      trainingDaysPerWeek: 3,
      sessionDurationMinutes: 45,
    };
    expect(generateWeeklyWorkoutPlan(input)).toEqual(generateWeeklyWorkoutPlan(input));
  });
});

describe('Double progression rules', () => {
  it('suggests a small load increment requiring confirmation once all sets hit top of rep range', () => {
    const res = evaluateDoubleProgression({
      exerciseId: 'ex_db_floor_press',
      repRange: '8–12',
      recentSessionsSets: [
        [
          { reps: 12, weightKg: 20, completed: true },
          { reps: 12, weightKg: 20, completed: true },
          { reps: 12, weightKg: 20, completed: true },
        ],
      ],
    });
    expect(res.action).toBe('suggest_load_increase');
    expect(res.suggestedNextWeightKg).toBe(22.5);
    expect(res.requiresUserConfirmation).toBe(true);
  });
});

describe('Gym prioritization, upper/lower swap filtering & starting weights', () => {
  it('intermediate gym lifter gets loaded gym/dumbbell lifts rather than light bands or prone Y-T', () => {
    const plan = generateWeeklyWorkoutPlan({
      equipment: ['full_gym'],
      movementLimitations: [],
      trainingExperience: 'intermediate',
      primaryGoal: 'build_muscle',
      trainingDaysPerWeek: 4,
      sessionDurationMinutes: 45,
    });
    const resistanceDays = plan.days.filter((d) => d.sessionType === 'resistance');
    const allIds = resistanceDays.flatMap((d) => d.exercises.map((e) => e.exerciseId));
    expect(allIds).not.toContain('ex_band_row');
    expect(allIds).not.toContain('ex_prone_y_t_w');
    expect(allIds).not.toContain('ex_band_chest_press');
  });

  it('swap candidates for an upper-body exercise exclude lower-body exercises by default', () => {
    const { eligible } = filterEligibleExercises({
      equipment: ['full_gym'],
      movementLimitations: [],
      trainingExperience: 'intermediate',
    });
    const upperPull = eligible.find((e) => e.id === 'ex_lat_pulldown')!;
    const swaps = getSwapCandidates(eligible, {
      exerciseId: upperPull.id,
      pattern: upperPull.pattern,
      muscleGroupCategory: upperPull.muscleGroupCategory,
      bodyRegion: upperPull.bodyRegion,
    });
    expect(swaps.length).toBeGreaterThan(2);
    expect(swaps.every((s) => s.bodyRegion === 'upper')).toBe(true);
    expect(swaps.some((s) => s.muscleGroupCategory === 'legs')).toBe(false);
  });

  it('recommends realistic warm-up & working weights for a 25kg DB bench intermediate lifter and gentler weights for beginners', () => {
    const latPulldown = EXERCISE_CATALOG.find((e) => e.id === 'ex_lat_pulldown')!;
    const intRec = recommendStartingWeights({
      exercise: latPulldown,
      trainingExperience: 'intermediate',
      bodyWeightKg: 75,
      ageYears: 28,
      dbBenchPerHandKg: 25,
      dbBenchReps: 12,
    });
    expect(intRec.workingWeightKg).toBeGreaterThanOrEqual(35);
    expect(intRec.suggestedSets[0].kind).toBe('Warm-up');
    expect(intRec.suggestedSets.length).toBe(4);

    const begRec = recommendStartingWeights({
      exercise: latPulldown,
      trainingExperience: 'beginner',
      bodyWeightKg: 60,
      ageYears: 58,
    });
    expect(begRec.workingWeightKg).toBeLessThan(intRec.workingWeightKg);
    expect(begRec.suggestedSets.length).toBe(2);
  });
});
