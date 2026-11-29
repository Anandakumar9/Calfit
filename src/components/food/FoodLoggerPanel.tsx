import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  Copy,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { FOOD_CATALOG, type FoodCatalogItem } from '../../data/foods';
import {
  findFoodAllergenConflicts,
  parseNaturalMealText,
  scaleFoodNutrition,
  type ParsedMealLine,
} from '../../engine/nutrition';
import { getLocalDateKey } from '../../engine/trackers';
import { useAuth } from '../../context/AuthContext';
import { fetchUserBundle } from '../../services/profileService';
import {
  addMealLog,
  deleteMealLog,
  fetchFoodBundle,
  toggleMealFavourite,
  type MealSlot,
} from '../../services/foodService';
import { Badge, Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Field, inputBaseClass } from '../ui/Field';

export function FoodLoggerPanel() {
  const { user, isDemo } = useAuth();
  const queryClient = useQueryClient();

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

  const tz = userBundle?.profile?.timezone;
  const todayKey = getLocalDateKey(new Date(), tz);
  const declaredAllergens = userBundle?.preferences?.allergens ?? [];

  const [mealType, setMealType] = React.useState<MealSlot>('breakfast');
  const [naturalText, setNaturalText] = React.useState('');
  const [parsedPreview, setParsedPreview] = React.useState<{
    items: ParsedMealLine[];
    unmatchedPhrases: string[];
  } | null>(null);

  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedFood, setSelectedFood] = React.useState<FoodCatalogItem | null>(null);
  const [servingMultiplier, setServingMultiplier] = React.useState(1);

  const [showCustomForm, setShowCustomForm] = React.useState(false);
  const [customName, setCustomName] = React.useState('');
  const [customCalories, setCustomCalories] = React.useState('200');
  const [customProtein, setCustomProtein] = React.useState('10');
  const [customCarbs, setCustomCarbs] = React.useState('20');
  const [customFat, setCustomFat] = React.useState('6');
  const [customFiber, setCustomFiber] = React.useState('3');

  const [busy, setBusy] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  async function refreshFood() {
    if (!user) return;
    await queryClient.invalidateQueries({ queryKey: ['foodBundle', user.id, isDemo] });
  }

  function handleParseText(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    if (!naturalText.trim()) return;
    const result = parseNaturalMealText(naturalText, declaredAllergens);
    setParsedPreview(result);
  }

  async function handleConfirmParsedItems() {
    if (!user || !parsedPreview || parsedPreview.items.length === 0) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      for (const item of parsedPreview.items) {
        await addMealLog({
          userId: user.id,
          isDemo,
          mealType,
          foodCatalogId: item.food.id,
          foodName: item.food.name,
          quantity: Math.round(item.food.servingQuantity * item.multiplier * 10) / 10,
          unit: item.food.servingUnit,
          nutritionSnapshot: {
            caloriesKcal: item.caloriesKcal,
            proteinG: item.proteinG,
            carbsG: item.carbsG,
            fatG: item.fatG,
            fibreG: item.fibreG,
            sourceName: item.food.sourceName,
            dataConfidence: item.food.dataConfidence,
          },
        });
      }
      await refreshFood();
      setStatusMsg(`Logged ${parsedPreview.items.length} item(s) to ${mealType}.`);
      setNaturalText('');
      setParsedPreview(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save parsed meal.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogSelectedFood() {
    if (!user || !selectedFood) return;
    setBusy(true);
    setErrorMsg(null);
    const mult = Math.max(0.25, Number(servingMultiplier) || 1);
    const scaled = scaleFoodNutrition(selectedFood, mult);
    try {
      await addMealLog({
        userId: user.id,
        isDemo,
        mealType,
        foodCatalogId: selectedFood.id,
        foodName: selectedFood.name,
        quantity: Math.round(selectedFood.servingQuantity * mult * 10) / 10,
        unit: selectedFood.servingUnit,
        nutritionSnapshot: {
          ...scaled,
          sourceName: selectedFood.sourceName,
          dataConfidence: selectedFood.dataConfidence,
        },
      });
      await refreshFood();
      setStatusMsg(`Added ${selectedFood.name} to ${mealType}.`);
      setSelectedFood(null);
      setServingMultiplier(1);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to log food.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveCustomFood(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !customName.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await addMealLog({
        userId: user.id,
        isDemo,
        mealType,
        foodCatalogId: null,
        foodName: customName.trim(),
        quantity: 1,
        unit: 'serving',
        nutritionSnapshot: {
          caloriesKcal: Math.max(0, Math.round(Number(customCalories) || 0)),
          proteinG: Math.max(0, Number(customProtein) || 0),
          carbsG: Math.max(0, Number(customCarbs) || 0),
          fatG: Math.max(0, Number(customFat) || 0),
          fibreG: Math.max(0, Number(customFiber) || 0),
          sourceName: 'User custom entry',
          dataConfidence: 'estimated',
        },
      });
      await refreshFood();
      setStatusMsg(`Logged custom food "${customName.trim()}".`);
      setCustomName('');
      setShowCustomForm(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save custom food.');
    } finally {
      setBusy(false);
    }
  }

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterdayDate, tz);

  const todayLogs = (foodBundle?.mealLogs ?? []).filter(
    (m) => getLocalDateKey(new Date(m.loggedAt), tz) === todayKey
  );
  const yesterdayLogs = (foodBundle?.mealLogs ?? []).filter(
    (m) => getLocalDateKey(new Date(m.loggedAt), tz) === yesterdayKey
  );
  const favouriteLogs = (foodBundle?.mealLogs ?? []).filter((m) => m.isFavourite);

  async function handleRepeatYesterday() {
    if (!user || yesterdayLogs.length === 0) return;
    setBusy(true);
    try {
      for (const m of yesterdayLogs) {
        await addMealLog({
          userId: user.id,
          isDemo,
          mealType: m.mealType,
          foodCatalogId: m.foodCatalogId,
          foodName: m.foodName,
          quantity: m.quantity,
          unit: m.unit,
          nutritionSnapshot: m.nutritionSnapshot,
        });
      }
      await refreshFood();
      setStatusMsg(`Copied ${yesterdayLogs.length} item(s) from yesterday.`);
    } finally {
      setBusy(false);
    }
  }

  const filteredCatalog = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = !q
      ? FOOD_CATALOG.slice(0, 8)
      : FOOD_CATALOG.filter(
          (f) =>
            f.name.toLowerCase().includes(q) ||
            f.alternateNames.some((alt) => alt.toLowerCase().includes(q))
        );
    return list;
  }, [searchQuery]);

  const todayTotals = todayLogs.reduce(
    (acc, item) => ({
      caloriesKcal: acc.caloriesKcal + item.nutritionSnapshot.caloriesKcal,
      proteinG: Math.round((acc.proteinG + item.nutritionSnapshot.proteinG) * 10) / 10,
      carbsG: Math.round((acc.carbsG + item.nutritionSnapshot.carbsG) * 10) / 10,
      fatG: Math.round((acc.fatG + item.nutritionSnapshot.fatG) * 10) / 10,
      fibreG: Math.round((acc.fibreG + item.nutritionSnapshot.fibreG) * 10) / 10,
    }),
    { caloriesKcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0 }
  );

  return (
    <div className="space-y-5">
      {statusMsg && (
        <div role="status" className="rounded-xl bg-[var(--primary-soft)] px-4 py-3 text-sm font-medium text-[var(--primary)]">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="rounded-xl bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]">
          {errorMsg}
        </div>
      )}

      {/* Meal slot selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select meal slot">
          {(['breakfast', 'lunch', 'snack', 'dinner'] as const).map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => setMealType(slot)}
              className={`min-h-[40px] rounded-xl border px-3.5 text-sm font-medium capitalize cursor-pointer ${
                mealType === slot
                  ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
              }`}
            >
              {slot}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {yesterdayLogs.length > 0 && (
            <Button size="sm" variant="secondary" disabled={busy} onClick={handleRepeatYesterday}>
              <Copy className="h-4 w-4" aria-hidden="true" />
              Repeat yesterday ({yesterdayLogs.length})
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => setShowCustomForm((v) => !v)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Custom food
          </Button>
        </div>
      </div>

      {/* Natural Text Quick Meal Parser */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4.5 w-4.5 text-[var(--primary)]" aria-hidden="true" />
            <h2 className="font-semibold text-base">Quick Type a Meal</h2>
          </div>
          <Badge>Catalogue-verified</Badge>
        </div>

        <form onSubmit={handleParseText} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            aria-label="Describe what you ate"
            value={naturalText}
            onChange={(e) => setNaturalText(e.target.value)}
            placeholder='Try: "2 bread 1 spoon peanut butter" or "2 roti 1 bowl dal"'
            className={inputBaseClass}
          />
          <Button type="submit" variant="secondary" className="shrink-0">
            Parse & preview
          </Button>
        </form>

        {parsedPreview && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Preview before saving to {mealType}
            </div>

            {parsedPreview.items.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">
                Could not match those words in the curated catalogue yet. Try searching below or adding a custom food.
              </p>
            ) : (
              <>
                <ul className="space-y-2">
                  {parsedPreview.items.map((item, idx) => (
                    <li key={idx} className="rounded-xl bg-[var(--surface)] p-3 text-sm space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{item.food.name}</span>
                        <span className="tabular-nums font-medium">{item.caloriesKcal} kcal</span>
                      </div>
                      <div className="text-xs text-[var(--muted)] tabular-nums">
                        {item.displayQuantity} · P {item.proteinG}g · C {item.carbsG}g · F {item.fatG}g · Fiber {item.fibreG}g ({item.food.sourceName})
                      </div>
                      {item.allergenConflicts.length > 0 && (
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--danger)] pt-1">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Allergy alert: matches your declared {item.allergenConflicts.join(', ')}</span>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>

                {parsedPreview.unmatchedPhrases.length > 0 && (
                  <p className="text-xs text-[var(--amber)]">
                    Unmatched: {parsedPreview.unmatchedPhrases.join(', ')} — add manually below if needed.
                  </p>
                )}

                <div className="flex gap-2">
                  <Button size="sm" loading={busy} onClick={handleConfirmParsedItems}>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Confirm & log to {mealType}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setParsedPreview(null)}>
                    Cancel
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </Card>

      {/* Custom Food Form */}
      {showCustomForm && (
        <Card className="space-y-4">
          <h3 className="font-semibold text-base">Add Custom Food</h3>
          <form onSubmit={handleSaveCustomFood} className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <Field id="custom-food-name" label="Food name" required>
                <input
                  id="custom-food-name"
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className={inputBaseClass}
                  placeholder="e.g., Homemade sprout salad"
                />
              </Field>
            </div>
            <Field id="custom-cal" label="Calories (kcal)">
              <input id="custom-cal" type="number" min={0} value={customCalories} onChange={(e) => setCustomCalories(e.target.value)} className={inputBaseClass} />
            </Field>
            <Field id="custom-pro" label="Protein (g)">
              <input id="custom-pro" type="number" min={0} step="0.1" value={customProtein} onChange={(e) => setCustomProtein(e.target.value)} className={inputBaseClass} />
            </Field>
            <Field id="custom-fiber" label="Fiber (g)">
              <input id="custom-fiber" type="number" min={0} step="0.1" value={customFiber} onChange={(e) => setCustomFiber(e.target.value)} className={inputBaseClass} />
            </Field>
            <Field id="custom-carbs" label="Carbs (g)">
              <input id="custom-carbs" type="number" min={0} step="0.1" value={customCarbs} onChange={(e) => setCustomCarbs(e.target.value)} className={inputBaseClass} />
            </Field>
            <Field id="custom-fat" label="Fat (g)">
              <input id="custom-fat" type="number" min={0} step="0.1" value={customFat} onChange={(e) => setCustomFat(e.target.value)} className={inputBaseClass} />
            </Field>
            <div className="flex items-end">
              <Button type="submit" loading={busy} className="w-full">Save custom entry</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Curated Catalogue Search */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <Search className="h-4.5 w-4.5 text-[var(--primary)]" aria-hidden="true" />
          <h2 className="font-semibold text-base">Search Curated Food Catalogue</h2>
        </div>

        <input
          type="search"
          aria-label="Search foods"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search idli, roti, dal, paneer, chicken, eggs, oats…"
          className={inputBaseClass}
        />

        {selectedFood ? (
          <div className="rounded-xl border border-[var(--primary)] bg-[var(--primary-soft)] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold">{selectedFood.name}</h3>
                <p className="text-xs text-[var(--muted)]">
                  Base serving: {selectedFood.servingQuantity} {selectedFood.servingUnit} · {selectedFood.sourceName} ({selectedFood.dataConfidence})
                </p>
              </div>
              <Badge>{selectedFood.caloriesKcal} kcal / serving</Badge>
            </div>

            {findFoodAllergenConflicts(selectedFood, declaredAllergens).length > 0 && (
              <div className="rounded-lg bg-[var(--danger-soft)] p-2.5 text-xs font-semibold text-[var(--danger)] flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Allergen warning: contains {findFoodAllergenConflicts(selectedFood, declaredAllergens).join(', ')}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-end gap-3">
              <div className="w-36">
                <Field id="serving-mult" label="Servings">
                  <input
                    id="serving-mult"
                    type="number"
                    min={0.25}
                    max={20}
                    step={0.25}
                    value={servingMultiplier}
                    onChange={(e) => setServingMultiplier(Number(e.target.value))}
                    className={inputBaseClass}
                  />
                </Field>
              </div>
              <Button loading={busy} onClick={handleLogSelectedFood}>
                Add to {mealType}
              </Button>
              <Button variant="ghost" onClick={() => setSelectedFood(null)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {filteredCatalog.map((food) => {
              const conflicts = findFoodAllergenConflicts(food, declaredAllergens);
              return (
                <li key={food.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{food.name}</span>
                      {conflicts.length > 0 && (
                        <Badge tone="danger">Allergen: {conflicts.join(', ')}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-[var(--muted)] tabular-nums">
                      {food.servingQuantity} {food.servingUnit} · {food.caloriesKcal} kcal · P {food.proteinG}g · Fiber {food.fibreG}g · {food.sourceName}
                    </p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => setSelectedFood(food)}>
                    Select
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* Saved Favourites */}
      {favouriteLogs.length > 0 && (
        <Card className="space-y-3">
          <h3 className="font-semibold text-sm">Saved favourites (1-tap log to {mealType})</h3>
          <div className="flex flex-wrap gap-2">
            {favouriteLogs.slice(0, 6).map((fav) => (
              <Button
                key={fav.id}
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={async () => {
                  if (!user) return;
                  setBusy(true);
                  await addMealLog({
                    userId: user.id,
                    isDemo,
                    mealType,
                    foodCatalogId: fav.foodCatalogId,
                    foodName: fav.foodName,
                    quantity: fav.quantity,
                    unit: fav.unit,
                    nutritionSnapshot: fav.nutritionSnapshot,
                  });
                  await refreshFood();
                  setBusy(false);
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {fav.foodName}
              </Button>
            ))}
          </div>
        </Card>
      )}

      {/* Today's Food Diary */}
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-base">Today's Food Diary</h3>
          <div className="text-xs tabular-nums text-[var(--muted)]">
            Total: <strong className="text-[var(--text)]">{todayTotals.caloriesKcal} kcal</strong> · P{' '}
            {todayTotals.proteinG}g · C {todayTotals.carbsG}g · F {todayTotals.fatG}g · Fiber{' '}
            <strong className="text-[var(--text)]">{todayTotals.fibreG}g</strong>
          </div>
        </div>

        {isLoading ? (
          <div className="h-24 rounded-xl bg-[var(--surface-subtle)] animate-pulse" />
        ) : todayLogs.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No meals logged today yet.</p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {todayLogs.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge>{entry.mealType}</Badge>
                    <span className="font-medium truncate">{entry.foodName}</span>
                  </div>
                  <div className="text-xs text-[var(--muted)] tabular-nums mt-0.5">
                    {entry.quantity} {entry.unit} · {entry.nutritionSnapshot.caloriesKcal} kcal · P{' '}
                    {entry.nutritionSnapshot.proteinG}g · Fiber {entry.nutritionSnapshot.fibreG}g
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={entry.isFavourite ? 'Remove favourite' : 'Save favourite'}
                    onClick={async () => {
                      if (!user) return;
                      await toggleMealFavourite({
                        userId: user.id,
                        isDemo,
                        id: entry.id,
                        isFavourite: !entry.isFavourite,
                      });
                      await refreshFood();
                    }}
                    className={`p-2 cursor-pointer ${
                      entry.isFavourite ? 'text-[var(--amber)]' : 'text-[var(--muted)]'
                    }`}
                  >
                    <Star className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete meal entry"
                    onClick={async () => {
                      if (!user) return;
                      await deleteMealLog({ userId: user.id, isDemo, id: entry.id });
                      await refreshFood();
                    }}
                    className="p-2 text-[var(--muted)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
