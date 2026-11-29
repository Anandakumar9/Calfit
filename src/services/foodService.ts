import { supabase } from '../lib/supabase';
import type { SevenDayMealPlan } from '../engine/nutrition';

export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export interface MealLogEntry {
  id: string;
  loggedAt: string;
  mealType: MealSlot;
  foodCatalogId: string | null;
  foodName: string;
  quantity: number;
  unit: string;
  nutritionSnapshot: {
    caloriesKcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fibreG: number;
    sourceName: string;
    dataConfidence: 'sourced' | 'estimated';
  };
  notes: string;
  isFavourite: boolean;
}

export interface MealPlanRecord {
  id: string;
  startDate: string;
  endDate: string;
  planData: SevenDayMealPlan;
  userApprovedAt: string | null;
}

const DEMO_FOOD_KEY = 'fitwise_demo_food_v1';

interface DemoFoodStore {
  mealLogs: MealLogEntry[];
  mealPlan: MealPlanRecord | null;
}

function loadDemoFood(userId: string): DemoFoodStore {
  const raw = localStorage.getItem(`${DEMO_FOOD_KEY}:${userId}`);
  if (raw) return JSON.parse(raw) as DemoFoodStore;
  return { mealLogs: [], mealPlan: null };
}

function saveDemoFood(userId: string, store: DemoFoodStore) {
  localStorage.setItem(`${DEMO_FOOD_KEY}:${userId}`, JSON.stringify(store));
}

export async function fetchFoodBundle(
  userId: string,
  isDemo: boolean
): Promise<{ mealLogs: MealLogEntry[]; activeMealPlan: MealPlanRecord | null }> {
  if (isDemo || !supabase) {
    const store = loadDemoFood(userId);
    return { mealLogs: store.mealLogs, activeMealPlan: store.mealPlan };
  }

  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

  const [logsRes, planRes] = await Promise.all([
    supabase
      .from('meal_logs')
      .select('*')
      .eq('user_id', userId)
      .gte('logged_at', fourteenDaysAgo.toISOString())
      .order('logged_at', { ascending: false })
      .limit(150),
    supabase
      .from('meal_plans')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (logsRes.error) throw logsRes.error;
  if (planRes.error) throw planRes.error;

  const mealLogs: MealLogEntry[] = (logsRes.data ?? []).map((row) => ({
    id: row.id,
    loggedAt: row.logged_at,
    mealType: row.meal_type,
    foodCatalogId: row.food_catalog_id,
    foodName: row.food_name,
    quantity: Number(row.quantity),
    unit: row.unit,
    nutritionSnapshot: row.nutrition_snapshot,
    notes: row.notes ?? '',
    isFavourite: Boolean(row.is_favourite),
  }));

  const activeMealPlan: MealPlanRecord | null = planRes.data
    ? {
        id: planRes.data.id,
        startDate: planRes.data.start_date,
        endDate: planRes.data.end_date,
        planData: planRes.data.plan_data as SevenDayMealPlan,
        userApprovedAt: planRes.data.user_approved_at,
      }
    : null;

  return { mealLogs, activeMealPlan };
}

export async function addMealLog(params: {
  userId: string;
  isDemo: boolean;
  mealType: MealSlot;
  foodCatalogId: string | null;
  foodName: string;
  quantity: number;
  unit: string;
  nutritionSnapshot: MealLogEntry['nutritionSnapshot'];
  isFavourite?: boolean;
}) {
  const loggedAt = new Date().toISOString();

  if (params.isDemo || !supabase) {
    const store = loadDemoFood(params.userId);
    store.mealLogs.unshift({
      id: crypto.randomUUID(),
      loggedAt,
      mealType: params.mealType,
      foodCatalogId: params.foodCatalogId,
      foodName: params.foodName,
      quantity: params.quantity,
      unit: params.unit,
      nutritionSnapshot: params.nutritionSnapshot,
      notes: '',
      isFavourite: Boolean(params.isFavourite),
    });
    saveDemoFood(params.userId, store);
    return;
  }

  const { error } = await supabase.from('meal_logs').insert({
    user_id: params.userId,
    logged_at: loggedAt,
    meal_type: params.mealType,
    food_catalog_id: params.foodCatalogId,
    food_name: params.foodName,
    quantity: params.quantity,
    unit: params.unit,
    nutrition_snapshot: params.nutritionSnapshot,
    is_favourite: Boolean(params.isFavourite),
  });
  if (error) throw error;
}

export async function deleteMealLog(params: { userId: string; isDemo: boolean; id: string }) {
  if (params.isDemo || !supabase) {
    const store = loadDemoFood(params.userId);
    store.mealLogs = store.mealLogs.filter((m) => m.id !== params.id);
    saveDemoFood(params.userId, store);
    return;
  }

  const { error } = await supabase
    .from('meal_logs')
    .delete()
    .eq('id', params.id)
    .eq('user_id', params.userId);
  if (error) throw error;
}

export async function toggleMealFavourite(params: {
  userId: string;
  isDemo: boolean;
  id: string;
  isFavourite: boolean;
}) {
  if (params.isDemo || !supabase) {
    const store = loadDemoFood(params.userId);
    const found = store.mealLogs.find((m) => m.id === params.id);
    if (found) found.isFavourite = params.isFavourite;
    saveDemoFood(params.userId, store);
    return;
  }

  const { error } = await supabase
    .from('meal_logs')
    .update({ is_favourite: params.isFavourite })
    .eq('id', params.id)
    .eq('user_id', params.userId);
  if (error) throw error;
}

export async function saveMealPlan(params: {
  userId: string;
  isDemo: boolean;
  planData: SevenDayMealPlan;
  approved?: boolean;
}) {
  const startDate = new Date().toISOString().slice(0, 10);
  const end = new Date();
  end.setDate(end.getDate() + 6);
  const endDate = end.toISOString().slice(0, 10);
  const approvedAt = params.approved ? new Date().toISOString() : null;

  if (params.isDemo || !supabase) {
    const store = loadDemoFood(params.userId);
    store.mealPlan = {
      id: crypto.randomUUID(),
      startDate,
      endDate,
      planData: params.planData,
      userApprovedAt: approvedAt,
    };
    saveDemoFood(params.userId, store);
    return store.mealPlan;
  }

  const { data, error } = await supabase
    .from('meal_plans')
    .insert({
      user_id: params.userId,
      start_date: startDate,
      end_date: endDate,
      plan_data: params.planData,
      user_approved_at: approvedAt,
    })
    .select('*')
    .single();
  if (error) throw error;

  return {
    id: data.id,
    startDate: data.start_date,
    endDate: data.end_date,
    planData: data.plan_data as SevenDayMealPlan,
    userApprovedAt: data.user_approved_at,
  };
}
