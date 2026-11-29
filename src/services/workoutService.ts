import { supabase } from '../lib/supabase';
import type { WeeklyWorkoutPlan } from '../engine/workoutPlanner';
import type { LoggedSet } from '../engine/progression';

export interface LoggedExerciseRecord {
  exerciseId: string;
  exerciseName: string;
  repRange: string;
  sets: LoggedSet[];
}

export interface WorkoutLogEntry {
  id: string;
  workoutDate: string;
  sessionTitle: string;
  exercisesData: LoggedExerciseRecord[];
  durationMinutes: number;
  effortRating: number | null;
  sorenessNotes: string;
  notes: string;
}

export interface WorkoutPlanRecord {
  id: string;
  name: string;
  programmeVersion: string;
  scheduleData: WeeklyWorkoutPlan;
  userApprovedAt: string | null;
}

const DEMO_WORKOUT_KEY = 'fitwise_demo_workouts_v1';
const ACTIVE_SESSION_DRAFT_KEY = 'fitwise_active_workout_draft_v1';

interface DemoWorkoutStore {
  workoutPlan: WorkoutPlanRecord | null;
  workoutLogs: WorkoutLogEntry[];
}

function loadDemoWorkouts(userId: string): DemoWorkoutStore {
  const raw = localStorage.getItem(`${DEMO_WORKOUT_KEY}:${userId}`);
  if (raw) return JSON.parse(raw) as DemoWorkoutStore;
  return { workoutPlan: null, workoutLogs: [] };
}

function saveDemoWorkouts(userId: string, store: DemoWorkoutStore) {
  localStorage.setItem(`${DEMO_WORKOUT_KEY}:${userId}`, JSON.stringify(store));
}

export function saveActiveWorkoutDraft(
  userId: string,
  draft: { sessionTitle: string; exercises: LoggedExerciseRecord[]; startedAtMs: number }
) {
  try {
    localStorage.setItem(`${ACTIVE_SESSION_DRAFT_KEY}:${userId}`, JSON.stringify(draft));
  } catch {
    // Ignore
  }
}

export function loadActiveWorkoutDraft(
  userId: string
): { sessionTitle: string; exercises: LoggedExerciseRecord[]; startedAtMs: number } | null {
  try {
    const raw = localStorage.getItem(`${ACTIVE_SESSION_DRAFT_KEY}:${userId}`);
    return raw
      ? (JSON.parse(raw) as { sessionTitle: string; exercises: LoggedExerciseRecord[]; startedAtMs: number })
      : null;
  } catch {
    return null;
  }
}

export function clearActiveWorkoutDraft(userId: string) {
  try {
    localStorage.removeItem(`${ACTIVE_SESSION_DRAFT_KEY}:${userId}`);
  } catch {
    // Ignore
  }
}

export async function fetchWorkoutBundle(
  userId: string,
  isDemo: boolean
): Promise<{ activeWorkoutPlan: WorkoutPlanRecord | null; workoutLogs: WorkoutLogEntry[] }> {
  if (isDemo || !supabase) {
    const store = loadDemoWorkouts(userId);
    return { activeWorkoutPlan: store.workoutPlan, workoutLogs: store.workoutLogs };
  }

  const [planRes, logsRes] = await Promise.all([
    supabase
      .from('workout_plans')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('workout_logs')
      .select('*')
      .eq('user_id', userId)
      .order('workout_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(40),
  ]);

  if (planRes.error) throw planRes.error;
  if (logsRes.error) throw logsRes.error;

  const activeWorkoutPlan: WorkoutPlanRecord | null = planRes.data
    ? {
        id: planRes.data.id,
        name: planRes.data.name,
        programmeVersion: planRes.data.programme_version,
        scheduleData: planRes.data.schedule_data as WeeklyWorkoutPlan,
        userApprovedAt: planRes.data.user_approved_at,
      }
    : null;

  const workoutLogs: WorkoutLogEntry[] = (logsRes.data ?? []).map((row) => ({
    id: row.id,
    workoutDate: row.workout_date,
    sessionTitle: row.session_title,
    exercisesData: (row.exercises_data ?? []) as LoggedExerciseRecord[],
    durationMinutes: row.duration_minutes,
    effortRating: row.effort_rating,
    sorenessNotes: row.soreness_notes ?? '',
    notes: row.notes ?? '',
  }));

  return { activeWorkoutPlan, workoutLogs };
}

export async function saveWorkoutPlan(params: {
  userId: string;
  isDemo: boolean;
  scheduleData: WeeklyWorkoutPlan;
  approved?: boolean;
}) {
  const approvedAt = params.approved ? new Date().toISOString() : null;

  if (params.isDemo || !supabase) {
    const store = loadDemoWorkouts(params.userId);
    store.workoutPlan = {
      id: crypto.randomUUID(),
      name: params.scheduleData.splitName,
      programmeVersion: params.scheduleData.programmeVersion,
      scheduleData: params.scheduleData,
      userApprovedAt: approvedAt,
    };
    saveDemoWorkouts(params.userId, store);
    return store.workoutPlan;
  }

  const { data, error } = await supabase
    .from('workout_plans')
    .insert({
      user_id: params.userId,
      name: params.scheduleData.splitName,
      programme_version: params.scheduleData.programmeVersion,
      schedule_data: params.scheduleData,
      user_approved_at: approvedAt,
    })
    .select('*')
    .single();
  if (error) throw error;

  return {
    id: data.id,
    name: data.name,
    programmeVersion: data.programme_version,
    scheduleData: data.schedule_data as WeeklyWorkoutPlan,
    userApprovedAt: data.user_approved_at,
  };
}

export async function logWorkoutSession(params: {
  userId: string;
  isDemo: boolean;
  workoutDate: string;
  sessionTitle: string;
  exercisesData: LoggedExerciseRecord[];
  durationMinutes: number;
  effortRating: number | null;
  sorenessNotes?: string;
  notes?: string;
}) {
  if (params.isDemo || !supabase) {
    const store = loadDemoWorkouts(params.userId);
    store.workoutLogs.unshift({
      id: crypto.randomUUID(),
      workoutDate: params.workoutDate,
      sessionTitle: params.sessionTitle,
      exercisesData: params.exercisesData,
      durationMinutes: params.durationMinutes,
      effortRating: params.effortRating,
      sorenessNotes: params.sorenessNotes ?? '',
      notes: params.notes ?? '',
    });
    saveDemoWorkouts(params.userId, store);
    clearActiveWorkoutDraft(params.userId);
    return;
  }

  const { error } = await supabase.from('workout_logs').insert({
    user_id: params.userId,
    workout_date: params.workoutDate,
    session_title: params.sessionTitle,
    exercises_data: params.exercisesData,
    duration_minutes: params.durationMinutes,
    effort_rating: params.effortRating,
    soreness_notes: params.sorenessNotes || null,
    notes: params.notes || null,
  });
  if (error) throw error;
  clearActiveWorkoutDraft(params.userId);
}

export async function recordWorkoutRecommendationEvent(params: {
  userId: string;
  isDemo: boolean;
  recommendationDate: string;
  recommendationType: string;
  selectedExerciseIds: string[];
  ruleIds: string[];
  explanationSummary: string;
  userAction: 'pending' | 'accepted' | 'edited' | 'rejected';
}) {
  if (params.isDemo || !supabase) return;
  await supabase.from('workout_recommendations').insert({
    user_id: params.userId,
    recommendation_date: params.recommendationDate,
    programme_version: '1.0.0',
    recommendation_type: params.recommendationType,
    selected_exercise_ids: params.selectedExerciseIds,
    rule_ids: params.ruleIds,
    explanation_summary: params.explanationSummary,
    user_action: params.userAction,
  });
}
