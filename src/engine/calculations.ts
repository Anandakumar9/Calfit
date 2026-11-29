import { SAFETY_LIMITS } from '../config/brand';

export type UnitsPreference = 'metric' | 'imperial';
export type SexForFormula = 'male' | 'female' | 'prefer_not_to_say';
export type PrimaryGoal =
  | 'lose_fat'
  | 'build_muscle'
  | 'recomposition'
  | 'general_fitness'
  | 'maintain'
  | 'strength_endurance';
export type GoalPace = 'gentle' | 'moderate' | 'steady';
export type ActivityLevel = 'mostly_sitting' | 'light' | 'moderate' | 'high' | 'very_high';

export interface SafetyFlags {
  under18?: boolean;
  pregnantOrBreastfeeding?: boolean;
  medicalRestriction?: boolean;
  eatingDisorderHistory?: boolean;
  healthConditionOrMedication?: boolean;
}

export interface CalculationInput {
  ageYears: number;
  sexForFormula: SexForFormula | null;
  heightCm: number;
  weightKg: number;
  goalWeightKg?: number | null;
  primaryGoal: PrimaryGoal;
  goalPace?: GoalPace | null;
  activityLevel: ActivityLevel;
  safetyFlags?: SafetyFlags;
}

export interface CalculationResult {
  calculationMethod: string;
  calculationVersion: string;
  eligibleForAdultPlan: boolean;
  bmi: number;
  bmiNote: string;
  bmrKcal: number | null;
  bmrRangeLow: number;
  bmrRangeHigh: number;
  tdeeKcal: number | null;
  tdeeRangeLow: number;
  tdeeRangeHigh: number;
  calorieTarget: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  waterMl: number;
  sleepMinutes: number;
  reconciledKcal: number;
  assumptions: string[];
  safetyNotices: string[];
  deficitBlocked: boolean;
}

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, { factor: number; label: string }> = {
  mostly_sitting: { factor: 1.2, label: 'Mostly sitting (1.2×)' },
  light: { factor: 1.375, label: 'Light activity (1.375×)' },
  moderate: { factor: 1.55, label: 'Moderate activity (1.55×)' },
  high: { factor: 1.725, label: 'High activity (1.725×)' },
  very_high: { factor: 1.9, label: 'Very high activity (1.9×)' },
};

export function kgToLb(kg: number): number {
  return Math.round(kg * 2.2046226218 * 10) / 10;
}

export function lbToKg(lb: number): number {
  return Math.round((lb / 2.2046226218) * 10) / 10;
}

export function cmToFtIn(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return { feet, inches };
}

export function ftInToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * 2.54 * 10) / 10;
}

export function mlToOz(ml: number): number {
  return Math.round((ml / 29.5735) * 10) / 10;
}

export function ozToMl(oz: number): number {
  return Math.round(oz * 29.5735);
}

export function calculateBmi(weightKg: number, heightCm: number): number {
  if (weightKg <= 0 || heightCm <= 0) {
    throw new Error('Weight and height must be positive numbers.');
  }
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

/**
 * Mifflin-St Jeor equation (1990).
 * Never guesses male/female when sexForFormula is omitted or 'prefer_not_to_say'.
 */
export function calculateBmr(input: {
  weightKg: number;
  heightCm: number;
  ageYears: number;
  sexForFormula: SexForFormula | null;
}): {
  bmrKcal: number | null;
  rangeLow: number;
  rangeHigh: number;
  method: string;
} {
  const base = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.ageYears;
  const femaleEstimate = Math.round(base - 161);
  const maleEstimate = Math.round(base + 5);

  if (input.sexForFormula === 'male') {
    return {
      bmrKcal: maleEstimate,
      rangeLow: Math.round(maleEstimate * 0.92),
      rangeHigh: Math.round(maleEstimate * 1.08),
      method: 'mifflin_st_jeor_male',
    };
  }

  if (input.sexForFormula === 'female') {
    return {
      bmrKcal: femaleEstimate,
      rangeLow: Math.round(femaleEstimate * 0.92),
      rangeHigh: Math.round(femaleEstimate * 1.08),
      method: 'mifflin_st_jeor_female',
    };
  }

  return {
    bmrKcal: null,
    rangeLow: femaleEstimate,
    rangeHigh: maleEstimate,
    method: 'mifflin_st_jeor_broad_range',
  };
}

export function calculatePersonalisedTargets(input: CalculationInput): CalculationResult {
  if (input.heightCm < 90 || input.heightCm > 250) {
    throw new Error('Height must be between 90 cm and 250 cm.');
  }
  if (input.weightKg < 25 || input.weightKg > 350) {
    throw new Error('Weight must be between 25 kg and 350 kg.');
  }
  if (input.ageYears < 13 || input.ageYears > 120) {
    throw new Error('Age must be between 13 and 120 years.');
  }

  const safetyFlags = input.safetyFlags ?? {};
  const isMinor = input.ageYears < SAFETY_LIMITS.minAgeYears || Boolean(safetyFlags.under18);
  const bmi = calculateBmi(input.weightKg, input.heightCm);
  const isUnderweight = bmi < SAFETY_LIMITS.minUnderweightBmi;

  const bmr = calculateBmr({
    weightKg: input.weightKg,
    heightCm: input.heightCm,
    ageYears: input.ageYears,
    sexForFormula: input.sexForFormula,
  });

  const activity = ACTIVITY_MULTIPLIERS[input.activityLevel];
  const tdeeLow = Math.round(bmr.rangeLow * activity.factor);
  const tdeeHigh = Math.round(bmr.rangeHigh * activity.factor);
  const tdeeMid = bmr.bmrKcal !== null
    ? Math.round(bmr.bmrKcal * activity.factor)
    : Math.round(((tdeeLow + tdeeHigh) / 2));

  const assumptions: string[] = [
    `Activity factor: ${activity.label}. Activity multipliers are rough population averages and improve with 2–3 weeks of tracked trends.`,
    'Calorie, BMR, TDEE, and hydration targets are starting estimates, not exact clinical measurements.',
  ];

  if (bmr.bmrKcal === null) {
    assumptions.push(
      `Energy-estimation sex was skipped, so Fitwise uses a broad Mifflin–St Jeor range (${tdeeLow}–${tdeeHigh} kcal/day) without guessing male or female.`
    );
  } else {
    assumptions.push(
      `Resting energy estimated with Mifflin–St Jeor (${bmr.bmrKcal} kcal/day estimate) and can be adjusted anytime.`
    );
  }

  const safetyNotices: string[] = [];
  if (isMinor) {
    safetyNotices.push(
      'Fitwise MVP is designed for adults 18+. Adult calorie deficits and structured physique plans are disabled; please consult a parent/guardian and healthcare professional.'
    );
  }
  if (safetyFlags.pregnantOrBreastfeeding) {
    safetyNotices.push(
      'Pregnancy or breastfeeding was noted. Calorie deficits are disabled; please follow personalised guidance from your obstetrician, midwife, or registered dietitian.'
    );
  }
  if (safetyFlags.eatingDisorderHistory) {
    safetyNotices.push(
      'Because you noted an eating-disorder history or treatment, weight-loss deficits are disabled and you can hide calorie or weight numbers anytime in Privacy settings.'
    );
  }
  if (safetyFlags.medicalRestriction || safetyFlags.healthConditionOrMedication) {
    safetyNotices.push(
      'A medical or dietary restriction was noted. Macro targets remain conservative; confirm targets with your healthcare team before making major changes.'
    );
  }
  if (isUnderweight && input.primaryGoal === 'lose_fat') {
    safetyNotices.push(
      'Your current BMI screening is below 18.5, so a calorie deficit is disabled. Fitwise recommends maintenance or gentle nourishment with clinician support.'
    );
  }

  const deficitBlocked =
    isMinor ||
    Boolean(safetyFlags.pregnantOrBreastfeeding) ||
    Boolean(safetyFlags.eatingDisorderHistory) ||
    isUnderweight;

  let rawCalorieTarget = tdeeMid;
  const pace = input.goalPace ?? 'moderate';

  if (!deficitBlocked) {
    if (input.primaryGoal === 'lose_fat') {
      const deficitPct = pace === 'gentle' ? 0.1 : pace === 'steady' ? 0.15 : 0.125;
      rawCalorieTarget = Math.round(tdeeMid * (1 - deficitPct));
      assumptions.push(
        `Applied a conservative ${Math.round(deficitPct * 100)}% energy deficit from estimated TDEE.`
      );
    } else if (input.primaryGoal === 'build_muscle') {
      const surplusPct = pace === 'gentle' ? 0.05 : pace === 'steady' ? 0.1 : 0.075;
      rawCalorieTarget = Math.round(tdeeMid * (1 + surplusPct));
      assumptions.push(
        `Applied a modest ${Math.round(surplusPct * 100)}% energy surplus to support muscle recovery.`
      );
    } else if (input.primaryGoal === 'recomposition') {
      rawCalorieTarget = Math.round(tdeeMid * 0.95);
      assumptions.push('Recomposition starts near estimated maintenance (~5% below TDEE).');
    }
  }

  // Enforce adult safety floor (never prescribe extreme low-calorie targets)
  let calorieTarget = Math.round(rawCalorieTarget / 10) * 10;
  if (calorieTarget < SAFETY_LIMITS.minAdultCalorieFloor) {
    calorieTarget = SAFETY_LIMITS.minAdultCalorieFloor;
    safetyNotices.push(
      `Applied a minimum safety floor of ${SAFETY_LIMITS.minAdultCalorieFloor} kcal/day. Please consult a clinician before going lower.`
    );
  }

  // Macronutrient allocation (Section 8.5)
  const hasMedicalProteinCaution =
    Boolean(safetyFlags.medicalRestriction) ||
    Boolean(safetyFlags.healthConditionOrMedication) ||
    Boolean(safetyFlags.pregnantOrBreastfeeding);

  let proteinPerKg = 1.6;
  if (hasMedicalProteinCaution) {
    proteinPerKg = 1.1;
    assumptions.push(
      'Protein uses a moderate baseline (~1.1 g/kg) because a medical condition or pregnancy was noted.'
    );
  } else if (
    input.primaryGoal === 'build_muscle' ||
    input.primaryGoal === 'recomposition' ||
    input.primaryGoal === 'lose_fat'
  ) {
    proteinPerKg = 1.8;
    assumptions.push('Protein set around 1.8 g/kg to support lean mass and satiety.');
  } else {
    proteinPerKg = 1.5;
    assumptions.push('Protein set around 1.5 g/kg for active adult wellness.');
  }

  // Cap protein kcal at 35% of calorieTarget so carbs and fats stay balanced
  const maxProteinFromCal = Math.floor((calorieTarget * 0.35) / 4);
  const proteinG = Math.min(Math.round(input.weightKg * proteinPerKg), maxProteinFromCal);
  const fatCalories = Math.round(calorieTarget * 0.27);
  const fatG = Math.max(25, Math.round(fatCalories / 9));

  const remainingForCarbs = Math.max(200, calorieTarget - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingForCarbs / 4);
  const reconciledKcal = proteinG * 4 + carbsG * 4 + fatG * 9;

  const fibreG = Math.min(38, Math.max(24, Math.round((calorieTarget / 1000) * 14)));

  // Hydration baseline (Section 8.6 — ~32 ml/kg, bounded reasonably, never forced)
  const waterMl = Math.min(3500, Math.max(1600, Math.round((input.weightKg * 32) / 50) * 50));

  return {
    calculationMethod: bmr.method,
    calculationVersion: SAFETY_LIMITS.calculationVersion,
    eligibleForAdultPlan: !isMinor,
    bmi,
    bmiNote:
      'BMI is a rough population-level screening figure only—it does not measure body fat, muscle mass, or individual health.',
    bmrKcal: bmr.bmrKcal,
    bmrRangeLow: bmr.rangeLow,
    bmrRangeHigh: bmr.rangeHigh,
    tdeeKcal: bmr.bmrKcal !== null ? tdeeMid : null,
    tdeeRangeLow: tdeeLow,
    tdeeRangeHigh: tdeeHigh,
    calorieTarget,
    proteinG,
    carbsG,
    fatG,
    fibreG,
    waterMl,
    sleepMinutes: 450,
    reconciledKcal,
    assumptions,
    safetyNotices,
    deficitBlocked,
  };
}
