import { FOOD_CATALOG, type FoodCatalogItem } from '../data/foods';

export interface FoodFilterContext {
  dietaryPattern: 'vegetarian' | 'vegan' | 'eggetarian' | 'pescatarian' | 'omnivore' | 'other';
  allergens: string[];
  dislikedFoods: string[];
}

export interface ParsedMealLine {
  rawPhrase: string;
  food: FoodCatalogItem;
  multiplier: number;
  displayQuantity: string;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  allergenConflicts: string[];
}

export interface MealPlanItem {
  foodId: string;
  foodName: string;
  multiplier: number;
  servingLabel: string;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  sourceName: string;
  dataConfidence: 'sourced' | 'estimated';
}

export interface MealPlanDay {
  dayIndex: number;
  dayLabel: string;
  slots: {
    breakfast: MealPlanItem[];
    lunch: MealPlanItem[];
    snack: MealPlanItem[];
    dinner: MealPlanItem[];
  };
  totals: {
    caloriesKcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fibreG: number;
  };
}

export interface SevenDayMealPlan {
  days: MealPlanDay[];
  notes: string[];
}

const ALLERGEN_SYNONYMS: Record<string, string[]> = {
  peanuts: ['peanut', 'peanuts', 'groundnut'],
  'tree nuts': ['tree nut', 'tree nuts', 'almond', 'almonds', 'cashew', 'walnut'],
  'dairy / milk': ['dairy', 'milk', 'paneer', 'curd', 'dahi', 'yogurt', 'cheese', 'butter', 'ghee', 'whey'],
  eggs: ['egg', 'eggs'],
  soy: ['soy', 'soya', 'tofu'],
  'wheat / gluten': ['wheat', 'gluten', 'bread', 'roti', 'chapati', 'atta'],
  fish: ['fish', 'salmon', 'rohu', 'mackerel', 'tuna'],
  shellfish: ['shellfish', 'shrimp', 'prawn', 'crab'],
  sesame: ['sesame', 'til'],
};

function normalize(str: string): string {
  return str.toLowerCase().trim();
}

export function findFoodAllergenConflicts(
  food: FoodCatalogItem,
  declaredAllergens: string[]
): string[] {
  if (declaredAllergens.length === 0) return [];
  const conflicts: string[] = [];

  for (const declared of declaredAllergens) {
    const normDeclared = normalize(declared);
    const terms = ALLERGEN_SYNONYMS[normDeclared] ?? [normDeclared];

    const matchesTag = food.allergens.some((a) => {
      const normTag = normalize(a);
      return normTag === normDeclared || terms.some((t) => normTag.includes(t) || normDeclared.includes(normTag));
    });

    const matchesName = terms.some(
      (t) =>
        normalize(food.name).includes(t) ||
        food.alternateNames.some((alt) => normalize(alt).includes(t))
    );

    if (matchesTag || matchesName) {
      conflicts.push(declared);
    }
  }

  return Array.from(new Set(conflicts));
}

export function isFoodAllowed(food: FoodCatalogItem, ctx: FoodFilterContext): boolean {
  // 1. Hard allergen exclusion
  if (findFoodAllergenConflicts(food, ctx.allergens).length > 0) {
    return false;
  }

  // 2. Dietary pattern
  if (ctx.dietaryPattern !== 'other') {
    if (!food.dietaryTags.includes(ctx.dietaryPattern)) {
      return false;
    }
  }

  // 3. Disliked foods
  if (ctx.dislikedFoods.length > 0) {
    const hay = `${food.name} ${food.alternateNames.join(' ')}`.toLowerCase();
    for (const disliked of ctx.dislikedFoods) {
      const d = normalize(disliked);
      if (d && hay.includes(d)) return false;
    }
  }

  return true;
}

export function filterSafeFoods(
  foods: FoodCatalogItem[],
  ctx: FoodFilterContext
): FoodCatalogItem[] {
  return foods.filter((f) => isFoodAllowed(f, ctx));
}

export function scaleFoodNutrition(food: FoodCatalogItem, multiplier: number) {
  return {
    caloriesKcal: Math.round(food.caloriesKcal * multiplier),
    proteinG: Math.round(food.proteinG * multiplier * 10) / 10,
    carbsG: Math.round(food.carbsG * multiplier * 10) / 10,
    fatG: Math.round(food.fatG * multiplier * 10) / 10,
    fibreG: Math.round(food.fibreG * multiplier * 10) / 10,
  };
}

/**
 * Deterministically parses natural meal text such as:
 * "2 bread 1 spoon peanut butter" or "2 roti, 1 bowl dal, 100g paneer"
 * into catalogue-verified candidates requiring user confirmation before saving.
 */
export function parseNaturalMealText(
  rawText: string,
  declaredAllergens: string[] = [],
  catalog: FoodCatalogItem[] = FOOD_CATALOG
): { items: ParsedMealLine[]; unmatchedPhrases: string[] } {
  const cleaned = rawText
    .replace(/\band\b/gi, ',')
    .replace(/\bwith\b/gi, ',')
    .replace(/\+/g, ',');

  // Split by comma/newline OR before a quantity token like "2 bread 1 spoon peanut butter"
  const roughSegments = cleaned
    .split(/[\n,;]+/)
    .flatMap((seg) => seg.split(/(?=\b\d+(?:\.\d+)?\s*(?:g|gm|grams|ml|slices?|spoons?|tbsp|tsp|bowls?|cups?|pieces?|eggs?)?\s+[a-z])/i))
    .map((s) => s.trim())
    .filter(Boolean);

  const items: ParsedMealLine[] = [];
  const unmatchedPhrases: string[] = [];

  for (const segment of roughSegments) {
    const qtyMatch = segment.match(
      /^(\d+(?:\.\d+)?)\s*(g|gm|grams|ml|slice|slices|spoon|spoons|tbsp|tsp|bowl|bowls|cup|cups|piece|pieces|egg|eggs|glass)?\s*(.+)$/i
    );

    const rawQty = qtyMatch ? Number(qtyMatch[1]) : 1;
    const rawUnit = qtyMatch?.[2]?.toLowerCase() ?? '';
    const foodQuery = normalize(qtyMatch ? qtyMatch[3] : segment);

    if (!foodQuery || foodQuery.length < 2) continue;

    // Rank matching food in catalog by exact/alternate name match
    let bestFood: FoodCatalogItem | null = null;
    let bestScore = 0;

    for (const food of catalog) {
      const names = [food.name, ...food.alternateNames].map(normalize);
      let score = 0;
      for (const n of names) {
        if (n === foodQuery) score = Math.max(score, 100);
        else if (foodQuery.includes(n)) score = Math.max(score, 80 + n.length);
        else if (n.includes(foodQuery)) score = Math.max(score, 60 + foodQuery.length);
      }
      if (score > bestScore) {
        bestScore = score;
        bestFood = food;
      }
    }

    if (!bestFood) {
      unmatchedPhrases.push(segment);
      continue;
    }

    // Scale multiplier appropriately when user types grams/ml vs count
    let multiplier = rawQty;
    if ((rawUnit === 'g' || rawUnit === 'gm' || rawUnit === 'grams' || rawUnit === 'ml') && bestFood.servingQuantity >= 10) {
      multiplier = Math.max(0.1, rawQty / bestFood.servingQuantity);
    } else if (rawUnit === 'tsp') {
      multiplier = rawQty * 0.33;
    }

    const scaled = scaleFoodNutrition(bestFood, multiplier);
    const conflicts = findFoodAllergenConflicts(bestFood, declaredAllergens);

    items.push({
      rawPhrase: segment,
      food: bestFood,
      multiplier: Math.round(multiplier * 100) / 100,
      displayQuantity: `${rawQty}${rawUnit ? ` ${rawUnit}` : ''} (${bestFood.servingUnit})`,
      ...scaled,
      allergenConflicts: conflicts,
    });
  }

  return { items, unmatchedPhrases };
}

function toMealPlanItem(food: FoodCatalogItem, multiplier = 1): MealPlanItem {
  const scaled = scaleFoodNutrition(food, multiplier);
  return {
    foodId: food.id,
    foodName: food.name,
    multiplier,
    servingLabel: `${multiplier === 1 ? food.servingQuantity : Math.round(food.servingQuantity * multiplier * 10) / 10} ${food.servingUnit}`,
    ...scaled,
    sourceName: food.sourceName,
    dataConfidence: food.dataConfidence,
  };
}

/**
 * Generates an approximate 7-day meal plan strictly from safe, allergy-excluded catalogue foods.
 */
export function generateSevenDayMealPlan(params: {
  filter: FoodFilterContext;
  calorieTarget: number;
  mealCount?: number;
}): SevenDayMealPlan {
  const safeFoods = filterSafeFoods(FOOD_CATALOG, params.filter);

  const pickRotating = (
    slot: 'breakfast' | 'lunch' | 'snack' | 'dinner',
    categories: FoodCatalogItem['category'][],
    dayIdx: number,
    fallbackIdx = 0
  ): FoodCatalogItem | null => {
    const rawPool = safeFoods.filter(
      (f) => f.mealSlots.includes(slot) && categories.includes(f.category)
    );
    const pool =
      params.filter.dietaryPattern === 'omnivore' ||
      params.filter.dietaryPattern === 'pescatarian' ||
      params.filter.dietaryPattern === 'eggetarian'
        ? [...rawPool].sort((a, b) => {
            // Interleave / prioritize non-veg & egg options ahead of plain plant-only proteins for non-veg users
            const aNonVeg = !a.dietaryTags.includes('vegetarian') ? 1 : 0;
            const bNonVeg = !b.dietaryTags.includes('vegetarian') ? 1 : 0;
            return bNonVeg - aNonVeg;
          })
        : rawPool;

    if (pool.length === 0) {
      const anySlot = safeFoods.filter((f) => f.mealSlots.includes(slot));
      if (anySlot.length === 0) return null;
      return anySlot[(dayIdx + fallbackIdx) % anySlot.length];
    }
    return pool[(dayIdx + fallbackIdx) % pool.length];
  };

  const dayNames = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'];
  const days: MealPlanDay[] = [];

  for (let d = 0; d < 7; d++) {
    const breakfast: MealPlanItem[] = [];
    const lunch: MealPlanItem[] = [];
    const snack: MealPlanItem[] = [];
    const dinner: MealPlanItem[] = [];

    const bMain = pickRotating('breakfast', ['meal', 'carb'], d);
    const bPro = pickRotating('breakfast', ['protein', 'fat'], d);
    const bFruit = pickRotating('breakfast', ['fruit'], d);
    if (bMain) breakfast.push(toMealPlanItem(bMain, bMain.id === 'food_idli' ? 3 : 1));
    if (bPro && bPro.id !== bMain?.id) breakfast.push(toMealPlanItem(bPro, bPro.id === 'food_eggs_boiled' ? 2 : 1));
    if (bFruit) breakfast.push(toMealPlanItem(bFruit, 1));

    const lCarb = pickRotating('lunch', ['carb'], d);
    const lPro = pickRotating('lunch', ['protein'], d);
    const lVeg = pickRotating('lunch', ['vegetable'], d);
    if (lCarb) lunch.push(toMealPlanItem(lCarb, lCarb.id === 'food_roti_wheat' ? 2 : 1));
    if (lPro) lunch.push(toMealPlanItem(lPro, 1));
    if (lVeg) lunch.push(toMealPlanItem(lVeg, 1));

    const sItem = pickRotating('snack', ['snack', 'fruit', 'fat'], d, 1);
    if (sItem) snack.push(toMealPlanItem(sItem, 1));

    const dPro = pickRotating('dinner', ['protein', 'meal'], d, 1);
    const dCarb = pickRotating('dinner', ['carb'], d, 1);
    const dVeg = pickRotating('dinner', ['vegetable'], d, 1);
    if (dPro) dinner.push(toMealPlanItem(dPro, dPro.id === 'food_eggs_boiled' ? 2 : 1));
    if (dCarb) dinner.push(toMealPlanItem(dCarb, dCarb.id === 'food_roti_wheat' ? 2 : 1));
    if (dVeg) dinner.push(toMealPlanItem(dVeg, 1));

    const allItems = [...breakfast, ...lunch, ...snack, ...dinner];
    const totals = allItems.reduce(
      (acc, item) => ({
        caloriesKcal: acc.caloriesKcal + item.caloriesKcal,
        proteinG: Math.round((acc.proteinG + item.proteinG) * 10) / 10,
        carbsG: Math.round((acc.carbsG + item.carbsG) * 10) / 10,
        fatG: Math.round((acc.fatG + item.fatG) * 10) / 10,
        fibreG: Math.round((acc.fibreG + item.fibreG) * 10) / 10,
      }),
      { caloriesKcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0 }
    );

    days.push({
      dayIndex: d,
      dayLabel: dayNames[d],
      slots: { breakfast, lunch, snack, dinner },
      totals,
    });
  }

  return {
    days,
    notes: [
      `Generated from ${safeFoods.length} catalogue items after applying your dietary pattern and hard allergen exclusions.`,
      `Values are approximate starting estimates near your ${params.calorieTarget} kcal target—adjust portions anytime.`,
    ],
  };
}

export function buildGroceryList(
  plan: SevenDayMealPlan
): Array<{ foodId: string; foodName: string; occurrences: number }> {
  const counts = new Map<string, { foodId: string; foodName: string; occurrences: number }>();
  for (const day of plan.days) {
    const all = [
      ...day.slots.breakfast,
      ...day.slots.lunch,
      ...day.slots.snack,
      ...day.slots.dinner,
    ];
    for (const item of all) {
      const existing = counts.get(item.foodId);
      if (existing) {
        existing.occurrences += 1;
      } else {
        counts.set(item.foodId, {
          foodId: item.foodId,
          foodName: item.foodName,
          occurrences: 1,
        });
      }
    }
  }
  return Array.from(counts.values()).sort((a, b) => b.occurrences - a.occurrences);
}
