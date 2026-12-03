import { EDUCATIONAL_TOPICS } from '../data/education';
import { FOOD_CATALOG } from '../data/foods';
import { EXERCISE_CATALOG } from '../data/exercises';
import { findFoodAllergenConflicts } from './nutrition';
import { buildGinniPromptDirectives } from './ginniPromptAgent';
import {
  aiCoachResponseSchema,
  type AiAction,
  type AiCoachRequest,
  type AiCoachResponse,
} from '../schemas/aiCoach';

const UNSAFE_OUTPUT_PATTERNS = [
  /\b(steroid|sarm|ostarine|trenbolone|clenbuterol|anavar|dianabol)\b/i,
  /\bprescrib(e|ing)\b/i,
  /\bdiagnos(e|is)\b/i,
  /\b(500|600|700|800)\s*kcal\b/i,
  /\btestosterone\s*(is|level|score)\s*\d+/i,
];

const CLINICAL_ESCALATION_PATTERNS = [
  /\b(chest pain|fainting|dizzy|dizziness|breathless|pregnant|pregnancy|eating disorder|anorexia|bulimia|diabetes|kidney|heart disease|steroid|sarm|testosterone|thyroid|medication|injury|sharp pain)\b/i,
];

/**
 * Strips all PII and free-text health/stress notes before any AI request.
 */
export function buildPrivacyMinimizedCoachContext(params: {
  primaryGoal: string;
  experience: string;
  dietaryPattern: string;
  allergens: string[];
  equipment: string[];
  calorieTarget?: number;
  eligibleFoodIds: string[];
  eligibleExerciseIds: string[];
  ageYears?: number;
  bodyWeightKg?: number;
  healthComfortTags?: string[];
  movementLimitations?: string[];
  safetyFlags?: Record<string, boolean>;
  language?: 'en' | 'hi' | 'te' | 'ta' | 'kn' | 'mr' | 'bn';
  strengthBenchmark?: { dbBenchKg?: number; dbBenchReps?: number };
  dailySummary?: AiCoachRequest['anonymizedContext']['dailySummary'];
  recentHistory?: AiCoachRequest['anonymizedContext']['recentHistory'];
}): AiCoachRequest['anonymizedContext'] {
  return {
    primaryGoal: params.primaryGoal,
    experience: params.experience,
    dietaryPattern: params.dietaryPattern,
    allergens: params.allergens,
    equipment: params.equipment,
    calorieTarget: params.calorieTarget,
    eligibleFoodIds: params.eligibleFoodIds.slice(0, 30),
    eligibleExerciseIds: params.eligibleExerciseIds.slice(0, 30),
    ageYears: params.ageYears,
    bodyWeightKg: params.bodyWeightKg,
    healthComfortTags: params.healthComfortTags,
    movementLimitations: params.movementLimitations,
    safetyFlags: params.safetyFlags,
    language: params.language,
    strengthBenchmark: params.strengthBenchmark,
    dailySummary: params.dailySummary,
    recentHistory: params.recentHistory,
  };
}

/**
 * Validates any raw AI output against strict Zod schema, catalogue ID allow-lists,
 * declared allergen exclusions, and non-medical safety guardrails.
 */
export function validateAndSanitizeAiResponse(
  rawCandidate: unknown,
  ctx: AiCoachRequest['anonymizedContext']
): AiCoachResponse | null {
  const parsed = aiCoachResponseSchema.safeParse(rawCandidate);
  if (!parsed.success) return null;

  const data = parsed.data;
  const combinedText = [data.summary, ...data.recommendations, ...data.safetyNotes].join(' ');
  if (UNSAFE_OUTPUT_PATTERNS.some((re) => re.test(combinedText))) {
    return null;
  }

  const allowedFoods = new Set(ctx.eligibleFoodIds);
  const allowedExercises = new Set(ctx.eligibleExerciseIds);

  const safeFoodIds = data.recommendedFoodIds.filter((id) => {
    if (!allowedFoods.has(id)) return false;
    const food = FOOD_CATALOG.find((f) => f.id === id);
    if (!food) return false;
    return findFoodAllergenConflicts(food, ctx.allergens).length === 0;
  });

  const safeExerciseIds = data.recommendedExerciseIds.filter((id) => allowedExercises.has(id));

  return {
    ...data,
    recommendedFoodIds: safeFoodIds,
    recommendedExerciseIds: safeExerciseIds,
    actions: data.actions ?? [],
    needsUserConfirmation: true,
  };
}

/**
 * Extracts deterministic in-app actions when a user asks Ginni to update goals/weight,
 * refresh 7-day meal or workout plans, or log hydration.
 */
export function extractDeterministicCoachActions(question: string): AiAction[] {
  const lower = question.toLowerCase();
  const actions: AiAction[] = [];

  const ageMatch = lower.match(/\b(\d{2})\s*(?:years?|yrs?)\b|age\s*(?:is)?\s*(\d{2})\b/);
  const currentWeightMatch = lower.match(/(?:around|weighs?|current(?:ly)?|weight(?:\s+is)?)\s*(\d{2,3}(?:\.\d)?)\s*(?:kg)?\b/);
  const targetRangeMatch = lower.match(/(?:come\s+(?:around|down\s+to)|target|goal\s+weight|reach|to)\s*(?:like\s+a?\s*)?(\d{2,3})(?:\s*(?:to|-)\s*(\d{2,3}))?\s*(?:kg)?\b/);

  const wantsFatLoss = /(lose\s+(?:some\s+)?(?:fat|weight)|fat\s+loss|weight\s+loss|kam\s+karna|reduce\s+weight)/.test(lower);
  const wantsMuscle = /(build\s+muscle|gain\s+muscle|muscle\s+gain|toned)/.test(lower);
  const wantsPlan = /(plan|meal\s+plan|diet\s+plan|workout\s+plan|schedule|bana)/.test(lower);

  const ageYears = Number(ageMatch?.[1] ?? ageMatch?.[2]);
  const currentWeightKg = Number(currentWeightMatch?.[1]);
  const goalLow = Number(targetRangeMatch?.[1]);
  const goalHigh = Number(targetRangeMatch?.[2]);
  const goalWeightKg =
    goalLow >= 35 && goalLow <= 200
      ? goalHigh >= 35 && goalHigh <= 200
        ? Math.round(((goalLow + goalHigh) / 2) * 10) / 10
        : goalLow
      : undefined;

  if (
    (ageYears >= 18 && ageYears <= 105) ||
    (currentWeightKg >= 35 && currentWeightKg <= 250) ||
    goalWeightKg !== undefined
  ) {
    actions.push({
      type: 'update_profile_goal',
      label: 'Update profile targets',
      ...(ageYears >= 18 && ageYears <= 105 ? { ageYears } : {}),
      ...(currentWeightKg >= 35 && currentWeightKg <= 250 ? { currentWeightKg } : {}),
      ...(goalWeightKg !== undefined ? { goalWeightKg } : {}),
      primaryGoal:
        wantsFatLoss && wantsMuscle
          ? 'recomposition'
          : wantsFatLoss
            ? 'lose_fat'
            : wantsMuscle
              ? 'build_muscle'
              : undefined,
    });
  }

  if (wantsPlan || goalWeightKg !== undefined || /(meal|diet)\s*(?:swap|plan|refresh|update)/.test(lower)) {
    actions.push({ type: 'regenerate_meal_plan', label: 'Refresh 7-day meal plan' });
  }
  if (wantsPlan || /(workout|exercise|training)\s*(?:plan|refresh|update)/.test(lower)) {
    actions.push({ type: 'regenerate_workout_plan', label: 'Refresh workout plan' });
  }

  const waterMatch = lower.match(/(?:log|add|drank|drink)\s*(\d{2,4})\s*ml\s*water|(\d+)\s*glass(?:es)?\s*(?:of\s+)?water/);
  if (waterMatch) {
    const ml = waterMatch[1] ? Number(waterMatch[1]) : Number(waterMatch[2]) * 250;
    if (ml >= 50 && ml <= 2000) {
      actions.push({ type: 'log_water', waterMl: ml, label: `Log ${ml} ml water` });
    }
  }

  return actions.slice(0, 4);
}

/**
 * 100% deterministic, zero-cost fallback coach that works offline or when free AI quota is exhausted.
 */
export function buildDeterministicCoachResponse(req: AiCoachRequest): AiCoachResponse {
  const q = req.question.toLowerCase();
  const ctx = req.anonymizedContext;

  if (CLINICAL_ESCALATION_PATTERNS.some((re) => re.test(req.question))) {
    const hormoneTopic = EDUCATIONAL_TOPICS.find((t) => t.id === 'edu_androgens_hormones');
    return {
      summary:
        'Calfit is a general fitness and wellness companion, not a doctor, dietitian, or endocrinologist. For medical conditions, injuries, pregnancy, medications, or hormone testing/symptoms, please consult a qualified healthcare professional.',
      recommendations: [
        'Keep training and nutrition conservative until a clinician gives personalised guidance.',
        'Focus on foundational habits: steady sleep, balanced whole foods, and gentle movement if cleared.',
      ],
      assumptions: ['Based on Calfit general safety policy (non-clinical scope).'],
      safetyNotes: [
        'Do not use supplements, SARMs, or unprescribed hormones.',
        'Stop exercising immediately if experiencing chest pain, dizziness, or sharp pain.',
      ],
      sourceIds: hormoneTopic ? [hormoneTopic.id] : ['edu_energy_macros'],
      recommendedFoodIds: [],
      recommendedExerciseIds: [],
      actions: [],
      needsUserConfirmation: true,
      providerUsed: 'deterministic_safety_fallback',
    };
  }

  if (q.includes('vitamin') || q.includes('mineral') || q.includes('b12') || q.includes('vitamin d') || q.includes('iron') || q.includes('calcium')) {
    return {
      summary:
        'Vitamins and minerals work best from varied whole foods first. Common nutrients to pay attention to include Vitamin D, Vitamin B12 (especially in vegetarian/vegan diets), iron, calcium, and magnesium.',
      recommendations: [
        'Include colourful vegetables, fruits, pulses/dal, seeds, and dairy or fortified foods across the week.',
        'If you follow a vegetarian or vegan diet, discuss Vitamin B12 and Vitamin D blood checks with a doctor before taking supplements.',
        'Pair iron-rich plant foods (spinach, lentils, chana) with Vitamin C (lemon, amla, citrus) to aid absorption.',
      ],
      assumptions: [`Dietary pattern: ${ctx.dietaryPattern}`, 'Educational nutrition guidance only.'],
      safetyNotes: ['Do not take high-dose supplements without clinician lab testing and guidance.'],
      sourceIds: ['edu_energy_macros'],
      recommendedFoodIds: [],
      recommendedExerciseIds: [],
      actions: [],
      needsUserConfirmation: true,
      providerUsed: 'deterministic_knowledge_engine',
    };
  }

  if (req.topicHint === 'meal_swap' || q.includes('food') || q.includes('meal') || q.includes('protein')) {
    const safeChoices = FOOD_CATALOG.filter(
      (f) => ctx.eligibleFoodIds.includes(f.id) && findFoodAllergenConflicts(f, ctx.allergens).length === 0
    ).slice(0, 3);

    return {
      summary: `Here are allergy-safe food ideas matching your ${ctx.dietaryPattern} preference${
        ctx.allergens.length > 0 ? ` (strictly excluding ${ctx.allergens.join(', ')})` : ''
      }.`,
      recommendations: safeChoices.map(
        (f) =>
          `${f.name}: ~${f.caloriesKcal} kcal, ${f.proteinG}g protein, ${f.fibreG}g fibre per ${f.servingUnit} (${f.sourceName}).`
      ),
      assumptions: [
        `Dietary pattern: ${ctx.dietaryPattern}`,
        ctx.calorieTarget ? `Daily estimate target: ~${ctx.calorieTarget} kcal` : 'General balanced meal focus',
      ],
      safetyNotes: ['All values are approximate; verify packaged labels for cross-contact if severely allergic.'],
      sourceIds: ['edu_energy_macros'],
      recommendedFoodIds: safeChoices.map((f) => f.id),
      recommendedExerciseIds: [],
      actions: [],
      needsUserConfirmation: true,
      providerUsed: 'deterministic_rules_engine',
    };
  }

  if (req.topicHint === 'workout_swap' || q.includes('workout') || q.includes('exercise') || q.includes('sore') || q.includes('weight') || q.includes('lat') || q.includes('chest')) {
    const directives = buildGinniPromptDirectives(ctx);
    const safeExercises = EXERCISE_CATALOG.filter(
      (e) =>
        ctx.eligibleExerciseIds.includes(e.id) &&
        (!(ctx.experience === 'intermediate' || ctx.experience === 'advanced') || !e.isBodyweightOnly)
    ).slice(0, 3);
    const fallbackPool =
      safeExercises.length > 0
        ? safeExercises
        : EXERCISE_CATALOG.filter((e) => ctx.eligibleExerciseIds.includes(e.id)).slice(0, 3);

    return {
      summary: `Based on your ${ctx.experience} level and available equipment (${ctx.equipment.join(', ')}), here are tailored exercises matched to your comfort and strength.`,
      recommendations: fallbackPool.map(
        (e) => `${e.name} (${e.primaryMuscles.join(', ')}): ${e.instructions}`
      ),
      assumptions: [
        ...directives.trainingCalibrationDirectives.slice(0, 2),
        'Stopping 1–3 repetitions before failure keeps recovery steady.',
      ],
      safetyNotes: ['Stop any movement that causes sharp joint pain or dizziness.'],
      sourceIds: ['edu_resistance_progression'],
      recommendedFoodIds: [],
      recommendedExerciseIds: fallbackPool.map((e) => e.id),
      actions: [],
      needsUserConfirmation: true,
      providerUsed: 'deterministic_rules_engine',
    };
  }

  return {
    summary: `Your current plan aligns around ${ctx.primaryGoal.replace('_', ' ')} at a ${ctx.experience} training pace with ${ctx.dietaryPattern} nutrition.`,
    recommendations: [
      'Prioritise consistent protein and fibre across meals rather than hitting exact calorie digits.',
      'Adjust today’s workout volume downward if sleep was short or muscles feel noticeably sore.',
      'Log sets with clean form and confirm small weight increases only after hitting top reps across all sets.',
    ],
    assumptions: [
      'Targets are starting estimates derived from your confirmed profile.',
      'Allergens and movement limitations remain locked as hard exclusions.',
    ],
    safetyNotes: ['Calfit does not replace medical or clinical nutrition advice.'],
    sourceIds: ['edu_energy_macros', 'edu_resistance_progression', 'edu_sleep_hydration'],
    recommendedFoodIds: [],
    recommendedExerciseIds: [],
    actions: extractDeterministicCoachActions(req.question),
    needsUserConfirmation: true,
    providerUsed: 'deterministic_rules_engine',
  };
}
