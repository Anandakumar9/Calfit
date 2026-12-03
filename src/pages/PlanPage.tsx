import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, RefreshCw, ShoppingBasket, Utensils, Dumbbell } from 'lucide-react';
import { FOOD_CATALOG } from '../data/foods';
import {
  buildGroceryList,
  filterSafeFoods,
  generateSevenDayMealPlan,
  scaleFoodNutrition,
  type MealPlanItem,
  type SevenDayMealPlan,
} from '../engine/nutrition';
import { useAuth } from '../context/AuthContext';
import { fetchUserBundle } from '../services/profileService';
import { fetchFoodBundle, saveMealPlan } from '../services/foodService';
import { Badge, Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { NativeDialog } from '../components/ui/Dialog';
import { WorkoutPlanPanel } from '../components/workout/WorkoutPlanPanel';

export function PlanPage() {
  const { user, isDemo } = useAuth();
  const queryClient = useQueryClient();
  const [section, setSection] = React.useState<'meals' | 'workouts'>('meals');
  const [selectedDayIdx, setSelectedDayIdx] = React.useState(0);
  const [showGrocery, setShowGrocery] = React.useState(false);
  const [swapTarget, setSwapTarget] = React.useState<{
    dayIndex: number;
    slot: 'breakfast' | 'lunch' | 'snack' | 'dinner';
    itemIndex: number;
  } | null>(null);
  const [busy, setBusy] = React.useState(false);

  const { data: userBundle } = useQuery({
    queryKey: ['userBundle', user?.id, isDemo],
    queryFn: () => fetchUserBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const { data: foodBundle, isLoading } = useQuery({
    queryKey: ['foodBundle', user?.id, isDemo],
    queryFn: () => fetchFoodBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const filterCtx = React.useMemo(
    () => ({
      dietaryPattern: userBundle?.profile?.dietaryPattern ?? 'omnivore',
      allergens: userBundle?.preferences?.allergens ?? [],
      dislikedFoods: userBundle?.preferences?.dislikedFoods ?? [],
    }),
    [userBundle]
  );

  const safeFoods = React.useMemo(() => filterSafeFoods(FOOD_CATALOG, filterCtx), [filterCtx]);
  const activePlan = foodBundle?.activeMealPlan?.planData ?? null;

  async function handleGeneratePlan(approved = false) {
    if (!user) return;
    setBusy(true);
    try {
      const planData = generateSevenDayMealPlan({
        filter: filterCtx,
        calorieTarget: userBundle?.activeTarget?.calorieTarget ?? 2000,
        mealCount: userBundle?.preferences?.mealCount ?? 3,
      });
      await saveMealPlan({ userId: user.id, isDemo, planData, approved });
      await queryClient.invalidateQueries({ queryKey: ['foodBundle', user.id, isDemo] });
    } finally {
      setBusy(false);
    }
  }

  async function handleApprovePlan() {
    if (!user || !activePlan) return;
    setBusy(true);
    try {
      await saveMealPlan({ userId: user.id, isDemo, planData: activePlan, approved: true });
      await queryClient.invalidateQueries({ queryKey: ['foodBundle', user.id, isDemo] });
    } finally {
      setBusy(false);
    }
  }

  async function handleSwapSelection(foodId: string) {
    if (!user || !activePlan || !swapTarget) return;
    const food = safeFoods.find((f) => f.id === foodId);
    if (!food) return;

    const nextPlan: SevenDayMealPlan = structuredClone(activePlan);
    const day = nextPlan.days[swapTarget.dayIndex];
    const scaled = scaleFoodNutrition(food, 1);
    const replacement: MealPlanItem = {
      foodId: food.id,
      foodName: food.name,
      multiplier: 1,
      servingLabel: `${food.servingQuantity} ${food.servingUnit}`,
      ...scaled,
      sourceName: food.sourceName,
      dataConfidence: food.dataConfidence,
    };

    day.slots[swapTarget.slot][swapTarget.itemIndex] = replacement;
    const allItems = [
      ...day.slots.breakfast,
      ...day.slots.lunch,
      ...day.slots.snack,
      ...day.slots.dinner,
    ];
    day.totals = allItems.reduce(
      (acc, i) => ({
        caloriesKcal: acc.caloriesKcal + i.caloriesKcal,
        proteinG: Math.round((acc.proteinG + i.proteinG) * 10) / 10,
        carbsG: Math.round((acc.carbsG + i.carbsG) * 10) / 10,
        fatG: Math.round((acc.fatG + i.fatG) * 10) / 10,
        fibreG: Math.round((acc.fibreG + i.fibreG) * 10) / 10,
      }),
      { caloriesKcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0 }
    );

    setSwapTarget(null);
    await saveMealPlan({ userId: user.id, isDemo, planData: nextPlan, approved: true });
    await queryClient.invalidateQueries({ queryKey: ['foodBundle', user.id, isDemo] });
  }

  const currentDay = activePlan?.days[selectedDayIdx];
  const groceryList = activePlan ? buildGroceryList(activePlan) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Personalised Plans</h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            Practical weekly food and workout templates adapted to your constraints.
          </p>
        </div>

        <div
          className="grid w-full sm:w-auto sm:inline-grid grid-cols-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-1 gap-1"
          role="tablist"
          aria-label="Plan sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'meals'}
            onClick={() => setSection('meals')}
            className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
              section === 'meals'
                ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <Utensils className="h-4 w-4 text-[var(--primary)] shrink-0" aria-hidden="true" />
            <span>7-Day Meals</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'workouts'}
            onClick={() => setSection('workouts')}
            className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
              section === 'workouts'
                ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <Dumbbell className="h-4 w-4 text-[var(--primary)] shrink-0" aria-hidden="true" />
            <span>Workouts</span>
          </button>
        </div>
      </div>

      {section === 'workouts' ? (
        <WorkoutPlanPanel />
      ) : isLoading ? (
        <div className="h-56 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
      ) : !activePlan ? (
        <Card className="p-6 space-y-4">
          <Badge tone="primary">Allergy-Safe Generator</Badge>
          <h2 className="text-xl font-bold">Generate your 7-day starter meal plan</h2>
          <p className="text-sm text-[var(--muted)] max-w-xl">
            Built from curated Indian and global foods matching your{' '}
            <strong>{filterCtx.dietaryPattern}</strong> pattern
            {filterCtx.allergens.length > 0
              ? ` and strictly excluding ${filterCtx.allergens.join(', ')}`
              : ''}
            . Numbers are flexible estimates—you can swap any food anytime.
          </p>
          <Button loading={busy} onClick={() => handleGeneratePlan(false)}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Generate 7-day meal plan
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Action bar */}
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Badge tone={foodBundle?.activeMealPlan?.userApprovedAt ? 'primary' : 'amber'}>
                  {foodBundle?.activeMealPlan?.userApprovedAt ? 'Approved plan' : 'Draft — review & approve'}
                </Badge>
                {filterCtx.allergens.length > 0 && (
                  <span className="text-xs text-[var(--muted)]">
                    Excluded: {filterCtx.allergens.join(', ')}
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--muted)]">{activePlan.notes[0]}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {!foodBundle?.activeMealPlan?.userApprovedAt && (
                <Button size="sm" loading={busy} onClick={handleApprovePlan}>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Approve plan
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={() => setShowGrocery(true)}>
                <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
                Grocery list ({groceryList.length})
              </Button>
              <Button size="sm" variant="ghost" loading={busy} onClick={() => handleGeneratePlan(false)}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Regenerate
              </Button>
            </div>
          </Card>

          {/* Day switcher */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {activePlan.days.map((day, idx) => (
              <button
                key={day.dayIndex}
                type="button"
                onClick={() => setSelectedDayIdx(idx)}
                className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedDayIdx === idx
                    ? 'bg-[var(--primary)] text-[var(--primary-ink)] shadow-2xs'
                    : 'bg-[var(--surface-subtle)] text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {day.dayLabel}
              </button>
            ))}
          </div>

          {/* Selected Day Meals */}
          {currentDay && (
            <div className="space-y-4">
              <Card className="flex flex-wrap items-center justify-between gap-2 bg-[var(--surface-subtle)] border-transparent">
                <span className="font-semibold text-sm">{currentDay.dayLabel} Estimated Totals</span>
                <span className="text-xs tabular-nums text-[var(--muted)]">
                  <strong className="text-[var(--text)]">{currentDay.totals.caloriesKcal} kcal</strong> · Protein{' '}
                  {currentDay.totals.proteinG}g · Carbs {currentDay.totals.carbsG}g · Fat{' '}
                  {currentDay.totals.fatG}g · Fiber <strong className="text-[var(--text)]">{currentDay.totals.fibreG}g</strong>
                </span>
              </Card>

              <div className="grid gap-4 sm:grid-cols-2">
                {(['breakfast', 'lunch', 'snack', 'dinner'] as const).map((slot) => (
                  <Card key={slot} className="space-y-3">
                    <h3 className="font-semibold text-base capitalize">{slot}</h3>
                    {currentDay.slots[slot].length === 0 ? (
                      <p className="text-xs text-[var(--muted)]">No eligible items for this slot.</p>
                    ) : (
                      <ul className="space-y-2.5">
                        {currentDay.slots[slot].map((item, itemIdx) => (
                          <li
                            key={`${item.foodId}-${itemIdx}`}
                            className="flex items-start justify-between gap-2 rounded-xl bg-[var(--surface-subtle)] p-3 text-sm"
                          >
                            <div>
                              <div className="font-medium">{item.foodName}</div>
                              <div className="text-xs text-[var(--muted)] tabular-nums">
                                {item.servingLabel} · {item.caloriesKcal} kcal · P {item.proteinG}g · Fiber {item.fibreG}g
                              </div>
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                setSwapTarget({ dayIndex: selectedDayIdx, slot, itemIndex: itemIdx })
                              }
                            >
                              Swap
                            </Button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Grocery List Dialog */}
      <NativeDialog
        open={showGrocery}
        onClose={() => setShowGrocery(false)}
        title="7-Day Grocery List"
      >
        <div className="space-y-3 text-sm">
          <p className="text-xs text-[var(--muted)]">
            Aggregated ingredients from your current 7-day meal plan (all allergy-safe).
          </p>
          <ul className="divide-y divide-[var(--border)]">
            {groceryList.map((g) => (
              <li key={g.foodId} className="flex items-center justify-between py-2">
                <span>{g.foodName}</span>
                <Badge>{g.occurrences}× this week</Badge>
              </li>
            ))}
          </ul>
        </div>
      </NativeDialog>

      {/* Safe Meal Swap Dialog */}
      <NativeDialog
        open={Boolean(swapTarget)}
        onClose={() => setSwapTarget(null)}
        title="Choose an allergy-safe alternative"
      >
        <div className="space-y-2 text-sm">
          <p className="text-xs text-[var(--muted)]">
            Only foods compatible with your dietary pattern and declared allergen exclusions are shown.
          </p>
          <ul className="divide-y divide-[var(--border)]">
            {safeFoods.map((food) => (
              <li key={food.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <div className="font-medium">{food.name}</div>
                  <div className="text-xs text-[var(--muted)] tabular-nums">
                    {food.servingQuantity} {food.servingUnit} · {food.caloriesKcal} kcal · P {food.proteinG}g · Fiber {food.fibreG}g
                  </div>
                </div>
                <Button size="sm" variant="secondary" onClick={() => handleSwapSelection(food.id)}>
                  Use this
                </Button>
              </li>
            ))}
          </ul>
        </div>
      </NativeDialog>
    </div>
  );
}
