import { z } from 'zod';

export const aiCoachRequestSchema = z.object({
  question: z.string().trim().min(2).max(500),
  topicHint: z
    .enum(['plan_explain', 'meal_swap', 'workout_swap', 'general_education'])
    .default('general_education'),
  anonymizedContext: z.object({
    primaryGoal: z.string(),
    experience: z.string(),
    dietaryPattern: z.string(),
    allergens: z.array(z.string()),
    equipment: z.array(z.string()),
    calorieTarget: z.number().optional(),
    eligibleFoodIds: z.array(z.string()).max(40),
    eligibleExerciseIds: z.array(z.string()).max(40),
    // Rich anonymized personalisation context (zero PII)
    ageYears: z.number().int().min(13).max(120).optional(),
    bodyWeightKg: z.number().min(25).max(350).optional(),
    healthComfortTags: z.array(z.string()).max(10).optional(),
    movementLimitations: z.array(z.string()).max(10).optional(),
    safetyFlags: z.record(z.string(), z.boolean()).optional(),
    language: z.enum(['en', 'hi', 'te', 'ta', 'kn', 'mr', 'bn']).optional(),
    strengthBenchmark: z
      .object({
        dbBenchKg: z.number().optional(),
        dbBenchReps: z.number().optional(),
      })
      .optional(),
    dailySummary: z
      .object({
        caloriesLogged: z.number().optional(),
        proteinLoggedG: z.number().optional(),
        proteinTargetG: z.number().optional(),
        fiberLoggedG: z.number().optional(),
        fiberTargetG: z.number().optional(),
        waterLoggedMl: z.number().optional(),
        waterTargetMl: z.number().optional(),
        latestSleepHours: z.number().nullable().optional(),
      })
      .optional(),
    recentHistory: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant']),
          text: z.string().max(320),
        })
      )
      .max(6)
      .optional(),
  }),
});

export const aiActionSchema = z.object({
  type: z.enum([
    'update_profile_goal',
    'regenerate_meal_plan',
    'regenerate_workout_plan',
    'log_water',
    'open_page',
  ]),
  label: z.string().max(80).optional(),
  ageYears: z.number().int().min(13).max(110).optional(),
  currentWeightKg: z.number().min(30).max(300).optional(),
  goalWeightKg: z.number().min(30).max(300).optional(),
  primaryGoal: z
    .enum(['lose_fat', 'build_muscle', 'recomposition', 'general_fitness', 'maintain', 'strength_endurance'])
    .optional(),
  dietaryPattern: z
    .enum(['vegetarian', 'vegan', 'eggetarian', 'pescatarian', 'omnivore', 'other'])
    .optional(),
  waterMl: z.number().int().min(50).max(2000).optional(),
  targetPath: z.enum(['/plan', '/track', '/dashboard', '/profile']).optional(),
});

export type AiAction = z.infer<typeof aiActionSchema>;

export const aiCoachResponseSchema = z.object({
  summary: z.string().min(1).max(800),
  recommendations: z.array(z.string().max(260)).max(6),
  assumptions: z.array(z.string().max(240)).max(5),
  safetyNotes: z.array(z.string().max(280)).max(4),
  sourceIds: z.array(z.string()).max(6),
  recommendedFoodIds: z.array(z.string()).max(6).default([]),
  recommendedExerciseIds: z.array(z.string()).max(6).default([]),
  actions: z.array(aiActionSchema).max(4).default([]),
  needsUserConfirmation: z.literal(true),
  providerUsed: z.string().optional(),
});

export type AiCoachRequest = z.infer<typeof aiCoachRequestSchema>;
export type AiCoachResponse = z.infer<typeof aiCoachResponseSchema>;
