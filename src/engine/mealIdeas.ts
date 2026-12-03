import { FOOD_CATALOG } from '../data/foods';
import { findFoodAllergenConflicts, parseNaturalMealText } from './nutrition';
import { sanitizePlainText } from '../utils/sanitize';

export interface IngredientRecipeIdea {
  title: string;
  steps: string[];
  estimatedNutrition: {
    caloriesKcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fibreG: number;
  };
  matchedFoods: ReturnType<typeof parseNaturalMealText>['items'];
  allergenWarnings: string[];
}

/**
 * Deterministic healthy meal-idea engine when a user lists ingredients on hand
 * (e.g., "I want to make breakfast. I had these items: brown bread, two eggs, and some milk").
 */
export function buildMealIdeaFromPrompt(
  rawPrompt: string,
  declaredAllergens: string[] = []
): IngredientRecipeIdea | null {
  const text = sanitizePlainText(rawPrompt, 500).toLowerCase();

  // Do NOT hijack general fat-loss, workout, or plan-building questions into a recipe card
  const isGoalOrPlanQuestion =
    /(lose\s+(?:some\s+)?(?:fat|weight)|weight\s+loss|fat\s+loss|mother|years\s+old|age\s+\d+|kg\b|workout|exercise|plan\s+(?:for|a|my))/.test(
      text
    );
  const hasExplicitRecipeIntent =
    /(what\s+can\s+i\s+(?:make|cook)|recipe|i\s+have|had\s+these\s+items|ingredients?|make\s+(?:breakfast|lunch|dinner|snack)|cook\s+(?:with|using))/.test(
      text
    );
  if (isGoalOrPlanQuestion && !hasExplicitRecipeIntent) {
    return null;
  }

  const parsed = parseNaturalMealText(text, declaredAllergens, FOOD_CATALOG);

  const hasBread =
    text.includes('bread') || parsed.items.some((i) => i.food.id === 'food_bread_whole_wheat');
  const hasEggs =
    text.includes('egg') || parsed.items.some((i) => i.food.id === 'food_eggs_boiled');
  const hasMilk =
    text.includes('milk') || parsed.items.some((i) => i.food.id === 'food_milk_toned');
  const hasOats =
    text.includes('oats') || parsed.items.some((i) => i.food.id === 'food_oats_rolled');
  const hasPaneer =
    text.includes('paneer') || parsed.items.some((i) => i.food.id === 'food_paneer');

  // Ensure key ingredients appear in matchedFoods for 1-tap logging
  const items = [...parsed.items];
  const ensureFood = (id: string, mult: number) => {
    if (!items.some((x) => x.food.id === id)) {
      const f = FOOD_CATALOG.find((c) => c.id === id);
      if (f) {
        items.push({
          rawPhrase: f.name,
          food: f,
          multiplier: mult,
          displayQuantity: `${mult} × ${f.servingUnit}`,
          caloriesKcal: Math.round(f.caloriesKcal * mult),
          proteinG: Math.round(f.proteinG * mult * 10) / 10,
          carbsG: Math.round(f.carbsG * mult * 10) / 10,
          fatG: Math.round(f.fatG * mult * 10) / 10,
          fibreG: Math.round(f.fibreG * mult * 10) / 10,
          allergenConflicts: findFoodAllergenConflicts(f, declaredAllergens),
        });
      }
    }
  };

  if (hasBread && hasEggs) {
    ensureFood('food_bread_whole_wheat', 2);
    ensureFood('food_eggs_boiled', 2);
    if (hasMilk) ensureFood('food_milk_toned', 0.25);

    const totals = items.reduce(
      (acc, i) => ({
        caloriesKcal: acc.caloriesKcal + i.caloriesKcal,
        proteinG: Math.round((acc.proteinG + i.proteinG) * 10) / 10,
        carbsG: Math.round((acc.carbsG + i.carbsG) * 10) / 10,
        fatG: Math.round((acc.fatG + i.fatG) * 10) / 10,
        fibreG: Math.round((acc.fibreG + i.fibreG) * 10) / 10,
      }),
      { caloriesKcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0 }
    );

    const warnings = Array.from(new Set(items.flatMap((i) => i.allergenConflicts)));

    return {
      title: hasMilk
        ? 'Quick Protein Pan-Toast (Egg + Milk Batter)'
        : 'Quick Egg & Whole-Wheat Pan Toast',
      steps: [
        hasMilk
          ? 'Whisk 2 eggs with a splash of milk (~50 ml) and a pinch of pepper or cinnamon in a wide bowl.'
          : 'Lightly whisk 2 eggs with a pinch of pepper or herbs in a bowl.',
        'Dip your brown / whole-wheat bread slices into the egg-milk mixture for 10–15 seconds per side.',
        'Heat a lightly greased non-stick pan on medium-low and toast 2–3 minutes per side until cooked through and golden.',
        'Optional: add a side fruit or cucumber slices for extra fibre.',
      ],
      estimatedNutrition: totals,
      matchedFoods: items,
      allergenWarnings: warnings,
    };
  }

  if (hasOats && hasMilk) {
    ensureFood('food_oats_rolled', 1);
    ensureFood('food_milk_toned', 1);
    const totals = items.reduce(
      (acc, i) => ({
        caloriesKcal: acc.caloriesKcal + i.caloriesKcal,
        proteinG: Math.round((acc.proteinG + i.proteinG) * 10) / 10,
        carbsG: Math.round((acc.carbsG + i.carbsG) * 10) / 10,
        fatG: Math.round((acc.fatG + i.fatG) * 10) / 10,
        fibreG: Math.round((acc.fibreG + i.fibreG) * 10) / 10,
      }),
      { caloriesKcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0 }
    );
    return {
      title: '5-Minute Warm Oats Bowl',
      steps: [
        'Simmer 40 g rolled oats with 200 ml milk for 4–5 minutes while stirring.',
        'Top with sliced banana or chia seeds if available for steady energy and fibre.',
      ],
      estimatedNutrition: totals,
      matchedFoods: items,
      allergenWarnings: Array.from(new Set(items.flatMap((i) => i.allergenConflicts))),
    };
  }

  if (hasPaneer || items.length > 0) {
    const totals = items.reduce(
      (acc, i) => ({
        caloriesKcal: acc.caloriesKcal + i.caloriesKcal,
        proteinG: Math.round((acc.proteinG + i.proteinG) * 10) / 10,
        carbsG: Math.round((acc.carbsG + i.carbsG) * 10) / 10,
        fatG: Math.round((acc.fatG + i.fatG) * 10) / 10,
        fibreG: Math.round((acc.fibreG + i.fibreG) * 10) / 10,
      }),
      { caloriesKcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0 }
    );

    if (hasExplicitRecipeIntent && items.length > 0) {
      return {
        title: `Quick Meal Idea using ${items.map((i) => i.food.name).join(' + ')}`,
        steps: [
          'Combine your protein and fibre-rich items with minimal cooking oil.',
          'Review the estimated portions below and tap Log if you prepare and eat this meal.',
        ],
        estimatedNutrition: totals,
        matchedFoods: items,
        allergenWarnings: Array.from(new Set(items.flatMap((i) => i.allergenConflicts))),
      };
    }
  }

  return null;
}
