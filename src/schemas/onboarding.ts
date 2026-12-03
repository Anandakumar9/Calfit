import { z } from 'zod';

export const authSignUpSchema = z.object({
  fullName: z.string().trim().min(1, 'Please enter your name').max(80),
  email: z.string().trim().email('Enter an email address in the format you@example.com'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

export const authSignInSchema = z.object({
  email: z.string().trim().email('Enter an email address in the format you@example.com'),
  password: z.string().min(1, 'Please enter your password'),
});

export const onboardingFormSchema = z.object({
  // Step 1: Basic details
  displayName: z.string().trim().max(80).optional().default(''),
  ageYears: z.coerce
    .number({ error: 'Enter your age in years' })
    .int('Age must be a whole number')
    .min(13, 'Enter a valid age')
    .max(120, 'Enter an age under 120'),
  sexForFormula: z.enum(['male', 'female', 'prefer_not_to_say']).default('prefer_not_to_say'),
  preferredUnits: z.enum(['metric', 'imperial']).default('metric'),
  heightCm: z.coerce
    .number({ error: 'Enter your height' })
    .min(90, 'Height must be at least 90 cm')
    .max(250, 'Height must be under 250 cm'),
  currentWeightKg: z.coerce
    .number({ error: 'Enter your current weight' })
    .min(25, 'Weight must be at least 25 kg')
    .max(350, 'Weight must be under 350 kg'),
  goalWeightKg: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
    z.number().min(30).max(350).nullable().optional()
  ),
  region: z.string().min(2).max(10).default('IN'),

  // Step 2: Goal (supports combining goals e.g. lose_fat + build_muscle)
  primaryGoal: z.enum([
    'lose_fat',
    'build_muscle',
    'recomposition',
    'general_fitness',
    'maintain',
    'strength_endurance',
  ]),
  selectedGoals: z
    .array(
      z.enum([
        'lose_fat',
        'build_muscle',
        'recomposition',
        'general_fitness',
        'maintain',
        'strength_endurance',
      ])
    )
    .default(['general_fitness']),
  goalPace: z.enum(['gentle', 'moderate', 'steady']).default('moderate'),

  // Step 3: Activity & Routine
  activityLevel: z.enum(['mostly_sitting', 'light', 'moderate', 'high', 'very_high']),
  typicalSteps: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
    z.number().int().min(0).max(100000).nullable().optional()
  ),
  trainingExperience: z.enum(['beginner', 'returning', 'intermediate', 'advanced']).default('beginner'),
  trainingDaysPerWeek: z.coerce.number().int().min(0).max(7).default(3),
  sessionDurationMinutes: z.coerce.number().int().min(15).max(180).default(45),
  equipment: z.array(z.string()).default(['bodyweight']),
  movementLimitations: z.array(z.string()).default([]),
  dbBenchPerHandKg: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
    z.number().min(1).max(150).nullable().optional()
  ),
  dbBenchReps: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
    z.number().int().min(1).max(50).nullable().optional()
  ),

  // Step 4: Food Preferences & Allergies
  dietaryPattern: z
    .enum(['vegetarian', 'vegan', 'eggetarian', 'pescatarian', 'omnivore', 'other'])
    .default('omnivore'),
  allergens: z.array(z.string()).default([]),
  customAllergens: z.string().max(300).optional().default(''),
  dislikedFoods: z.string().max(300).optional().default(''),
  cuisinePreferences: z.array(z.string()).default(['Indian', 'Mixed']),
  cookingAbility: z.enum(['no_cooking', 'basic', 'comfortable']).default('basic'),
  budgetTier: z.enum(['economical', 'moderate', 'flexible']).default('moderate'),
  foodAvailability: z
    .enum(['home_cooked', 'hostel', 'office', 'restaurant', 'mixed'])
    .default('home_cooked'),
  mealCount: z.coerce.number().int().min(1).max(8).default(3),

  // Step 5: Sleep, Hydration & Stress Routine
  averageSleepHours: z.coerce.number().min(3).max(14).default(7),
  sleepQuality: z.coerce.number().int().min(1).max(5).default(3),
  stressLevel: z.enum(['low', 'moderate', 'high']).default('moderate'),

  // Step 6: Safety Screening
  safetyFlags: z
    .object({
      under18: z.boolean().default(false),
      pregnantOrBreastfeeding: z.boolean().default(false),
      medicalRestriction: z.boolean().default(false),
      eatingDisorderHistory: z.boolean().default(false),
      healthConditionOrMedication: z.boolean().default(false),
    })
    .default({
      under18: false,
      pregnantOrBreastfeeding: false,
      medicalRestriction: false,
      eatingDisorderHistory: false,
      healthConditionOrMedication: false,
    }),
  healthComfortTags: z.array(z.string()).default([]),
});

export type OnboardingFormValues = z.infer<typeof onboardingFormSchema>;

export const targetConfirmationSchema = z.object({
  calorieTarget: z.coerce.number().int().min(1200, 'Minimum safe floor is 1,200 kcal').max(6000),
  proteinG: z.coerce.number().int().min(20).max(400),
  carbsG: z.coerce.number().int().min(20).max(900),
  fatG: z.coerce.number().int().min(20).max(300),
  fibreG: z.coerce.number().int().min(10).max(100),
  waterMl: z.coerce.number().int().min(1000).max(5000),
  sleepMinutes: z.coerce.number().int().min(240).max(720),
});

export type TargetConfirmationValues = z.infer<typeof targetConfirmationSchema>;
