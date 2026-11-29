import { supabase } from '../lib/supabase';
import { calculateSleepInterval, getLocalDateKey } from '../engine/trackers';

export interface WaterLogEntry {
  id: string;
  loggedAt: string;
  amountMl: number;
  beverageType: 'water' | 'tea' | 'coffee' | 'milk' | 'electrolyte' | 'other';
}

export interface SleepLogEntry {
  id: string;
  sleepStart: string;
  wakeTime: string;
  durationMinutes: number;
  awakenings: number;
  qualityRating: number;
  notes: string;
}

export interface WellnessCheckinEntry {
  id: string;
  recordedAt: string;
  stressRating: number | null;
  moodRating: number | null;
  energyRating: number | null;
  recoveryRating: 'fresh' | 'okay' | 'tired' | null;
  notes: string;
}

export interface HabitDefinitionEntry {
  id: string;
  name: string;
  isActive: boolean;
}

export interface HabitLogEntry {
  id: string;
  habitId: string;
  logDate: string;
  status: 'completed' | 'skipped';
}

export interface DailyActivityEntry {
  logDate: string;
  steps: number;
  fiberG: number;
}

export interface BodyMetricEntry {
  id: string;
  recordedAt: string;
  weightKg: number;
  waistCm: number | null;
  notes: string;
}

export interface TrackerBundle {
  waterLogs: WaterLogEntry[];
  sleepLogs: SleepLogEntry[];
  checkins: WellnessCheckinEntry[];
  habits: HabitDefinitionEntry[];
  habitLogs: HabitLogEntry[];
  dailyActivities: DailyActivityEntry[];
  bodyMetrics: BodyMetricEntry[];
}

const DEMO_TRACKERS_KEY = 'fitwise_demo_trackers_v1';

const DEFAULT_STARTER_HABITS = [
  'Protein with meals',
  'Eat vegetables or fruit',
  '15-minute walk break',
  '5-minute stretch or mobility',
  'Start evening wind-down routine',
];

function loadDemoTrackers(userId: string): TrackerBundle {
  const raw = localStorage.getItem(`${DEMO_TRACKERS_KEY}:${userId}`);
  if (raw) {
    return JSON.parse(raw) as TrackerBundle;
  }
  const initial: TrackerBundle = {
    waterLogs: [],
    sleepLogs: [],
    checkins: [],
    habits: DEFAULT_STARTER_HABITS.map((name) => ({
      id: crypto.randomUUID(),
      name,
      isActive: true,
    })),
    habitLogs: [],
    dailyActivities: [],
    bodyMetrics: [],
  };
  localStorage.setItem(`${DEMO_TRACKERS_KEY}:${userId}`, JSON.stringify(initial));
  return initial;
}

function saveDemoTrackers(userId: string, bundle: TrackerBundle) {
  localStorage.setItem(`${DEMO_TRACKERS_KEY}:${userId}`, JSON.stringify(bundle));
}

export async function fetchTrackerBundle(userId: string, isDemo: boolean): Promise<TrackerBundle> {
  if (isDemo || !supabase) {
    return loadDemoTrackers(userId);
  }

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const sinceIso = thirtyDaysAgo.toISOString();
  const sinceDate = sinceIso.slice(0, 10);

  const [waterRes, sleepRes, checkinRes, habitDefRes, habitLogRes, activityRes, metricRes] =
    await Promise.all([
      supabase
        .from('water_logs')
        .select('*')
        .eq('user_id', userId)
        .gte('logged_at', sinceIso)
        .order('logged_at', { ascending: false })
        .limit(120),
      supabase
        .from('sleep_logs')
        .select('*')
        .eq('user_id', userId)
        .gte('wake_time', sinceIso)
        .order('wake_time', { ascending: false })
        .limit(45),
      supabase
        .from('wellness_checkins')
        .select('*')
        .eq('user_id', userId)
        .gte('recorded_at', sinceIso)
        .order('recorded_at', { ascending: false })
        .limit(45),
      supabase
        .from('habit_definitions')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('created_at', { ascending: true }),
      supabase
        .from('habit_logs')
        .select('*')
        .eq('user_id', userId)
        .gte('log_date', sinceDate)
        .limit(200),
      supabase
        .from('daily_activity_logs')
        .select('*')
        .eq('user_id', userId)
        .gte('log_date', sinceDate)
        .order('log_date', { ascending: false })
        .limit(45),
      supabase
        .from('body_metrics')
        .select('*')
        .eq('user_id', userId)
        .gte('recorded_at', sinceIso)
        .order('recorded_at', { ascending: false })
        .limit(45),
    ]);

  if (waterRes.error) throw waterRes.error;
  if (sleepRes.error) throw sleepRes.error;
  if (checkinRes.error) throw checkinRes.error;
  if (habitDefRes.error) throw habitDefRes.error;
  if (habitLogRes.error) throw habitLogRes.error;
  if (activityRes.error) throw activityRes.error;
  if (metricRes.error) throw metricRes.error;

  let habits: HabitDefinitionEntry[] = (habitDefRes.data ?? []).map((h) => ({
    id: h.id,
    name: h.name,
    isActive: h.is_active,
  }));

  // Seed starter habits once for a new user if none exist
  if (habits.length === 0) {
    const { data: inserted, error: seedErr } = await supabase
      .from('habit_definitions')
      .insert(DEFAULT_STARTER_HABITS.map((name) => ({ user_id: userId, name })))
      .select('*');
    if (!seedErr && inserted) {
      habits = inserted.map((h) => ({ id: h.id, name: h.name, isActive: h.is_active }));
    }
  }

  return {
    waterLogs: (waterRes.data ?? []).map((w) => ({
      id: w.id,
      loggedAt: w.logged_at,
      amountMl: w.amount_ml,
      beverageType: w.beverage_type,
    })),
    sleepLogs: (sleepRes.data ?? []).map((s) => ({
      id: s.id,
      sleepStart: s.sleep_start,
      wakeTime: s.wake_time,
      durationMinutes: s.duration_minutes,
      awakenings: s.awakenings,
      qualityRating: s.quality_rating,
      notes: s.notes ?? '',
    })),
    checkins: (checkinRes.data ?? []).map((c) => ({
      id: c.id,
      recordedAt: c.recorded_at,
      stressRating: c.stress_rating,
      moodRating: c.mood_rating,
      energyRating: c.energy_rating,
      recoveryRating: c.recovery_rating,
      notes: c.notes ?? '',
    })),
    habits,
    habitLogs: (habitLogRes.data ?? []).map((hl) => ({
      id: hl.id,
      habitId: hl.habit_id,
      logDate: hl.log_date,
      status: hl.status,
    })),
    dailyActivities: (activityRes.data ?? []).map((a) => ({
      logDate: a.log_date,
      steps: a.steps,
      fiberG: a.fiber_g,
    })),
    bodyMetrics: (metricRes.data ?? []).map((m) => ({
      id: m.id,
      recordedAt: m.recorded_at,
      weightKg: Number(m.weight_kg),
      waistCm: m.waist_cm !== null ? Number(m.waist_cm) : null,
      notes: m.notes ?? '',
    })),
  };
}

export async function addWaterLog(params: {
  userId: string;
  isDemo: boolean;
  amountMl: number;
  beverageType?: WaterLogEntry['beverageType'];
}) {
  const loggedAt = new Date().toISOString();
  const beverageType = params.beverageType ?? 'water';

  if (params.isDemo || !supabase) {
    const bundle = loadDemoTrackers(params.userId);
    bundle.waterLogs.unshift({
      id: crypto.randomUUID(),
      loggedAt,
      amountMl: params.amountMl,
      beverageType,
    });
    saveDemoTrackers(params.userId, bundle);
    return;
  }

  const { error } = await supabase.from('water_logs').insert({
    user_id: params.userId,
    logged_at: loggedAt,
    amount_ml: params.amountMl,
    beverage_type: beverageType,
  });
  if (error) throw error;
}

export async function deleteWaterLog(params: { userId: string; isDemo: boolean; id: string }) {
  if (params.isDemo || !supabase) {
    const bundle = loadDemoTrackers(params.userId);
    bundle.waterLogs = bundle.waterLogs.filter((w) => w.id !== params.id);
    saveDemoTrackers(params.userId, bundle);
    return;
  }

  const { error } = await supabase
    .from('water_logs')
    .delete()
    .eq('id', params.id)
    .eq('user_id', params.userId);
  if (error) throw error;
}

export async function addSleepLog(params: {
  userId: string;
  isDemo: boolean;
  wakeDateKey: string;
  bedTimeHHMM: string;
  wakeTimeHHMM: string;
  awakenings: number;
  qualityRating: number;
  notes?: string;
}) {
  const interval = calculateSleepInterval(
    params.wakeDateKey,
    params.bedTimeHHMM,
    params.wakeTimeHHMM
  );

  if (params.isDemo || !supabase) {
    const bundle = loadDemoTrackers(params.userId);
    bundle.sleepLogs.unshift({
      id: crypto.randomUUID(),
      sleepStart: interval.sleepStartIso,
      wakeTime: interval.wakeTimeIso,
      durationMinutes: interval.durationMinutes,
      awakenings: params.awakenings,
      qualityRating: params.qualityRating,
      notes: params.notes ?? '',
    });
    saveDemoTrackers(params.userId, bundle);
    return interval;
  }

  const { error } = await supabase.from('sleep_logs').insert({
    user_id: params.userId,
    sleep_start: interval.sleepStartIso,
    wake_time: interval.wakeTimeIso,
    duration_minutes: interval.durationMinutes,
    awakenings: params.awakenings,
    quality_rating: params.qualityRating,
    notes: params.notes || null,
  });
  if (error) throw error;
  return interval;
}

export async function deleteSleepLog(params: { userId: string; isDemo: boolean; id: string }) {
  if (params.isDemo || !supabase) {
    const bundle = loadDemoTrackers(params.userId);
    bundle.sleepLogs = bundle.sleepLogs.filter((s) => s.id !== params.id);
    saveDemoTrackers(params.userId, bundle);
    return;
  }

  const { error } = await supabase
    .from('sleep_logs')
    .delete()
    .eq('id', params.id)
    .eq('user_id', params.userId);
  if (error) throw error;
}

export async function addWellnessCheckin(params: {
  userId: string;
  isDemo: boolean;
  stressRating: number | null;
  moodRating: number | null;
  energyRating: number | null;
  recoveryRating: 'fresh' | 'okay' | 'tired' | null;
  notes?: string;
}) {
  const recordedAt = new Date().toISOString();
  if (params.isDemo || !supabase) {
    const bundle = loadDemoTrackers(params.userId);
    bundle.checkins.unshift({
      id: crypto.randomUUID(),
      recordedAt,
      stressRating: params.stressRating,
      moodRating: params.moodRating,
      energyRating: params.energyRating,
      recoveryRating: params.recoveryRating,
      notes: params.notes ?? '',
    });
    saveDemoTrackers(params.userId, bundle);
    return;
  }

  const { error } = await supabase.from('wellness_checkins').insert({
    user_id: params.userId,
    recorded_at: recordedAt,
    stress_rating: params.stressRating,
    mood_rating: params.moodRating,
    energy_rating: params.energyRating,
    recovery_rating: params.recoveryRating,
    notes: params.notes || null,
  });
  if (error) throw error;
}

export async function toggleHabitForDate(params: {
  userId: string;
  isDemo: boolean;
  habitId: string;
  logDate?: string;
  completed: boolean;
}) {
  const logDate = params.logDate ?? getLocalDateKey();

  if (params.isDemo || !supabase) {
    const bundle = loadDemoTrackers(params.userId);
    bundle.habitLogs = bundle.habitLogs.filter(
      (hl) => !(hl.habitId === params.habitId && hl.logDate === logDate)
    );
    if (params.completed) {
      bundle.habitLogs.push({
        id: crypto.randomUUID(),
        habitId: params.habitId,
        logDate,
        status: 'completed',
      });
    }
    saveDemoTrackers(params.userId, bundle);
    return;
  }

  if (params.completed) {
    const { error } = await supabase.from('habit_logs').upsert(
      {
        user_id: params.userId,
        habit_id: params.habitId,
        log_date: logDate,
        status: 'completed',
      },
      { onConflict: 'habit_id,log_date' }
    );
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('habit_logs')
      .delete()
      .eq('user_id', params.userId)
      .eq('habit_id', params.habitId)
      .eq('log_date', logDate);
    if (error) throw error;
  }
}

export async function addCustomHabit(params: { userId: string; isDemo: boolean; name: string }) {
  const cleanName = params.name.trim();
  if (!cleanName) return;

  if (params.isDemo || !supabase) {
    const bundle = loadDemoTrackers(params.userId);
    bundle.habits.push({ id: crypto.randomUUID(), name: cleanName, isActive: true });
    saveDemoTrackers(params.userId, bundle);
    return;
  }

  const { error } = await supabase
    .from('habit_definitions')
    .insert({ user_id: params.userId, name: cleanName });
  if (error) throw error;
}

export async function upsertDailyActivity(params: {
  userId: string;
  isDemo: boolean;
  logDate?: string;
  steps: number;
  fiberG: number;
}) {
  const logDate = params.logDate ?? getLocalDateKey();

  if (params.isDemo || !supabase) {
    const bundle = loadDemoTrackers(params.userId);
    const existing = bundle.dailyActivities.find((a) => a.logDate === logDate);
    if (existing) {
      existing.steps = params.steps;
      existing.fiberG = params.fiberG;
    } else {
      bundle.dailyActivities.unshift({ logDate, steps: params.steps, fiberG: params.fiberG });
    }
    saveDemoTrackers(params.userId, bundle);
    return;
  }

  const { error } = await supabase.from('daily_activity_logs').upsert(
    {
      user_id: params.userId,
      log_date: logDate,
      steps: params.steps,
      fiber_g: params.fiberG,
    },
    { onConflict: 'user_id,log_date' }
  );
  if (error) throw error;
}

export async function addBodyMetric(params: {
  userId: string;
  isDemo: boolean;
  weightKg: number;
  waistCm: number | null;
  notes?: string;
}) {
  const recordedAt = new Date().toISOString();

  if (params.isDemo || !supabase) {
    const bundle = loadDemoTrackers(params.userId);
    bundle.bodyMetrics.unshift({
      id: crypto.randomUUID(),
      recordedAt,
      weightKg: params.weightKg,
      waistCm: params.waistCm,
      notes: params.notes ?? '',
    });
    saveDemoTrackers(params.userId, bundle);
    return;
  }

  const { error } = await supabase.from('body_metrics').insert({
    user_id: params.userId,
    recorded_at: recordedAt,
    weight_kg: params.weightKg,
    waist_cm: params.waistCm,
    notes: params.notes || null,
  });
  if (error) throw error;
}
