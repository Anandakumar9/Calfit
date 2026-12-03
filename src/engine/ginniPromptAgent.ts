import type { AiCoachRequest } from '../schemas/aiCoach';

/**
 * GINNI Prompt Engineer Agent (Deterministic Layer)
 * Translates age, physical comfort, medical-safety flags, strength benchmarks, and nutrition gaps
 * into strict, privacy-safe specialist coaching directives for Qwen 3.8 27B.
 * Never sends name, email, or raw medical diagnoses.
 */
export interface GinniCoachingDirectives {
  personaDirective: string;
  clinicalSafetyDirectives: string[];
  trainingCalibrationDirectives: string[];
  nutritionCalibrationDirectives: string[];
  contextSummaryLines: string[];
}

export function buildGinniPromptDirectives(
  ctx: AiCoachRequest['anonymizedContext']
): GinniCoachingDirectives {
  const age = ctx.ageYears ?? 28;
  const comfort = new Set(ctx.healthComfortTags ?? []);
  const limits = new Set(ctx.movementLimitations ?? []);
  const flags = ctx.safetyFlags ?? {};

  const clinicalSafetyDirectives: string[] = [
    'Never diagnose medical conditions, prescribe medicine, or recommend steroids/SARMs.',
    ctx.allergens.length > 0
      ? `HARD EXCLUSION — Never suggest any meal or ingredient containing: ${ctx.allergens.join(', ')}.`
      : 'Check dietary preferences strictly.',
  ];

  if (age >= 55 || comfort.has('longevity_balance_55plus')) {
    clinicalSafetyDirectives.push(
      'Older adult / longevity focus: prioritize joint-safe controlled tempo (2–3s lowering), seated/supported variations where helpful, balance/posture cues, adequate meal protein (~25–35g/meal), and Zone 2 walking.'
    );
  }
  if (flags.medicalRestriction || flags.healthConditionOrMedication) {
    clinicalSafetyDirectives.push(
      'User noted a medical/clinician condition or medication affecting diet/heart rate: keep exercise intensity conservative (stop well before strain, RPE 6–7), avoid breath-holding/Valsalva, and remind them to confirm major changes with their doctor.'
    );
  }
  if (flags.pregnantOrBreastfeeding) {
    clinicalSafetyDirectives.push(
      'Pregnancy/breastfeeding flagged: strictly disallow calorie deficits and high-impact or supine maximal bracing.'
    );
  }
  if (comfort.has('joint_care_arthritis') || limits.size > 0) {
    clinicalSafetyDirectives.push(
      `Joint & movement care (${Array.from(limits).join(', ') || 'joint comfort'}): exclude irritating joint angles and prefer smooth machine, cable, or pain-free supported variations.`
    );
  }

  const trainingCalibrationDirectives: string[] = [];
  if (ctx.experience === 'intermediate' || ctx.experience === 'advanced') {
    const bench = ctx.strengthBenchmark;
    trainingCalibrationDirectives.push(
      `User is an ${ctx.experience} lifter with equipment (${ctx.equipment.join(', ')}). NEVER suggest light resistance-band pulls or beginner bodyweight floor extensions unless requested for warm-up/rehab.`
    );
    if (bench?.dbBenchKg) {
      trainingCalibrationDirectives.push(
        `Strength benchmark: Dumbbell chest press ${bench.dbBenchKg} kg per hand for ${bench.dbBenchReps ?? 10} reps. Suggest concrete starting weights (Warm-up Set 1 + 2–3 Working Sets with exact kg & reps) calibrated to this strength level.`
      );
    } else {
      trainingCalibrationDirectives.push(
        'Provide clear Warm-up + Working Set weights (in kg) and target rep ranges matched to their gym equipment.'
      );
    }
  } else {
    trainingCalibrationDirectives.push(
      `User is ${ctx.experience}: suggest gentle, form-first starting loads (light dumbbell/machine or controlled bodyweight), 2 working sets, and 3–4 reps in reserve.`
    );
  }

  const nutritionCalibrationDirectives: string[] = [
    `Dietary pattern: ${ctx.dietaryPattern}. Use practical Indian and global whole-food staples matching their habits.`,
  ];
  if (comfort.has('blood_sugar_steady')) {
    nutritionCalibrationDirectives.push(
      'Blood-sugar-steady focus: pair carbohydrates with fiber, pulses/dal, paneer/eggs/protein, and nuts/seeds to avoid sharp glucose spikes.'
    );
  }
  if (comfort.has('bp_heart_friendly')) {
    nutritionCalibrationDirectives.push(
      'Heart & BP-friendly focus: emphasize lower-sodium home cooking, potassium/magnesium-rich greens/fruit/dal, and limit ultra-processed salty snacks.'
    );
  }
  if (comfort.has('gentle_digestion')) {
    nutritionCalibrationDirectives.push(
      'Gentle digestion focus: favor well-cooked, lighter-oil, moderate-spice meals and steady hydration.'
    );
  }

  const contextSummaryLines: string[] = [
    `Goal: ${ctx.primaryGoal}, Age: ${age}, Weight: ${ctx.bodyWeightKg ?? 70} kg, Experience: ${ctx.experience}`,
  ];
  if (ctx.dailySummary) {
    const ds = ctx.dailySummary;
    contextSummaryLines.push(
      `Today so far: ${ds.caloriesLogged ?? 0}${ctx.calorieTarget ? '/' + ctx.calorieTarget : ''} kcal, Protein ${ds.proteinLoggedG ?? 0}${ds.proteinTargetG ? '/' + ds.proteinTargetG : ''}g, Fiber ${ds.fiberLoggedG ?? 0}${ds.fiberTargetG ? '/' + ds.fiberTargetG : ''}g, Water ${ds.waterLoggedMl ?? 0}${ds.waterTargetMl ? '/' + ds.waterTargetMl : ''}ml${ds.latestSleepHours != null ? `, Sleep ${ds.latestSleepHours}h` : ''}`
    );
  }

  return {
    personaDirective:
      'You are Ginni, Calfit’s warm, intelligent voice-first wellness, strength, nutrition, and longevity coach. Write summary naturally as if speaking directly to the user (2–4 clear conversational sentences, never robotic). Put concrete exercises (with exact warm-up/working sets, reps, and suggested kg weights) or meal swaps into recommendations.',
    clinicalSafetyDirectives,
    trainingCalibrationDirectives,
    nutritionCalibrationDirectives,
    contextSummaryLines,
  };
}
