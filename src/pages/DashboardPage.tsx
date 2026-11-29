import * as React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  CheckSquare,
  Droplets,
  Dumbbell,
  Flame,
  HeartPulse,
  Info,
  Leaf,
  Moon,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchUserBundle } from '../services/profileService';
import {
  addWaterLog,
  fetchTrackerBundle,
  upsertDailyActivity,
} from '../services/trackerService';
import { fetchFoodBundle } from '../services/foodService';
import { fetchWorkoutBundle } from '../services/workoutService';
import { formatMinutesAsHoursMinutes, getLocalDateKey } from '../engine/trackers';
import { kgToLb } from '../engine/calculations';
import { Badge, Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { NativeDialog } from '../components/ui/Dialog';

const GOAL_LABELS: Record<string, string> = {
  lose_fat: 'Gradual fat loss',
  build_muscle: 'Muscle growth',
  recomposition: 'Body recomposition',
  general_fitness: 'General fitness',
  maintain: 'Maintain weight',
  strength_endurance: 'Strength & endurance',
};

export function DashboardPage() {
  const { user, isDemo } = useAuth();
  const queryClient = useQueryClient();
  const [explainOpen, setExplainOpen] = React.useState(false);
  const [waterBusy, setWaterBusy] = React.useState(false);
  const [fiberBusy, setFiberBusy] = React.useState(false);

  const { data: bundle, isLoading, error, refetch } = useQuery({
    queryKey: ['userBundle', user?.id, isDemo],
    queryFn: () => fetchUserBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const { data: trackers } = useQuery({
    queryKey: ['trackerBundle', user?.id, isDemo],
    queryFn: () => fetchTrackerBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const { data: foodBundle } = useQuery({
    queryKey: ['foodBundle', user?.id, isDemo],
    queryFn: () => fetchFoodBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const { data: workoutBundle } = useQuery({
    queryKey: ['workoutBundle', user?.id, isDemo],
    queryFn: () => fetchWorkoutBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-8 w-56 rounded-lg bg-[var(--surface-subtle)] animate-pulse" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-36 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
          <div className="h-36 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="space-y-3">
        <h1 className="text-lg font-semibold">Unable to load your dashboard</h1>
        <p className="text-sm text-[var(--muted)]">
          {error instanceof Error ? error.message : 'Please try refreshing.'}
        </p>
        <Button onClick={() => refetch()}>Try again</Button>
      </Card>
    );
  }

  if (!bundle?.profile?.onboardingCompleted || !bundle.activeTarget) {
    return <Navigate to="/onboarding" replace />;
  }

  const { profile, preferences, activeTarget } = bundle;
  const tz = profile.timezone;
  const todayKey = getLocalDateKey(new Date(), tz);

  const showCalories = preferences?.privacyPreferences?.calorie_tracking_enabled !== false;
  const showWeight = preferences?.privacyPreferences?.weight_tracking_enabled !== false;
  const todayFormatted = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date());

  // Live aggregated metrics for today's local date
  const todayWaterMl = (trackers?.waterLogs ?? [])
    .filter((w) => getLocalDateKey(new Date(w.loggedAt), tz) === todayKey)
    .reduce((sum, w) => sum + w.amountMl, 0);

  const latestSleep = (trackers?.sleepLogs ?? []).find(
    (s) => getLocalDateKey(new Date(s.wakeTime), tz) === todayKey
  ) ?? trackers?.sleepLogs[0];

  const todayActivity = trackers?.dailyActivities.find((a) => a.logDate === todayKey);
  const todayQuickFiberG = todayActivity?.fiberG ?? 0;
  const todaySteps = todayActivity?.steps ?? 0;

  const todayMeals = (foodBundle?.mealLogs ?? []).filter(
    (m) => getLocalDateKey(new Date(m.loggedAt), tz) === todayKey
  );
  const todayCalories = todayMeals.reduce((s, m) => s + m.nutritionSnapshot.caloriesKcal, 0);
  const todayProteinG = Math.round(todayMeals.reduce((s, m) => s + m.nutritionSnapshot.proteinG, 0) * 10) / 10;
  const todayCarbsG = Math.round(todayMeals.reduce((s, m) => s + m.nutritionSnapshot.carbsG, 0) * 10) / 10;
  const todayFatG = Math.round(todayMeals.reduce((s, m) => s + m.nutritionSnapshot.fatG, 0) * 10) / 10;
  const todayMealFiberG = todayMeals.reduce((s, m) => s + m.nutritionSnapshot.fibreG, 0);
  const todayFiberG = Math.round((todayQuickFiberG + todayMealFiberG) * 10) / 10;

  const totalHabits = trackers?.habits.length ?? 0;
  const completedHabits = (trackers?.habitLogs ?? []).filter(
    (hl) => hl.logDate === todayKey && hl.status === 'completed'
  ).length;

  const latestCheckin = (trackers?.checkins ?? []).find(
    (c) => getLocalDateKey(new Date(c.recordedAt), tz) === todayKey
  );

  const latestMetricWeight = trackers?.bodyMetrics[0]?.weightKg ?? profile.currentWeightKg;
  const displayWeight =
    profile.preferredUnits === 'imperial'
      ? `${kgToLb(latestMetricWeight)} lb`
      : `${latestMetricWeight} kg`;

  const sleepGoalHours = Math.floor(activeTarget.sleepMinutes / 60);
  const sleepGoalMins = activeTarget.sleepMinutes % 60;

  async function handleQuickWater250() {
    if (!user || waterBusy) return;
    setWaterBusy(true);
    try {
      await addWaterLog({ userId: user.id, isDemo, amountMl: 250, beverageType: 'water' });
      await queryClient.invalidateQueries({ queryKey: ['trackerBundle', user.id, isDemo] });
    } finally {
      setWaterBusy(false);
    }
  }

  async function handleQuickFiber5() {
    if (!user || fiberBusy) return;
    setFiberBusy(true);
    try {
      await upsertDailyActivity({
        userId: user.id,
        isDemo,
        logDate: todayKey,
        steps: todaySteps,
        fiberG: todayQuickFiberG + 5,
      });
      await queryClient.invalidateQueries({ queryKey: ['trackerBundle', user.id, isDemo] });
    } finally {
      setFiberBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Greeting & Date Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
            {todayFormatted}
          </p>
          <h1 className="text-2xl font-bold sm:text-3xl mt-0.5">
            Hello, {profile.displayName || 'Friend'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setExplainOpen(true)}>
            <Info className="h-4 w-4" aria-hidden="true" />
            How targets were calculated
          </Button>
          <Link to="/onboarding">
            <Button variant="ghost" size="sm">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Adjust setup
            </Button>
          </Link>
        </div>
      </div>

      {/* Quick Actions Strip */}
      <Card className="bg-[var(--primary-soft)] border-transparent p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge tone="primary">Today's Goal Summary</Badge>
              <span className="text-xs text-[var(--muted)]">
                {GOAL_LABELS[profile.primaryGoal] ?? profile.primaryGoal}
              </span>
            </div>
            <h2 className="text-lg font-bold text-[var(--text)]">
              Quick daily actions
            </h2>
            <p className="text-xs text-[var(--muted)]">
              {preferences && preferences.allergens.length > 0
                ? `Hard allergen exclusions active: ${preferences.allergens.join(', ')}.`
                : 'Log hydration, sleep, fiber, or a calm check-in in one tap.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/track?tab=food">
              <Button size="sm">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Log meal
              </Button>
            </Link>
            <Button size="sm" variant="secondary" disabled={waterBusy} onClick={handleQuickWater250}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              250 ml water
            </Button>
            <Button size="sm" variant="secondary" disabled={fiberBusy} onClick={handleQuickFiber5}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              5 g fiber
            </Button>
            <Link to="/track?tab=sleep">
              <Button size="sm" variant="secondary">Log sleep</Button>
            </Link>
            <Link to="/coach">
              <Button size="sm" variant="ghost">Guidance & education</Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Core Daily Modules (Derived 100% from Saved Entries & Targets) */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplets className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
              <h2 className="font-semibold text-base">Hydration & Sleep</h2>
            </div>
            <Link to="/track?tab=water" className="text-xs font-medium text-[var(--primary)] hover:underline">
              Open logger
            </Link>
          </div>

          <ProgressBar label="Water" value={todayWaterMl} max={activeTarget.waterMl} unit="ml" />

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-xl bg-[var(--surface-subtle)] p-3 flex items-center gap-2.5">
              <Moon className="h-4.5 w-4.5 text-[var(--primary)] shrink-0" aria-hidden="true" />
              <div>
                <div className="text-[11px] text-[var(--muted)]">Latest sleep</div>
                <div className="text-sm font-bold tabular-nums">
                  {latestSleep
                    ? formatMinutesAsHoursMinutes(latestSleep.durationMinutes)
                    : `Goal ${sleepGoalHours}h${sleepGoalMins ? ` ${sleepGoalMins}m` : ''}`}
                </div>
              </div>
            </div>
            <div className="rounded-xl bg-[var(--surface-subtle)] p-3 flex items-center gap-2.5">
              <HeartPulse className="h-4.5 w-4.5 text-[var(--primary)] shrink-0" aria-hidden="true" />
              <div>
                <div className="text-[11px] text-[var(--muted)]">Check-in</div>
                <div className="text-sm font-bold capitalize">
                  {latestCheckin?.recoveryRating ?? 'Not logged'}
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Leaf className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
              <h2 className="font-semibold text-base">Fiber, Movement & Habits</h2>
            </div>
            <Link to="/track?tab=fiber" className="text-xs font-medium text-[var(--primary)] hover:underline">
              Update
            </Link>
          </div>

          <ProgressBar label="Fiber" value={todayFiberG} max={activeTarget.fibreG} unit="g" />

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-xl bg-[var(--surface-subtle)] p-3 flex items-center gap-2.5">
              <Activity className="h-4.5 w-4.5 text-[var(--primary)] shrink-0" aria-hidden="true" />
              <div>
                <div className="text-[11px] text-[var(--muted)]">Movement</div>
                <div className="text-sm font-bold tabular-nums">
                  {todaySteps.toLocaleString()} steps
                </div>
              </div>
            </div>
            <div className="rounded-xl bg-[var(--surface-subtle)] p-3 flex items-center gap-2.5">
              <CheckSquare className="h-4.5 w-4.5 text-[var(--primary)] shrink-0" aria-hidden="true" />
              <div>
                <div className="text-[11px] text-[var(--muted)]">Habits</div>
                <div className="text-sm font-bold tabular-nums">
                  {completedHabits} of {totalHabits}
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Energy & Macros + Training/Weight Row */}
      <div className="grid gap-4 sm:grid-cols-2">
        {showCalories && (
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
                <h2 className="font-semibold text-base">Energy & Macros</h2>
              </div>
              <Badge>Estimate</Badge>
            </div>
            <ProgressBar label="Calories" value={todayCalories} max={activeTarget.calorieTarget} unit="kcal" />
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[var(--surface-subtle)] p-2">
                <div className="text-[11px] text-[var(--muted)]">Protein</div>
                <div className="text-sm font-bold tabular-nums">
                  {todayProteinG} / {activeTarget.proteinG} g
                </div>
              </div>
              <div className="rounded-xl bg-[var(--surface-subtle)] p-2">
                <div className="text-[11px] text-[var(--muted)]">Carbs</div>
                <div className="text-sm font-bold tabular-nums">
                  {todayCarbsG} / {activeTarget.carbsG} g
                </div>
              </div>
              <div className="rounded-xl bg-[var(--surface-subtle)] p-2">
                <div className="text-[11px] text-[var(--muted)]">Fat</div>
                <div className="text-sm font-bold tabular-nums">
                  {todayFatG} / {activeTarget.fatG} g
                </div>
              </div>
            </div>
            <Link to="/track?tab=food" className="text-xs font-medium text-[var(--primary)] hover:underline inline-block">
              Open food logger ({todayMeals.length} logged today)
            </Link>
          </Card>
        )}

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Dumbbell className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
              <h2 className="font-semibold text-base">Training & Baseline</h2>
            </div>
            <Link to="/track?tab=workout" className="text-xs font-medium text-[var(--primary)] hover:underline">
              Log workout
            </Link>
          </div>
          <p className="text-sm text-[var(--muted)]">
            Schedule: <strong className="text-[var(--text)]">{profile.trainingDaysPerWeek} days/week</strong> ·{' '}
            {profile.sessionDurationMinutes} min · {profile.trainingExperience}
          </p>
          {showWeight && (
            <p className="text-sm text-[var(--muted)] tabular-nums">
              Latest recorded weight: <strong className="text-[var(--text)]">{displayWeight}</strong>
              {activeTarget.bmi ? ` · BMI screening ${activeTarget.bmi}` : ''}
            </p>
          )}
          <p className="text-xs text-[var(--muted)]">
            {(workoutBundle?.workoutLogs ?? []).filter((w) => w.workoutDate === todayKey).length > 0
              ? `Completed ${(workoutBundle?.workoutLogs ?? []).filter((w) => w.workoutDate === todayKey).length} workout session(s) today.`
              : `Total sessions logged: ${workoutBundle?.workoutLogs.length ?? 0}. View your day-wise schedule in Plan.`}
          </p>
        </Card>
      </div>

      {/* Transparency Dialog */}
      <NativeDialog
        open={explainOpen}
        onClose={() => setExplainOpen(false)}
        title="How your targets were calculated"
      >
        <div className="space-y-4 text-sm">
          <div className="rounded-xl bg-[var(--surface-subtle)] p-3.5 space-y-1">
            <div className="text-xs text-[var(--muted)]">Method & version</div>
            <div className="font-medium">
              {activeTarget.calculationMethod} (v{activeTarget.calculationVersion})
            </div>
            <div className="text-xs text-[var(--muted)] tabular-nums">
              Confirmed: {activeTarget.userConfirmedAt ? new Date(activeTarget.userConfirmedAt).toLocaleString() : 'Active'}
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-semibold">Assumptions</h3>
            <ul className="list-disc pl-5 space-y-1 text-[var(--muted)]">
              {activeTarget.assumptions.map((a, idx) => (
                <li key={idx}>{a}</li>
              ))}
            </ul>
          </div>

          {activeTarget.safetyNotices.length > 0 && (
            <div className="rounded-xl bg-[var(--amber-soft)] p-3.5 space-y-1 text-[var(--amber)]">
              <h3 className="font-semibold">Safety notices applied</h3>
              <ul className="list-disc pl-5 space-y-1">
                {activeTarget.safetyNotices.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button onClick={() => setExplainOpen(false)}>Close</Button>
          </div>
        </div>
      </NativeDialog>
    </div>
  );
}
