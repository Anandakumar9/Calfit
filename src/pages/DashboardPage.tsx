import * as React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Info, Plus, SlidersHorizontal } from 'lucide-react';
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
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { RadialRing } from '../components/ui/RadialRing';
import { NativeDialog } from '../components/ui/Dialog';
import { CalisthenicsStarterSection } from '../components/dashboard/CalisthenicsStarterSection';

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
        <div className="h-44 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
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
      {/* Editorial Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[var(--muted)]">
            {todayFormatted} · {GOAL_LABELS[profile.primaryGoal] ?? profile.primaryGoal}
          </p>
          <h1 className="text-2xl font-bold sm:text-3xl mt-1">
            Hello, {profile.displayName || 'Friend'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setExplainOpen(true)}>
            <Info className="h-4 w-4" aria-hidden="true" />
            Target assumptions
          </Button>
          <Link to="/onboarding">
            <Button variant="secondary" size="sm">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Edit profile
            </Button>
          </Link>
        </div>
      </div>

      {/* Focal Daily Rhythm + Radial Rings */}
      <Card className="p-6">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold">Today’s Rhythm</h2>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                {preferences && preferences.allergens.length > 0
                  ? `Allergens strictly excluded: ${preferences.allergens.join(', ')}.`
                  : 'Steady nourishment, hydration, and movement—no rigid streaks.'}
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
                <Button size="sm" variant="ghost">Log sleep</Button>
              </Link>
              <Link to="/coach">
                <Button size="sm" variant="ghost">Guidance & education</Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-wrap items-center justify-around gap-4 border-t border-[var(--border)] pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            {showCalories ? (
              <RadialRing label="Calories" value={todayCalories} max={activeTarget.calorieTarget} unit="kcal" />
            ) : (
              <RadialRing label="Protein" value={todayProteinG} max={activeTarget.proteinG} unit="g" />
            )}
            <RadialRing label="Water" value={todayWaterMl} max={activeTarget.waterMl} unit="ml" />
            <RadialRing label="Fiber" value={todayFiberG} max={activeTarget.fibreG} unit="g" />
          </div>
        </div>
      </Card>

      {/* Editorial Asymmetric Detail Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-base">
                {showCalories ? 'Nourishment & Macros' : 'Protein & Fiber Balance'}
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                {todayMeals.length} meal entry(s) recorded today · estimates only
              </p>
            </div>
            <Link to="/track?tab=food" className="text-xs font-semibold text-[var(--primary)] hover:underline">
              Open logger
            </Link>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[var(--border)] border-y border-[var(--border)] py-4">
            <div className="pr-3">
              <div className="text-xs text-[var(--muted)]">Protein</div>
              <div className="text-lg font-bold tabular-nums mt-0.5">{todayProteinG} g</div>
              <div className="text-[11px] text-[var(--muted)] tabular-nums">Target {activeTarget.proteinG} g</div>
            </div>
            <div className="px-3">
              <div className="text-xs text-[var(--muted)]">Carbs</div>
              <div className="text-lg font-bold tabular-nums mt-0.5">{todayCarbsG} g</div>
              <div className="text-[11px] text-[var(--muted)] tabular-nums">Target {activeTarget.carbsG} g</div>
            </div>
            <div className="pl-3">
              <div className="text-xs text-[var(--muted)]">Fat</div>
              <div className="text-lg font-bold tabular-nums mt-0.5">{todayFatG} g</div>
              <div className="text-[11px] text-[var(--muted)] tabular-nums">Target {activeTarget.fatG} g</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
            <span>
              Schedule: <strong className="text-[var(--text)]">{profile.trainingDaysPerWeek} days/wk</strong> ·{' '}
              {profile.sessionDurationMinutes} min · {profile.trainingExperience} ·{' '}
              {(workoutBundle?.workoutLogs ?? []).filter((w) => w.workoutDate === todayKey).length > 0
                ? `${(workoutBundle?.workoutLogs ?? []).filter((w) => w.workoutDate === todayKey).length} workout logged today`
                : `${workoutBundle?.workoutLogs.length ?? 0} total sessions`}
            </span>
            <Link to="/plan" className="font-semibold text-[var(--primary)] hover:underline">
              View weekly plan →
            </Link>
          </div>
        </Card>

        <Card className="lg:col-span-5 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base">Recovery & Habits</h2>
            <Link to="/track?tab=water" className="text-xs font-semibold text-[var(--primary)] hover:underline">
              Update logs
            </Link>
          </div>

          <dl className="divide-y divide-[var(--border)] text-sm">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[var(--muted)]">Sleep</dt>
              <dd className="font-semibold tabular-nums">
                {latestSleep
                  ? formatMinutesAsHoursMinutes(latestSleep.durationMinutes)
                  : `Goal ${sleepGoalHours}h${sleepGoalMins ? ` ${sleepGoalMins}m` : ''}`}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[var(--muted)]">Readiness</dt>
              <dd className="font-semibold capitalize">{latestCheckin?.recoveryRating ?? 'Not logged'}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[var(--muted)]">Movement</dt>
              <dd className="font-semibold tabular-nums">{todaySteps.toLocaleString()} steps</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[var(--muted)]">Daily habits</dt>
              <dd className="font-semibold tabular-nums">
                {completedHabits} of {totalHabits}
              </dd>
            </div>
            {showWeight && (
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[var(--muted)]">Body weight</dt>
                <dd className="font-semibold tabular-nums">
                  {displayWeight}
                  {activeTarget.bmi ? ` · BMI ${activeTarget.bmi}` : ''}
                </dd>
              </div>
            )}
          </dl>
        </Card>
      </div>

      {/* Beginner Calisthenics Starter Roadmap */}
      <CalisthenicsStarterSection />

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
