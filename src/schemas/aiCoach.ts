import { z } from 'zod';

export const aiCoachRequestSchema = z.object({
  question: z.string().trim().min(2).max(500),
  topicHint: z.enum(['plan_explain', 'meal_swap', 'workout_swap', 'general_education']).default('general_education'),
  anonymizedContext: z.object({
    primaryGoal: z.string(),
    experience: z.string(),
    dietaryPattern: z.string(),
    allergens: z.array(z.string()),
    equipment: z.array(z.string()),
    calorieTarget: z.number().optional(),
    eligibleFoodIds: z.array(z.string()).max(40),
    eligibleExerciseIds: z.array(z.string()).max(40),
  }),
});

export const aiCoachResponseSchema = z.object({
  summary: z.string().min(1).max(800),
  recommendations: z.array(z.string().max(240)).max(6),
  assumptions: z.array(z.string().max(240)).max(5),
  safetyNotes: z.array(z.string().max(280)).max(4),
  sourceIds: z.array(z.string()).max(6),
  recommendedFoodIds: z.array(z.string()).max(6).default([]),
  recommendedExerciseIds: z.array(z.string()).max(6).default([]),
  needsUserConfirmation: z.literal(true),
  providerUsed: z.string().optional(),
});

export type AiCoachRequest = z.infer<typeof aiCoachRequestSchema>;
export type AiCoachResponse = z.infer<typeof aiCoachResponseSchema>;
