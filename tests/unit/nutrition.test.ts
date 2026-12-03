import { describe, expect, it } from 'vitest';
import { FOOD_CATALOG } from '../../src/data/foods';
import {
  buildGroceryList,
  filterSafeFoods,
  generateSevenDayMealPlan,
  parseNaturalMealText,
} from '../../src/engine/nutrition';
import { onboardingFormSchema } from '../../src/schemas/onboarding';

describe('Hard allergen exclusions & dietary filtering', () => {
  it('never includes declared peanut or dairy allergens in safe foods or 7-day meal plans', () => {
    const safe = filterSafeFoods(FOOD_CATALOG, {
      dietaryPattern: 'vegetarian',
      allergens: ['Peanuts', 'Dairy / Milk'],
      dislikedFoods: [],
    });

    expect(safe.some((f) => f.id === 'food_peanut_butter')).toBe(false);
    expect(safe.some((f) => f.id === 'food_paneer')).toBe(false);
    expect(safe.some((f) => f.id === 'food_curd_plain')).toBe(false);
    expect(safe.some((f) => f.id === 'food_chicken_breast')).toBe(false);

    const plan = generateSevenDayMealPlan({
      filter: {
        dietaryPattern: 'vegetarian',
        allergens: ['Peanuts', 'Dairy / Milk'],
        dislikedFoods: [],
      },
      calorieTarget: 2000,
    });

    for (const day of plan.days) {
      const items = [
        ...day.slots.breakfast,
        ...day.slots.lunch,
        ...day.slots.snack,
        ...day.slots.dinner,
      ];
      for (const item of items) {
        expect(['food_peanut_butter', 'food_paneer', 'food_curd_plain', 'food_milk_toned']).not.toContain(
          item.foodId
        );
      }
    }

    const grocery = buildGroceryList(plan);
    expect(grocery.length).toBeGreaterThan(0);
  });
});

describe('Natural text meal parser', () => {
  it('parses "2 bread 1 spoon peanut butter" accurately and flags peanut allergy conflicts', () => {
    const res = parseNaturalMealText('2 bread 1 spoon peanut butter', ['Peanuts']);
    expect(res.items).toHaveLength(2);
    expect(res.items[0].food.id).toBe('food_bread_whole_wheat');
    expect(res.items[0].caloriesKcal).toBe(152); // 2 * 76
    expect(res.items[1].food.id).toBe('food_peanut_butter');
    expect(res.items[1].caloriesKcal).toBe(95);
    expect(res.items[1].allergenConflicts).toContain('Peanuts');
  });

  it('scales gram entries like "200g paneer" accurately', () => {
    const res = parseNaturalMealText('200g paneer', []);
    expect(res.items).toHaveLength(1);
    expect(res.items[0].food.id).toBe('food_paneer');
    expect(res.items[0].caloriesKcal).toBe(530); // 2 * 265
  });
});

describe('Omnivore & Vegetarian 7-day meal generation and multi-goal schema', () => {
  it('includes real non-veg items in omnivore 7-day meal plans and excludes them for vegetarian', () => {
    const omnivorePlan = generateSevenDayMealPlan({
      filter: {
        dietaryPattern: 'omnivore',
        allergens: [],
        dislikedFoods: [],
      },
      calorieTarget: 1900,
    });

    const omnivoreFoodIds = omnivorePlan.days.flatMap((d) =>
      [...d.slots.breakfast, ...d.slots.lunch, ...d.slots.snack, ...d.slots.dinner].map((i) => i.foodId)
    );
    const hasNonVeg = omnivoreFoodIds.some((id) =>
      [
        'food_chicken_breast',
        'food_chicken_curry',
        'food_chicken_tikka',
        'food_chicken_rice_bowl',
        'food_fish_grilled',
        'food_fish_curry',
        'food_prawns_stirfry',
        'food_eggs_boiled',
        'food_egg_bhurji',
      ].includes(id)
    );
    expect(hasNonVeg).toBe(true);

    const vegPlan = generateSevenDayMealPlan({
      filter: {
        dietaryPattern: 'vegetarian',
        allergens: [],
        dislikedFoods: [],
      },
      calorieTarget: 1900,
    });

    const vegFoodIds = vegPlan.days.flatMap((d) =>
      [...d.slots.breakfast, ...d.slots.lunch, ...d.slots.snack, ...d.slots.dinner].map((i) => i.foodId)
    );
    for (const id of vegFoodIds) {
      const food = FOOD_CATALOG.find((f) => f.id === id);
      expect(food?.dietaryTags).toContain('vegetarian');
    }
  });

  it('validates multi-goal selection combining lose_fat and build_muscle as recomposition', () => {
    const parsed = onboardingFormSchema.safeParse({
      displayName: 'Lakshmi',
      ageYears: 48,
      sexForFormula: 'female',
      heightCm: 160,
      currentWeightKg: 66,
      primaryGoal: 'recomposition',
      selectedGoals: ['lose_fat', 'build_muscle'],
      goalPace: 'gentle',
      activityLevel: 'moderate',
      dietaryPattern: 'omnivore',
      allergens: [],
      equipment: ['bodyweight', 'dumbbells'],
      trainingExperience: 'beginner',
      trainingDaysPerWeek: 3,
      sessionDurationMinutes: 35,
      movementLimitations: ['knee_sensitivity'],
      region: 'IN',
      preferredUnits: 'metric',
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.selectedGoals).toEqual(['lose_fat', 'build_muscle']);
      expect(parsed.data.primaryGoal).toBe('recomposition');
    }
  });
});
