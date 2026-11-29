import { describe, expect, it } from 'vitest';
import {
  calculateBmi,
  calculateBmr,
  calculatePersonalisedTargets,
  cmToFtIn,
  ftInToCm,
  kgToLb,
  lbToKg,
} from '../../src/engine/calculations';

describe('Unit conversions', () => {
  it('converts kg <-> lb accurately', () => {
    expect(kgToLb(70)).toBeCloseTo(154.3, 1);
    expect(lbToKg(154.3)).toBeCloseTo(70.0, 1);
  });

  it('converts cm <-> ft/in accurately', () => {
    expect(cmToFtIn(178)).toEqual({ feet: 5, inches: 10 });
    expect(ftInToCm(5, 10)).toBeCloseTo(177.8, 1);
  });
});

describe('BMI & Mifflin-St Jeor BMR', () => {
  it('calculates BMI correctly', () => {
    expect(calculateBmi(65, 165)).toBe(23.9);
  });

  it('matches Mifflin-St Jeor fixtures for male and female', () => {
    const male = calculateBmr({
      weightKg: 75,
      heightCm: 175,
      ageYears: 25,
      sexForFormula: 'male',
    });
    // 10*75 + 6.25*175 - 5*25 + 5 = 750 + 1093.75 - 125 + 5 = 1723.75 -> 1724
    expect(male.bmrKcal).toBe(1724);

    const female = calculateBmr({
      weightKg: 65,
      heightCm: 165,
      ageYears: 40,
      sexForFormula: 'female',
    });
    // 10*65 + 6.25*165 - 5*40 - 161 = 650 + 1031.25 - 200 - 161 = 1320.25 -> 1320
    expect(female.bmrKcal).toBe(1320);
  });

  it('never silently defaults to male or female when sexForFormula is skipped', () => {
    const skipped = calculateBmr({
      weightKg: 70,
      heightCm: 170,
      ageYears: 30,
      sexForFormula: 'prefer_not_to_say',
    });
    expect(skipped.bmrKcal).toBeNull();
    expect(skipped.method).toBe('mifflin_st_jeor_broad_range');
    expect(skipped.rangeLow).toBeLessThan(skipped.rangeHigh);
  });
});

describe('Personalised targets & safety rules', () => {
  it('blocks adult plans and deficits for minors (<18)', () => {
    const res = calculatePersonalisedTargets({
      ageYears: 16,
      sexForFormula: 'prefer_not_to_say',
      heightCm: 168,
      weightKg: 62,
      primaryGoal: 'lose_fat',
      goalPace: 'steady',
      activityLevel: 'moderate',
    });
    expect(res.eligibleForAdultPlan).toBe(false);
    expect(res.deficitBlocked).toBe(true);
    expect(res.safetyNotices.some((n) => n.includes('18+'))).toBe(true);
  });

  it('blocks calorie deficit when BMI < 18.5 (underweight)', () => {
    const res = calculatePersonalisedTargets({
      ageYears: 24,
      sexForFormula: 'female',
      heightCm: 172,
      weightKg: 50,
      primaryGoal: 'lose_fat',
      goalPace: 'steady',
      activityLevel: 'moderate',
    });
    expect(res.bmi).toBeLessThan(18.5);
    expect(res.deficitBlocked).toBe(true);
    expect(res.calorieTarget).toBeGreaterThanOrEqual(res.tdeeKcal! - 10);
  });

  it('enforces minimum 1200 kcal floor and reconciles macro calories', () => {
    const res = calculatePersonalisedTargets({
      ageYears: 60,
      sexForFormula: 'female',
      heightCm: 150,
      weightKg: 46,
      primaryGoal: 'lose_fat',
      goalPace: 'steady',
      activityLevel: 'mostly_sitting',
    });
    expect(res.calorieTarget).toBeGreaterThanOrEqual(1200);
    expect(Math.abs(res.reconciledKcal - res.calorieTarget)).toBeLessThanOrEqual(15);
  });

  it('uses conservative protein baseline when medical restriction is noted', () => {
    const res = calculatePersonalisedTargets({
      ageYears: 35,
      sexForFormula: 'male',
      heightCm: 178,
      weightKg: 80,
      primaryGoal: 'build_muscle',
      activityLevel: 'moderate',
      safetyFlags: { medicalRestriction: true },
    });
    expect(res.proteinG).toBeLessThanOrEqual(92); // ~1.1 g/kg * 80 = 88g
    expect(res.safetyNotices.length).toBeGreaterThan(0);
  });
});
