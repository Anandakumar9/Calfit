import { z } from 'zod';

export const waterLogSchema = z.object({
  amountMl: z.coerce
    .number({ invalid_type_error: 'Enter water amount' })
    .int()
    .min(25, 'Minimum 25 ml')
    .max(3000, 'Single entry max is 3,000 ml (log split servings instead)'),
  beverageType: z
    .enum(['water', 'tea', 'coffee', 'milk', 'electrolyte', 'other'])
    .default('water'),
});

export const sleepLogSchema = z.object({
  wakeDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  bedTimeHHMM: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format'),
  wakeTimeHHMM: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format'),
  awakenings: z.coerce.number().int().min(0).max(30).default(0),
  qualityRating: z.coerce.number().int().min(1).max(5),
  notes: z.string().max(400).optional().default(''),
});

export const wellnessCheckinSchema = z.object({
  stressRating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  moodRating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  energyRating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  recoveryRating: z.enum(['fresh', 'okay', 'tired']).nullable().optional(),
  notes: z.string().max(500).optional().default(''),
});

export const bodyMetricSchema = z.object({
  weightKg: z.coerce.number().min(25, 'Min 25 kg').max(350, 'Max 350 kg'),
  waistCm: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().min(35).max(250).nullable().optional()
  ),
  notes: z.string().max(300).optional().default(''),
});

export const dailyActivitySchema = z.object({
  steps: z.coerce.number().int().min(0).max(150000),
  fiberG: z.coerce.number().int().min(0).max(250),
});
