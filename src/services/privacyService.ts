import { supabase } from '../lib/supabase';

export interface FitwiseExportBundle {
  exportedAt: string;
  schemaVersion: string;
  userId: string;
  storageMode: 'supabase' | 'local_demo';
  data: Record<string, unknown>;
}

const DEMO_KEYS_PREFIXES = [
  'fitwise_demo_bundle_v1',
  'fitwise_demo_trackers_v1',
  'fitwise_demo_food_v1',
  'fitwise_demo_workouts_v1',
  'fitwise_onboarding_draft_v1',
  'fitwise_active_workout_draft_v1',
];

export async function exportAllUserData(
  userId: string,
  isDemo: boolean
): Promise<FitwiseExportBundle> {
  const exportedAt = new Date().toISOString();

  if (isDemo || !supabase) {
    const data: Record<string, unknown> = {};
    for (const prefix of DEMO_KEYS_PREFIXES) {
      const raw = localStorage.getItem(`${prefix}:${userId}`);
      if (raw) {
        data[prefix] = JSON.parse(raw);
      }
    }
    return {
      exportedAt,
      schemaVersion: '1.0.0',
      userId,
      storageMode: 'local_demo',
      data,
    };
  }

  const [
    profiles,
    preferences,
    targets,
    bodyMetrics,
    waterLogs,
    sleepLogs,
    checkins,
    habits,
    habitLogs,
    dailyActivities,
    mealLogs,
    mealPlans,
    workoutPlans,
    workoutLogs,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId),
    supabase.from('user_preferences').select('*').eq('user_id', userId),
    supabase.from('targets').select('*').eq('user_id', userId),
    supabase.from('body_metrics').select('*').eq('user_id', userId),
    supabase.from('water_logs').select('*').eq('user_id', userId),
    supabase.from('sleep_logs').select('*').eq('user_id', userId),
    supabase.from('wellness_checkins').select('*').eq('user_id', userId),
    supabase.from('habit_definitions').select('*').eq('user_id', userId),
    supabase.from('habit_logs').select('*').eq('user_id', userId),
    supabase.from('daily_activity_logs').select('*').eq('user_id', userId),
    supabase.from('meal_logs').select('*').eq('user_id', userId),
    supabase.from('meal_plans').select('*').eq('user_id', userId),
    supabase.from('workout_plans').select('*').eq('user_id', userId),
    supabase.from('workout_logs').select('*').eq('user_id', userId),
  ]);

  return {
    exportedAt,
    schemaVersion: '1.0.0',
    userId,
    storageMode: 'supabase',
    data: {
      profiles: profiles.data ?? [],
      user_preferences: preferences.data ?? [],
      targets: targets.data ?? [],
      body_metrics: bodyMetrics.data ?? [],
      water_logs: waterLogs.data ?? [],
      sleep_logs: sleepLogs.data ?? [],
      wellness_checkins: checkins.data ?? [],
      habit_definitions: habits.data ?? [],
      habit_logs: habitLogs.data ?? [],
      daily_activity_logs: dailyActivities.data ?? [],
      meal_logs: mealLogs.data ?? [],
      meal_plans: mealPlans.data ?? [],
      workout_plans: workoutPlans.data ?? [],
      workout_logs: workoutLogs.data ?? [],
    },
  };
}

export async function deleteAllUserData(userId: string, isDemo: boolean): Promise<void> {
  for (const prefix of DEMO_KEYS_PREFIXES) {
    try {
      localStorage.removeItem(`${prefix}:${userId}`);
    } catch {
      // Ignore
    }
  }

  if (isDemo || !supabase) {
    localStorage.removeItem('fitwise_demo_session');
    return;
  }

  // Delete user-owned rows across all tables (RLS enforces user_id = auth.uid())
  const tablesByUserId = [
    'habit_logs',
    'habit_definitions',
    'water_logs',
    'sleep_logs',
    'wellness_checkins',
    'daily_activity_logs',
    'meal_logs',
    'meal_plans',
    'workout_logs',
    'workout_plans',
    'body_metrics',
    'targets',
    'user_preferences',
  ];

  for (const table of tablesByUserId) {
    const { error } = await supabase.from(table).delete().eq('user_id', userId);
    if (error) throw error;
  }

  const { error: profileErr } = await supabase.from('profiles').delete().eq('id', userId);
  if (profileErr) throw profileErr;

  // Attempt optional server-side auth user deletion if configured on Cloudflare Pages
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (token) {
      await fetch('/api/account/delete', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  } catch {
    // Graceful fallback: personal data tables are already wiped and session signed out below
  }

  await supabase.auth.signOut();
}
