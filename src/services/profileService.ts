import { supabase } from '../lib/supabase';
import type { CalculationResult } from '../engine/calculations';
import type { OnboardingFormValues, TargetConfirmationValues } from '../schemas/onboarding';

export interface UserProfileRecord {
  id: string;
  displayName: string;
  ageYears: number;
  sexForFormula: 'male' | 'female' | 'prefer_not_to_say' | null;
  heightCm: number;
  currentWeightKg: number;
  goalWeightKg: number | null;
  preferredUnits: 'metric' | 'imperial';
  region: string;
  timezone: string;
  primaryGoal: OnboardingFormValues['primaryGoal'];
  goalPace: OnboardingFormValues['goalPace'];
  activityLevel: OnboardingFormValues['activityLevel'];
  typicalSteps: number | null;
  trainingExperience: OnboardingFormValues['trainingExperience'];
  trainingDaysPerWeek: number;
  sessionDurationMinutes: number;
  dietaryPattern: OnboardingFormValues['dietaryPattern'];
  onboardingCompleted: boolean;
  safetyFlags: OnboardingFormValues['safetyFlags'];
}

export interface UserPreferencesRecord {
  allergens: string[];
  dislikedFoods: string[];
  cuisinePreferences: string[];
  cookingAbility: OnboardingFormValues['cookingAbility'];
  budgetTier: OnboardingFormValues['budgetTier'];
  foodAvailability: OnboardingFormValues['foodAvailability'];
  mealCount: number;
  equipment: string[];
  movementLimitations: string[];
  sleepRoutine: { averageSleepHours: number; sleepQuality: number; stressLevel: string };
  privacyPreferences: {
    weight_tracking_enabled: boolean;
    calorie_tracking_enabled: boolean;
    ai_voice_enabled?: boolean;
    preferred_language?: string;
    goals_list?: string[];
    db_bench_kg?: number | null;
    db_bench_reps?: number | null;
    health_comfort_tags?: string[];
  };
}

export interface UserTargetRecord {
  id: string;
  effectiveFrom: string;
  bmi: number | null;
  bmrKcal: number | null;
  bmrRangeLow: number | null;
  bmrRangeHigh: number | null;
  tdeeKcal: number | null;
  calorieTarget: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  waterMl: number;
  sleepMinutes: number;
  calculationMethod: string;
  calculationVersion: string;
  assumptions: string[];
  safetyNotices: string[];
  userConfirmedAt: string | null;
}

export interface UserAccountBundle {
  profile: UserProfileRecord | null;
  preferences: UserPreferencesRecord | null;
  activeTarget: UserTargetRecord | null;
  latestWeightKg: number | null;
}

const DEMO_STORAGE_KEY = 'calfit_demo_bundle_v1';
const DRAFT_STORAGE_KEY = 'calfit_onboarding_draft_v1';

export function saveOnboardingDraft(userId: string, step: number, values: Partial<OnboardingFormValues>) {
  try {
    localStorage.setItem(
      `${DRAFT_STORAGE_KEY}:${userId}`,
      JSON.stringify({ step, values, savedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore quota errors
  }
}

export function loadOnboardingDraft(userId: string): {
  step: number;
  values: Partial<OnboardingFormValues>;
} | null {
  try {
    const raw = localStorage.getItem(`${DRAFT_STORAGE_KEY}:${userId}`);
    if (!raw) return null;
    return JSON.parse(raw) as { step: number; values: Partial<OnboardingFormValues> };
  } catch {
    return null;
  }
}

export function clearOnboardingDraft(userId: string) {
  try {
    localStorage.removeItem(`${DRAFT_STORAGE_KEY}:${userId}`);
  } catch {
    // Ignore
  }
}

function splitCommaList(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function fetchUserBundle(userId: string, isDemo: boolean): Promise<UserAccountBundle> {
  if (isDemo || !supabase) {
    const raw = localStorage.getItem(`${DEMO_STORAGE_KEY}:${userId}`);
    if (!raw) {
      return { profile: null, preferences: null, activeTarget: null, latestWeightKg: null };
    }
    return JSON.parse(raw) as UserAccountBundle;
  }

  const [profileRes, prefRes, targetRes, metricRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
    supabase
      .from('targets')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('body_metrics')
      .select('weight_kg')
      .eq('user_id', userId)
      .order('recorded_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (profileRes.error) throw profileRes.error;
  if (prefRes.error) throw prefRes.error;
  if (targetRes.error) throw targetRes.error;
  if (metricRes.error) throw metricRes.error;

  const p = profileRes.data;
  const pr = prefRes.data;
  const t = targetRes.data;

  const profile: UserProfileRecord | null = p
    ? {
        id: p.id,
        displayName: p.display_name ?? '',
        ageYears: p.age_years ?? 25,
        sexForFormula: p.sex_for_formula ?? 'prefer_not_to_say',
        heightCm: Number(p.height_cm ?? 170),
        currentWeightKg: Number(p.current_weight_kg ?? 70),
        goalWeightKg: p.goal_weight_kg !== null ? Number(p.goal_weight_kg) : null,
        preferredUnits: p.preferred_units ?? 'metric',
        region: p.region ?? 'IN',
        timezone: p.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC',
        primaryGoal: p.primary_goal ?? 'general_fitness',
        goalPace: p.goal_pace ?? 'moderate',
        activityLevel: p.activity_level ?? 'moderate',
        typicalSteps: p.typical_steps ?? null,
        trainingExperience: p.training_experience ?? 'beginner',
        trainingDaysPerWeek: p.training_days_per_week ?? 3,
        sessionDurationMinutes: p.session_duration_minutes ?? 45,
        dietaryPattern: p.dietary_pattern ?? 'omnivore',
        onboardingCompleted: Boolean(p.onboarding_completed),
        safetyFlags: p.safety_flags ?? {},
      }
    : null;

  const preferences: UserPreferencesRecord | null = pr
    ? {
        allergens: Array.isArray(pr.allergens) ? pr.allergens : [],
        dislikedFoods: Array.isArray(pr.disliked_foods) ? pr.disliked_foods : [],
        cuisinePreferences: Array.isArray(pr.cuisine_preferences) ? pr.cuisine_preferences : [],
        cookingAbility: pr.cooking_ability ?? 'basic',
        budgetTier: pr.budget_tier ?? 'moderate',
        foodAvailability: pr.food_availability ?? 'home_cooked',
        mealCount: pr.meal_count ?? 3,
        equipment: Array.isArray(pr.equipment) ? pr.equipment : ['bodyweight'],
        movementLimitations: Array.isArray(pr.movement_limitations) ? pr.movement_limitations : [],
        sleepRoutine: pr.sleep_routine ?? { averageSleepHours: 7, sleepQuality: 3, stressLevel: 'moderate' },
        privacyPreferences: pr.privacy_preferences ?? {
          weight_tracking_enabled: true,
          calorie_tracking_enabled: true,
        },
      }
    : null;

  const activeTarget: UserTargetRecord | null = t
    ? {
        id: t.id,
        effectiveFrom: t.effective_from,
        bmi: t.bmi !== null ? Number(t.bmi) : null,
        bmrKcal: t.bmr_kcal,
        bmrRangeLow: t.bmr_range_low,
        bmrRangeHigh: t.bmr_range_high,
        tdeeKcal: t.tdee_kcal,
        calorieTarget: t.calorie_target,
        proteinG: t.protein_g,
        carbsG: t.carbs_g,
        fatG: t.fat_g,
        fibreG: t.fibre_g,
        waterMl: t.water_ml,
        sleepMinutes: t.sleep_minutes,
        calculationMethod: t.calculation_method,
        calculationVersion: t.calculation_version,
        assumptions: Array.isArray(t.assumptions) ? t.assumptions : [],
        safetyNotices: Array.isArray(t.safety_notices) ? t.safety_notices : [],
        userConfirmedAt: t.user_confirmed_at,
      }
    : null;

  return {
    profile,
    preferences,
    activeTarget,
    latestWeightKg: metricRes.data ? Number(metricRes.data.weight_kg) : profile?.currentWeightKg ?? null,
  };
}

export async function saveOnboardingAndTargets(params: {
  userId: string;
  isDemo: boolean;
  values: OnboardingFormValues;
  calculated: CalculationResult;
  confirmedTargets: TargetConfirmationValues;
}): Promise<UserAccountBundle> {
  const { userId, isDemo, values, calculated, confirmedTargets } = params;
  const combinedAllergens = Array.from(
    new Set([...values.allergens, ...splitCommaList(values.customAllergens)])
  );
  const dislikedFoods = splitCommaList(values.dislikedFoods);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const nowIso = new Date().toISOString();

  if (isDemo || !supabase) {
    const bundle: UserAccountBundle = {
      profile: {
        id: userId,
        displayName: values.displayName || 'Friend',
        ageYears: values.ageYears,
        sexForFormula: values.sexForFormula,
        heightCm: values.heightCm,
        currentWeightKg: values.currentWeightKg,
        goalWeightKg: values.goalWeightKg ?? null,
        preferredUnits: values.preferredUnits,
        region: values.region,
        timezone,
        primaryGoal: values.primaryGoal,
        goalPace: values.goalPace,
        activityLevel: values.activityLevel,
        typicalSteps: values.typicalSteps ?? null,
        trainingExperience: values.trainingExperience,
        trainingDaysPerWeek: values.trainingDaysPerWeek,
        sessionDurationMinutes: values.sessionDurationMinutes,
        dietaryPattern: values.dietaryPattern,
        onboardingCompleted: true,
        safetyFlags: values.safetyFlags,
      },
      preferences: {
        allergens: combinedAllergens,
        dislikedFoods,
        cuisinePreferences: values.cuisinePreferences,
        cookingAbility: values.cookingAbility,
        budgetTier: values.budgetTier,
        foodAvailability: values.foodAvailability,
        mealCount: values.mealCount,
        equipment: values.equipment,
        movementLimitations: values.movementLimitations,
        sleepRoutine: {
          averageSleepHours: values.averageSleepHours,
          sleepQuality: values.sleepQuality,
          stressLevel: values.stressLevel,
        },
        privacyPreferences: {
          weight_tracking_enabled: !values.safetyFlags.eatingDisorderHistory,
          calorie_tracking_enabled: !values.safetyFlags.eatingDisorderHistory,
          goals_list: values.selectedGoals ?? [values.primaryGoal],
          db_bench_kg: values.dbBenchPerHandKg ?? null,
          db_bench_reps: values.dbBenchReps ?? null,
          health_comfort_tags: values.healthComfortTags ?? [],
        },
      },
      activeTarget: {
        id: crypto.randomUUID(),
        effectiveFrom: nowIso.slice(0, 10),
        bmi: calculated.bmi,
        bmrKcal: calculated.bmrKcal,
        bmrRangeLow: calculated.bmrRangeLow,
        bmrRangeHigh: calculated.bmrRangeHigh,
        tdeeKcal: calculated.tdeeKcal,
        calorieTarget: confirmedTargets.calorieTarget,
        proteinG: confirmedTargets.proteinG,
        carbsG: confirmedTargets.carbsG,
        fatG: confirmedTargets.fatG,
        fibreG: confirmedTargets.fibreG,
        waterMl: confirmedTargets.waterMl,
        sleepMinutes: confirmedTargets.sleepMinutes,
        calculationMethod: calculated.calculationMethod,
        calculationVersion: calculated.calculationVersion,
        assumptions: calculated.assumptions,
        safetyNotices: calculated.safetyNotices,
        userConfirmedAt: nowIso,
      },
      latestWeightKg: values.currentWeightKg,
    };

    localStorage.setItem(`${DEMO_STORAGE_KEY}:${userId}`, JSON.stringify(bundle));
    clearOnboardingDraft(userId);
    return bundle;
  }

  // Persist to Supabase Postgres (RLS enforced by auth.uid() = id/user_id)
  const { error: profileErr } = await supabase.from('profiles').upsert({
    id: userId,
    display_name: values.displayName || null,
    age_years: values.ageYears,
    sex_for_formula: values.sexForFormula,
    height_cm: values.heightCm,
    current_weight_kg: values.currentWeightKg,
    goal_weight_kg: values.goalWeightKg ?? null,
    preferred_units: values.preferredUnits,
    region: values.region,
    timezone,
    primary_goal: values.primaryGoal,
    goal_pace: values.goalPace,
    activity_level: values.activityLevel,
    typical_steps: values.typicalSteps ?? null,
    training_experience: values.trainingExperience,
    training_days_per_week: values.trainingDaysPerWeek,
    session_duration_minutes: values.sessionDurationMinutes,
    dietary_pattern: values.dietaryPattern,
    onboarding_completed: true,
    onboarding_step: 7,
    safety_flags: values.safetyFlags,
    consent_version: 'dpdp-2026-11',
    consent_given_at: nowIso,
  });
  if (profileErr) throw profileErr;

  const { error: prefErr } = await supabase.from('user_preferences').upsert({
    user_id: userId,
    allergens: combinedAllergens,
    disliked_foods: dislikedFoods,
    cuisine_preferences: values.cuisinePreferences,
    cooking_ability: values.cookingAbility,
    budget_tier: values.budgetTier,
    food_availability: values.foodAvailability,
    meal_count: values.mealCount,
    equipment: values.equipment,
    movement_limitations: values.movementLimitations,
    sleep_routine: {
      averageSleepHours: values.averageSleepHours,
      sleepQuality: values.sleepQuality,
      stressLevel: values.stressLevel,
    },
    privacy_preferences: {
      weight_tracking_enabled: !values.safetyFlags.eatingDisorderHistory,
      calorie_tracking_enabled: !values.safetyFlags.eatingDisorderHistory,
      goals_list: values.selectedGoals ?? [values.primaryGoal],
      db_bench_kg: values.dbBenchPerHandKg ?? null,
      db_bench_reps: values.dbBenchReps ?? null,
      health_comfort_tags: values.healthComfortTags ?? [],
    },
  });
  if (prefErr) throw prefErr;

  // Deactivate previous targets before inserting confirmed active target
  const { error: deactivateErr } = await supabase
    .from('targets')
    .update({ is_active: false })
    .eq('user_id', userId)
    .eq('is_active', true);
  if (deactivateErr) throw deactivateErr;

  const { error: targetErr } = await supabase.from('targets').insert({
    user_id: userId,
    effective_from: nowIso.slice(0, 10),
    bmi: calculated.bmi,
    bmr_kcal: calculated.bmrKcal,
    bmr_range_low: calculated.bmrRangeLow,
    bmr_range_high: calculated.bmrRangeHigh,
    tdee_kcal: calculated.tdeeKcal,
    calorie_target: confirmedTargets.calorieTarget,
    protein_g: confirmedTargets.proteinG,
    carbs_g: confirmedTargets.carbsG,
    fat_g: confirmedTargets.fatG,
    fibre_g: confirmedTargets.fibreG,
    water_ml: confirmedTargets.waterMl,
    sleep_minutes: confirmedTargets.sleepMinutes,
    calculation_method: calculated.calculationMethod,
    calculation_version: calculated.calculationVersion,
    assumptions: calculated.assumptions,
    safety_notices: calculated.safetyNotices,
    is_active: true,
    user_confirmed_at: nowIso,
  });
  if (targetErr) throw targetErr;

  const { error: metricErr } = await supabase.from('body_metrics').insert({
    user_id: userId,
    recorded_at: nowIso,
    weight_kg: values.currentWeightKg,
  });
  if (metricErr) throw metricErr;

  await supabase.from('audit_events').insert({
    user_id: userId,
    event_type: 'onboarding_completed',
    metadata: { version: calculated.calculationVersion, method: calculated.calculationMethod },
  });

  clearOnboardingDraft(userId);
  return fetchUserBundle(userId, false);
}

export async function updatePrivacyToggles(params: {
  userId: string;
  isDemo: boolean;
  privacyPreferences: {
    weight_tracking_enabled: boolean;
    calorie_tracking_enabled: boolean;
    ai_voice_enabled?: boolean;
    preferred_language?: string;
    goals_list?: string[];
    db_bench_kg?: number | null;
    db_bench_reps?: number | null;
    health_comfort_tags?: string[];
  };
}) {
  if (params.isDemo || !supabase) {
    const raw = localStorage.getItem(`${DEMO_STORAGE_KEY}:${params.userId}`);
    if (raw) {
      const bundle = JSON.parse(raw) as UserAccountBundle;
      if (bundle.preferences) {
        bundle.preferences.privacyPreferences = params.privacyPreferences;
        localStorage.setItem(`${DEMO_STORAGE_KEY}:${params.userId}`, JSON.stringify(bundle));
      }
    }
    return;
  }

  const { error } = await supabase
    .from('user_preferences')
    .update({ privacy_preferences: params.privacyPreferences })
    .eq('user_id', params.userId);
  if (error) throw error;
}

export async function updateDisplayName(params: {
  userId: string;
  isDemo: boolean;
  displayName: string;
}) {
  const cleanName = params.displayName.trim();
  if (!cleanName) throw new Error('Display name cannot be empty.');

  if (params.isDemo || !supabase) {
    const raw = localStorage.getItem(`${DEMO_STORAGE_KEY}:${params.userId}`);
    if (raw) {
      const bundle = JSON.parse(raw) as UserAccountBundle;
      if (bundle.profile) {
        bundle.profile.displayName = cleanName;
        localStorage.setItem(`${DEMO_STORAGE_KEY}:${params.userId}`, JSON.stringify(bundle));
      }
    }
    return;
  }

  const { error } = await supabase
    .from('profiles')
    .update({ display_name: cleanName })
    .eq('id', params.userId);
  if (error) throw error;
}
