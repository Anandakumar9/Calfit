import * as React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, Check, Dumbbell, HelpCircle, Play, RefreshCw, ShieldAlert } from 'lucide-react';
import { EXERCISE_CATALOG } from '../../data/exercises';
import { filterEligibleExercises } from '../../engine/exerciseEligibility';
import {
  generateWeeklyWorkoutPlan,
  getSwapCandidates,
  type WeeklyWorkoutPlan,
} from '../../engine/workoutPlanner';
import { recommendStartingWeights } from '../../engine/weightRecommender';
import { adaptTodayWorkout } from '../../engine/readiness';
import { buildExplanationPanel } from '../../engine/recommendationExplanation';
import { getLocalDateKey } from '../../engine/trackers';
import { useAuth } from '../../context/AuthContext';
import { fetchUserBundle } from '../../services/profileService';
import { fetchTrackerBundle } from '../../services/trackerService';
import {
  fetchWorkoutBundle,
  recordWorkoutRecommendationEvent,
  saveActiveWorkoutDraft,
  saveWorkoutPlan,
} from '../../services/workoutService';
import { ExerciseDemoButton } from './ExerciseMotionDemo';
import { Badge, Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { NativeDialog } from '../ui/Dialog';

export function WorkoutPlanPanel() {
  const { user, isDemo } = useAuth();
  const queryClient = useQueryClient();

  const [selectedDayIdx, setSelectedDayIdx] = React.useState(0);
  const [energyLevel, setEnergyLevel] = React.useState<'low' | 'moderate' | 'good'>('moderate');
  const [soreMuscles, setSoreMuscles] = React.useState<string[]>([]);
  const [sharpPain, setSharpPain] = React.useState(false);
  const [swapExerciseIdx, setSwapExerciseIdx] = React.useState<number | null>(null);
  const [showAllSwaps, setShowAllSwaps] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const { data: userBundle } = useQuery({
    queryKey: ['userBundle', user?.id, isDemo],
    queryFn: () => fetchUserBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const { data: trackers } = useQuery({
    queryKey: ['trackerBundle', user?.id, isDemo],
    queryFn: () => fetchTrackerBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const { data: workoutBundle, isLoading } = useQuery({
    queryKey: ['workoutBundle', user?.id, isDemo],
    queryFn: () => fetchWorkoutBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const profile = userBundle?.profile;
  const preferences = userBundle?.preferences;
  const todayKey = getLocalDateKey(new Date(), profile?.timezone);

  const eligibilityCtx = React.useMemo(
    () => ({
      equipment: preferences?.equipment ?? ['bodyweight'],
      movementLimitations: preferences?.movementLimitations ?? [],
      trainingExperience: profile?.trainingExperience ?? 'beginner',
      hasClinicianRestriction: Boolean(profile?.safetyFlags?.medicalRestriction),
      isMinor: (profile?.ageYears ?? 25) < 18,
      isPregnantOrBreastfeeding: Boolean(profile?.safetyFlags?.pregnantOrBreastfeeding),
    }),
    [profile, preferences]
  );

  const { eligible } = React.useMemo(
    () => filterEligibleExercises(eligibilityCtx),
    [eligibilityCtx]
  );

  const activePlan = workoutBundle?.activeWorkoutPlan?.scheduleData ?? null;
  const currentDay = activePlan?.days[selectedDayIdx] ?? null;

  // Determine sleep hours from latest logged sleep
  const latestSleepHours = trackers?.sleepLogs[0]
    ? Math.round((trackers.sleepLogs[0].durationMinutes / 60) * 10) / 10
    : null;

  // Yesterday's trained muscles
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday, profile?.timezone);
  const trainedYesterday = (workoutBundle?.workoutLogs ?? [])
    .filter((l) => l.workoutDate === yesterdayKey)
    .flatMap((l) => l.exercisesData.map((e) => e.exerciseId));

  const readinessRec = React.useMemo(() => {
    if (!currentDay) return null;
    return adaptTodayWorkout({
      plannedDay: currentDay,
      sleepHoursLastNight: latestSleepHours,
      energyLevel,
      soreMuscleGroups: soreMuscles,
      recentTrainedMusclesYesterday: trainedYesterday.length > 0 ? ['legs'] : [],
      sharpPainOrSymptoms: sharpPain,
      eligibleExerciseIds: eligible.map((e) => e.id),
    });
  }, [currentDay, latestSleepHours, energyLevel, soreMuscles, trainedYesterday.length, sharpPain, eligible]);

  const explanation = readinessRec ? buildExplanationPanel(readinessRec) : null;

  async function handleGeneratePlan(approved = false) {
    if (!user || !profile) return;
    setBusy(true);
    try {
      const scheduleData = generateWeeklyWorkoutPlan({
        ...eligibilityCtx,
        primaryGoal: profile.primaryGoal,
        trainingDaysPerWeek: profile.trainingDaysPerWeek,
        sessionDurationMinutes: profile.sessionDurationMinutes,
      });
      await saveWorkoutPlan({ userId: user.id, isDemo, scheduleData, approved });
      await queryClient.invalidateQueries({ queryKey: ['workoutBundle', user.id, isDemo] });
    } finally {
      setBusy(false);
    }
  }

  async function handleApprovePlan() {
    if (!user || !activePlan) return;
    setBusy(true);
    try {
      await saveWorkoutPlan({ userId: user.id, isDemo, scheduleData: activePlan, approved: true });
      await queryClient.invalidateQueries({ queryKey: ['workoutBundle', user.id, isDemo] });
    } finally {
      setBusy(false);
    }
  }

  async function handleSwapExercise(newExerciseId: string) {
    if (!user || !activePlan || swapExerciseIdx === null) return;
    const replacement = eligible.find((e) => e.id === newExerciseId);
    if (!replacement) return;

    const nextPlan: WeeklyWorkoutPlan = structuredClone(activePlan);
    const targetDay = nextPlan.days[selectedDayIdx];
    const oldDose = targetDay.exercises[swapExerciseIdx];
    targetDay.exercises[swapExerciseIdx] = {
      ...oldDose,
      exerciseId: replacement.id,
      name: replacement.name,
      muscleGroupCategory: replacement.muscleGroupCategory,
      pattern: replacement.pattern,
      instructions: replacement.instructions,
    };

    setSwapExerciseIdx(null);
    await saveWorkoutPlan({ userId: user.id, isDemo, scheduleData: nextPlan, approved: true });
    await queryClient.invalidateQueries({ queryKey: ['workoutBundle', user.id, isDemo] });
  }

  // Derive recent DB chest press benchmark from logged history or profile preference
  const dbBenchBenchmark = React.useMemo(() => {
    const chestLogs = (workoutBundle?.workoutLogs ?? [])
      .flatMap((l) => l.exercisesData)
      .filter((ex) => ex.exerciseId === 'ex_db_floor_press' || ex.exerciseName.toLowerCase().includes('dumbbell bench'))
      .flatMap((ex) => ex.sets.filter((s) => s.completed && s.weightKg > 0));
    if (chestLogs.length > 0) {
      const top = chestLogs.reduce((best, s) => (s.weightKg > best.weightKg ? s : best), chestLogs[0]);
      return { kg: top.weightKg, reps: top.reps };
    }
    const benchPref = preferences?.privacyPreferences?.db_bench_kg;
    const benchRepsPref = preferences?.privacyPreferences?.db_bench_reps;
    if (typeof benchPref === 'number' && benchPref > 0) {
      return { kg: benchPref, reps: typeof benchRepsPref === 'number' ? benchRepsPref : 12 };
    }
    return null;
  }, [workoutBundle?.workoutLogs, preferences?.privacyPreferences]);

  function getWeightRec(exerciseId: string) {
    const exItem = EXERCISE_CATALOG.find((e) => e.id === exerciseId);
    if (!exItem || !profile) return null;
    const pastSets = (workoutBundle?.workoutLogs ?? [])
      .flatMap((l) => l.exercisesData)
      .filter((e) => e.exerciseId === exerciseId)
      .map((e) => e.sets)[0];

    return recommendStartingWeights({
      exercise: exItem,
      trainingExperience: profile.trainingExperience,
      bodyWeightKg: profile.currentWeightKg,
      ageYears: profile.ageYears,
      dbBenchPerHandKg: dbBenchBenchmark?.kg ?? null,
      dbBenchReps: dbBenchBenchmark?.reps ?? null,
      lastLoggedSets: pastSets,
      isConservativeComfort: Boolean(profile.safetyFlags?.medicalRestriction || profile.safetyFlags?.healthConditionOrMedication),
    });
  }

  function prepareSessionAndStart() {
    if (!user || !readinessRec) return;
    saveActiveWorkoutDraft(user.id, {
      sessionTitle: readinessRec.adaptedDay.title,
      exercises: readinessRec.adaptedDay.exercises.map((ex) => {
        const wRec = getWeightRec(ex.exerciseId);
        return {
          exerciseId: ex.exerciseId,
          exerciseName: ex.name,
          repRange: ex.repRange,
          sets: wRec && wRec.suggestedSets.length > 0
            ? wRec.suggestedSets.map((s) => ({
                reps: s.reps,
                weightKg: s.weightKg,
                completed: false,
              }))
            : Array.from({ length: ex.sets }, () => ({
                reps: 10,
                weightKg: 0,
                completed: false,
              })),
        };
      }),
      startedAtMs: Date.now(),
    });
    void recordWorkoutRecommendationEvent({
      userId: user.id,
      isDemo,
      recommendationDate: todayKey,
      recommendationType: readinessRec.recommendationType,
      selectedExerciseIds: readinessRec.adaptedDay.exercises.map((e) => e.exerciseId),
      ruleIds: readinessRec.ruleIds,
      explanationSummary: readinessRec.whatChanged,
      userAction: 'accepted',
    });
  }

  if (isLoading) {
    return <div className="h-56 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />;
  }

  if (!activePlan) {
    return (
      <Card className="p-6 space-y-4">
        <Badge tone="primary">Deterministic Programme Engine</Badge>
        <h2 className="text-xl font-bold">Build your personalised weekly workout plan</h2>
        <p className="text-sm text-[var(--muted)] max-w-xl">
          Tailored to your <strong>{profile?.trainingExperience ?? 'beginner'}</strong> experience,{' '}
          <strong>{profile?.trainingDaysPerWeek ?? 3} days/week</strong> schedule,{' '}
          <strong>{profile?.sessionDurationMinutes ?? 45} min</strong> sessions, and available equipment (
          {(preferences?.equipment ?? ['bodyweight']).join(', ')}).
        </p>
        <Button loading={busy} onClick={() => handleGeneratePlan(false)}>
          <Dumbbell className="h-4 w-4" aria-hidden="true" />
          Generate weekly workout plan
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Badge tone={workoutBundle?.activeWorkoutPlan?.userApprovedAt ? 'primary' : 'amber'}>
              {workoutBundle?.activeWorkoutPlan?.userApprovedAt ? 'Approved programme' : 'Draft — review & approve'}
            </Badge>
            <span className="text-sm font-semibold">{activePlan.splitName}</span>
          </div>
          <p className="text-xs text-[var(--muted)] mt-1">{activePlan.safetyNotices[0]}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!workoutBundle?.activeWorkoutPlan?.userApprovedAt && (
            <Button size="sm" loading={busy} onClick={handleApprovePlan}>
              <Check className="h-4 w-4" aria-hidden="true" />
              Approve plan
            </Button>
          )}
          <Button size="sm" variant="ghost" loading={busy} onClick={() => handleGeneratePlan(false)}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Rebuild plan
          </Button>
        </div>
      </Card>

      {/* Day 1-7 Tabs */}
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
            {day.dayLabel} · {day.sessionType === 'rest' ? 'Rest' : day.sessionType === 'cardio_mobility' ? 'Mobility' : 'Train'}
          </button>
        ))}
      </div>

      {/* Today's Readiness Check-in for Selected Day */}
      {currentDay && readinessRec && explanation && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4.5 w-4.5 text-[var(--primary)]" aria-hidden="true" />
              <h3 className="font-semibold text-base">Readiness Check</h3>
            </div>
            <p className="text-xs text-[var(--muted)]">
              Adjust today's session safely based on how you feel—no pseudo-scientific scores.
            </p>

            <div className="space-y-2">
              <span className="text-xs font-medium block">Energy today</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['low', 'moderate', 'good'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setEnergyLevel(lvl)}
                    className={`min-h-[38px] rounded-lg border text-xs font-medium capitalize cursor-pointer ${
                      energyLevel === lvl
                        ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                        : 'border-[var(--border)] text-[var(--muted)]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium block">Sore muscle groups</span>
              <div className="flex flex-wrap gap-1.5">
                {(['legs', 'push', 'pull', 'core'] as const).map((grp) => {
                  const active = soreMuscles.includes(grp);
                  return (
                    <button
                      key={grp}
                      type="button"
                      onClick={() =>
                        setSoreMuscles((prev) =>
                          prev.includes(grp) ? prev.filter((x) => x !== grp) : [...prev, grp]
                        )
                      }
                      className={`min-h-[34px] rounded-full border px-3 text-xs capitalize cursor-pointer ${
                        active
                          ? 'border-[var(--amber)] bg-[var(--amber-soft)] text-[var(--amber)]'
                          : 'border-[var(--border)] text-[var(--muted)]'
                      }`}
                    >
                      {grp}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={sharpPain}
                onChange={(e) => setSharpPain(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded"
              />
              <span>I have sharp pain, dizziness, or concerning symptoms today</span>
            </label>
          </Card>

          {/* Adapted Session + Why This Workout Panel */}
          <Card className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Badge tone={readinessRec.recommendationType === 'stop_and_seek_care' ? 'danger' : 'primary'}>
                  {readinessRec.statusLabel}
                </Badge>
                <h3 className="text-lg font-bold mt-1.5">{readinessRec.adaptedDay.title}</h3>
              </div>

              {readinessRec.adaptedDay.exercises.length > 0 && (
                <Link to="/track?tab=workout" onClick={prepareSessionAndStart}>
                  <Button size="sm">
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Start & log workout
                  </Button>
                </Link>
              )}
            </div>

            {readinessRec.safetyNotes.length > 0 && (
              <div className="rounded-xl bg-[var(--danger-soft)] p-3.5 text-sm text-[var(--danger)] flex gap-2">
                <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{readinessRec.safetyNotes[0]}</span>
              </div>
            )}

            {/* Why this workout? */}
            <div className="rounded-xl bg-[var(--surface-subtle)] p-3.5 text-xs space-y-1">
              <div className="font-semibold text-[var(--text)] flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                <span>Why this workout?</span>
              </div>
              <p className="text-[var(--muted)]">{explanation.whyThisWorkout}</p>
              <p className="text-[var(--muted)]">
                <strong>What changed:</strong> {explanation.whatChanged}
              </p>
            </div>

            {readinessRec.adaptedDay.exercises.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">
                Enjoy your recovery day—light hydration, nourishment, and sleep support steady progress.
              </p>
            ) : (
              <ul className="space-y-3">
                {readinessRec.adaptedDay.exercises.map((ex, idx) => {
                  const exCatalog = EXERCISE_CATALOG.find((e) => e.id === ex.exerciseId);
                  const wRec = getWeightRec(ex.exerciseId);
                  return (
                    <li
                      key={`${ex.exerciseId}-${idx}`}
                      className="rounded-xl border border-[var(--border)] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-3">
                          {exCatalog && <ExerciseDemoButton exercise={exCatalog} />}
                          <div>
                            <div className="font-semibold text-sm">{ex.name}</div>
                            <div className="text-xs text-[var(--muted)] tabular-nums">
                              {ex.sets} sets × {ex.repRange} · {ex.targetEffort}
                              {ex.restSeconds > 0 ? ` · Rest ${ex.restSeconds}s` : ''}
                            </div>
                            {wRec && wRec.workingWeightKg > 0 && (
                              <div className="text-xs font-medium text-[var(--primary)] mt-1 tabular-nums">
                                Suggested loads ({wRec.unitNote}):{' '}
                                {wRec.suggestedSets
                                  .map((s) => `${s.kind === 'Warm-up' ? 'Warm-up ' : 'S' + s.setNumber + ': '}${s.weightKg}kg×${s.reps}`)
                                  .join(' · ')}
                              </div>
                            )}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setShowAllSwaps(false);
                            setSwapExerciseIdx(idx);
                          }}
                        >
                          Swap
                        </Button>
                      </div>
                      <p className="text-xs text-[var(--muted)]">{ex.instructions}</p>
                      {wRec && wRec.workingWeightKg > 0 && (
                        <p className="text-[11px] text-[var(--muted)]">{wRec.rationale}</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      )}

      {/* Swap Exercise Dialog (same body region / movement pattern first) */}
      <NativeDialog
        open={swapExerciseIdx !== null}
        onClose={() => setSwapExerciseIdx(null)}
        title="Choose an eligible alternative"
      >
        {(() => {
          const target =
            swapExerciseIdx !== null && currentDay
              ? currentDay.exercises[swapExerciseIdx]
              : null;
          const candidates = target ? getSwapCandidates(eligible, target, showAllSwaps) : [];
          return (
            <div className="space-y-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[var(--muted)]">
                  Matched to {target?.bodyRegion === 'upper' ? 'Upper Body' : target?.bodyRegion === 'lower' ? 'Lower Body' : 'same area'} & your equipment ({(preferences?.equipment ?? ['bodyweight']).join(', ')}).
                </p>
                <label className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showAllSwaps}
                    onChange={(e) => setShowAllSwaps(e.target.checked)}
                    className="h-3.5 w-3.5 rounded"
                  />
                  <span>Show all body areas</span>
                </label>
              </div>
              <ul className="divide-y divide-[var(--border)] max-h-80 overflow-y-auto pr-1">
                {candidates.map((ex) => (
                  <li key={ex.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <ExerciseDemoButton exercise={ex} />
                      <div>
                        <div className="font-medium">{ex.name}</div>
                        <div className="text-xs text-[var(--muted)]">
                          {ex.primaryMuscles.join(', ')} · {ex.difficulty}
                        </div>
                      </div>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => handleSwapExercise(ex.id)}>
                      Select
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })()}
      </NativeDialog>
    </div>
  );
}
