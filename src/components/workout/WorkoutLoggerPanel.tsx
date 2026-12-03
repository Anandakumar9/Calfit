import * as React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Dumbbell, Plus, Timer, Trash2, TrendingUp } from 'lucide-react';
import { EXERCISE_CATALOG } from '../../data/exercises';
import { filterEligibleExercises } from '../../engine/exerciseEligibility';
import { evaluateDoubleProgression } from '../../engine/progression';
import { recommendStartingWeights } from '../../engine/weightRecommender';
import { getLocalDateKey } from '../../engine/trackers';
import { kgToLb, lbToKg } from '../../engine/calculations';
import { useAuth } from '../../context/AuthContext';
import { fetchUserBundle } from '../../services/profileService';
import {
  clearActiveWorkoutDraft,
  fetchWorkoutBundle,
  loadActiveWorkoutDraft,
  logWorkoutSession,
  saveActiveWorkoutDraft,
  type LoggedExerciseRecord,
} from '../../services/workoutService';
import { ExerciseDemoButton } from './ExerciseMotionDemo';
import { Badge, Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Field, inputBaseClass } from '../ui/Field';

export function WorkoutLoggerPanel() {
  const { user, isDemo } = useAuth();
  const queryClient = useQueryClient();

  const { data: userBundle } = useQuery({
    queryKey: ['userBundle', user?.id, isDemo],
    queryFn: () => fetchUserBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const { data: workoutBundle, isLoading } = useQuery({
    queryKey: ['workoutBundle', user?.id, isDemo],
    queryFn: () => fetchWorkoutBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const isImperial = userBundle?.profile?.preferredUnits === 'imperial';
  const weightUnitLabel = isImperial ? 'lb' : 'kg';
  const todayKey = getLocalDateKey(new Date(), userBundle?.profile?.timezone);

  const [sessionTitle, setSessionTitle] = React.useState('Strength Session');
  const [exercises, setExercises] = React.useState<LoggedExerciseRecord[]>([]);
  const [startedAtMs, setStartedAtMs] = React.useState<number>(() => Date.now());
  const [effortRating, setEffortRating] = React.useState(7);
  const [notes, setNotes] = React.useState('');
  const [addExerciseId, setAddExerciseId] = React.useState('');

  // Built-in rest timer (seconds)
  const [restRemaining, setRestRemaining] = React.useState(0);
  const [busy, setBusy] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const eligibleExercises = React.useMemo(() => {
    const p = userBundle?.profile;
    const pr = userBundle?.preferences;
    return filterEligibleExercises({
      equipment: pr?.equipment ?? ['bodyweight'],
      movementLimitations: pr?.movementLimitations ?? [],
      trainingExperience: p?.trainingExperience ?? 'beginner',
      hasClinicianRestriction: Boolean(p?.safetyFlags?.medicalRestriction),
      isMinor: (p?.ageYears ?? 25) < 18,
      isPregnantOrBreastfeeding: Boolean(p?.safetyFlags?.pregnantOrBreastfeeding),
    }).eligible;
  }, [userBundle]);

  // Restore persisted active session or load today's planned workout
  React.useEffect(() => {
    if (!user) return;
    const draft = loadActiveWorkoutDraft(user.id);
    if (draft && draft.exercises.length > 0) {
      setSessionTitle(draft.sessionTitle);
      setExercises(draft.exercises);
      setStartedAtMs(draft.startedAtMs);
      return;
    }

    const plan = workoutBundle?.activeWorkoutPlan?.scheduleData;
    const p = userBundle?.profile;
    if (plan) {
      const firstTrainingDay =
        plan.days.find((d) => d.sessionType === 'resistance') ?? plan.days[0];
      if (firstTrainingDay && firstTrainingDay.exercises.length > 0) {
        setSessionTitle(firstTrainingDay.title);
        setExercises(
          firstTrainingDay.exercises.map((ex) => {
            const catItem = EXERCISE_CATALOG.find((c) => c.id === ex.exerciseId);
            const benchKg = userBundle?.preferences?.privacyPreferences?.db_bench_kg;
            const benchReps = userBundle?.preferences?.privacyPreferences?.db_bench_reps;
            const rec =
              catItem && p
                ? recommendStartingWeights({
                    exercise: catItem,
                    trainingExperience: p.trainingExperience,
                    bodyWeightKg: p.currentWeightKg,
                    ageYears: p.ageYears,
                    dbBenchPerHandKg: typeof benchKg === 'number' ? benchKg : null,
                    dbBenchReps: typeof benchReps === 'number' ? benchReps : null,
                  })
                : null;
            return {
              exerciseId: ex.exerciseId,
              exerciseName: ex.name,
              repRange: ex.repRange,
              sets:
                rec && rec.suggestedSets.length > 0
                  ? rec.suggestedSets.map((s) => ({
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
          })
        );
      }
    }
  }, [user, workoutBundle?.activeWorkoutPlan, userBundle]);

  // Persist active workout draft on changes (survives refresh/backgrounding)
  React.useEffect(() => {
    if (!user || exercises.length === 0) return;
    saveActiveWorkoutDraft(user.id, { sessionTitle, exercises, startedAtMs });
  }, [user, sessionTitle, exercises, startedAtMs]);

  // Rest countdown ticker
  React.useEffect(() => {
    if (restRemaining <= 0) return;
    const id = setInterval(() => {
      setRestRemaining((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [restRemaining]);

  function updateSet(exIdx: number, setIdx: number, patch: Partial<{ reps: number; weightKg: number; completed: boolean }>) {
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const nextSets = ex.sets.map((s, j) => (j === setIdx ? { ...s, ...patch } : s));
        return { ...ex, sets: nextSets };
      })
    );
    if (patch.completed === true) {
      setRestRemaining(75);
    }
  }

  function addSet(exIdx: number) {
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1] ?? { reps: 10, weightKg: 0, completed: false };
        return { ...ex, sets: [...ex.sets, { ...last, completed: false }] };
      })
    );
  }

  function addExerciseToSession(exerciseId: string) {
    const found = EXERCISE_CATALOG.find((e) => e.id === exerciseId);
    if (!found) return;
    const p = userBundle?.profile;
    const benchKg = userBundle?.preferences?.privacyPreferences?.db_bench_kg;
    const benchReps = userBundle?.preferences?.privacyPreferences?.db_bench_reps;
    const rec = p
      ? recommendStartingWeights({
          exercise: found,
          trainingExperience: p.trainingExperience,
          bodyWeightKg: p.currentWeightKg,
          ageYears: p.ageYears,
          dbBenchPerHandKg: typeof benchKg === 'number' ? benchKg : null,
          dbBenchReps: typeof benchReps === 'number' ? benchReps : null,
        })
      : null;

    setExercises((prev) => [
      ...prev,
      {
        exerciseId: found.id,
        exerciseName: found.name,
        repRange: '8–12',
        sets:
          rec && rec.suggestedSets.length > 0
            ? rec.suggestedSets.map((s) => ({
                reps: s.reps,
                weightKg: s.weightKg,
                completed: false,
              }))
            : [
                { reps: 10, weightKg: 0, completed: false },
                { reps: 10, weightKg: 0, completed: false },
              ],
      },
    ]);
    setAddExerciseId('');
  }

  async function handleFinishWorkout(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (exercises.length === 0) {
      setErrorMsg('Add at least one exercise before saving.');
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    const durationMinutes = Math.max(5, Math.min(240, Math.round((Date.now() - startedAtMs) / 60_000) || 30));

    try {
      await logWorkoutSession({
        userId: user.id,
        isDemo,
        workoutDate: todayKey,
        sessionTitle,
        exercisesData: exercises,
        durationMinutes,
        effortRating,
        notes,
      });
      await queryClient.invalidateQueries({ queryKey: ['workoutBundle', user.id, isDemo] });
      setStatusMsg(`Saved "${sessionTitle}" to your training history.`);
      setNotes('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save workout.');
    } finally {
      setBusy(false);
    }
  }

  // Personal records across history
  const personalRecords = React.useMemo(() => {
    const prs = new Map<string, { name: string; maxWeightKg: number }>();
    for (const log of workoutBundle?.workoutLogs ?? []) {
      for (const ex of log.exercisesData) {
        for (const s of ex.sets) {
          if (!s.completed) continue;
          const prev = prs.get(ex.exerciseId);
          if (!prev || s.weightKg > prev.maxWeightKg) {
            prs.set(ex.exerciseId, { name: ex.exerciseName, maxWeightKg: s.weightKg });
          }
        }
      }
    }
    return Array.from(prs.values()).filter((p) => p.maxWeightKg > 0);
  }, [workoutBundle?.workoutLogs]);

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

      {/* Rest Timer Bar (arm's length readable) */}
      <Card className="flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-subtle)] border-transparent">
        <div className="flex items-center gap-2.5">
          <Timer className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
          <div>
            <div className="text-xs text-[var(--muted)]">Rest timer</div>
            <div className="text-lg font-bold tabular-nums">
              {restRemaining > 0 ? `${restRemaining} s remaining` : 'Ready for next set'}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {[60, 90].map((sec) => (
            <Button key={sec} size="sm" variant="secondary" onClick={() => setRestRemaining(sec)}>
              {sec}s
            </Button>
          ))}
          {restRemaining > 0 && (
            <Button size="sm" variant="ghost" onClick={() => setRestRemaining(0)}>
              Skip
            </Button>
          )}
        </div>
      </Card>

      {/* Active Session Form */}
      <form onSubmit={handleFinishWorkout} className="space-y-4">
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex-1 min-w-[200px]">
              <Field id="session-title" label="Session name">
                <input
                  id="session-title"
                  type="text"
                  value={sessionTitle}
                  onChange={(e) => setSessionTitle(e.target.value)}
                  className={inputBaseClass}
                />
              </Field>
            </div>
            <Link to="/plan" className="text-xs font-medium text-[var(--primary)] hover:underline self-end pb-3">
              View weekly schedule
            </Link>
          </div>

          {exercises.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              Pick an exercise below or generate your weekly plan in Plan → Workouts first.
            </p>
          ) : (
            <div className="space-y-4">
              {exercises.map((ex, exIdx) => {
                // Double progression check against logged history for this exercise
                const historyForEx = (workoutBundle?.workoutLogs ?? [])
                  .map((l) => l.exercisesData.find((d) => d.exerciseId === ex.exerciseId)?.sets)
                  .filter((s): s is NonNullable<typeof s> => Boolean(s));
                const progression = evaluateDoubleProgression({
                  exerciseId: ex.exerciseId,
                  repRange: ex.repRange,
                  recentSessionsSets: historyForEx,
                });

                return (
                  <div
                    key={`${ex.exerciseId}-${exIdx}`}
                    className="rounded-2xl border border-[var(--border)] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3">
                        {(() => {
                          const cat = EXERCISE_CATALOG.find((c) => c.id === ex.exerciseId);
                          return cat ? <ExerciseDemoButton exercise={cat} /> : null;
                        })()}
                        <div>
                          <h3 className="font-semibold text-base">{ex.exerciseName}</h3>
                          <p className="text-xs text-[var(--muted)]">Target range: {ex.repRange} reps</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${ex.exerciseName}`}
                        onClick={() => setExercises((prev) => prev.filter((_, idx) => idx !== exIdx))}
                        className="p-2 text-[var(--muted)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    {historyForEx.length > 0 && (
                      <div className="rounded-xl bg-[var(--primary-soft)] px-3 py-2 text-xs text-[var(--primary)] flex items-start gap-2">
                        <TrendingUp className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="flex-1">
                          <span>{progression.message}</span>
                          {progression.action === 'suggest_load_increase' &&
                            progression.suggestedNextWeightKg !== null && (
                              <button
                                type="button"
                                onClick={() => {
                                  const nextW = progression.suggestedNextWeightKg!;
                                  setExercises((prev) =>
                                    prev.map((item, idx) =>
                                      idx === exIdx
                                        ? {
                                            ...item,
                                            sets: item.sets.map((s) => ({ ...s, weightKg: nextW })),
                                          }
                                        : item
                                    )
                                  );
                                }}
                                className="ml-2 underline font-semibold cursor-pointer"
                              >
                                Apply {progression.suggestedNextWeightKg} kg
                              </button>
                            )}
                        </div>
                      </div>
                    )}

                    {/* Large arm's-length set rows */}
                    <div className="space-y-2">
                      <div className="grid grid-cols-[44px_1fr_1fr_52px] gap-2 text-[11px] font-medium text-[var(--muted)] px-1">
                        <span>Set</span>
                        <span>Weight ({weightUnitLabel})</span>
                        <span>Reps</span>
                        <span className="text-center">Done</span>
                      </div>

                      {ex.sets.map((set, setIdx) => {
                        const displayWeight = isImperial ? kgToLb(set.weightKg) : set.weightKg;
                        return (
                          <div
                            key={setIdx}
                            className={`grid grid-cols-[44px_1fr_1fr_52px] gap-2 items-center rounded-xl p-1.5 ${
                              set.completed ? 'bg-[var(--primary-soft)]' : 'bg-[var(--surface-subtle)]'
                            }`}
                          >
                            <span className="text-center font-semibold text-sm tabular-nums">
                              {setIdx + 1}
                            </span>
                            <input
                              type="number"
                              min={0}
                              step="0.5"
                              aria-label={`${ex.exerciseName} set ${setIdx + 1} weight`}
                              value={displayWeight}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                updateSet(exIdx, setIdx, {
                                  weightKg: isImperial ? lbToKg(val) : val,
                                });
                              }}
                              className="min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm tabular-nums"
                            />
                            <input
                              type="number"
                              min={0}
                              max={200}
                              aria-label={`${ex.exerciseName} set ${setIdx + 1} reps`}
                              value={set.reps}
                              onChange={(e) =>
                                updateSet(exIdx, setIdx, { reps: Number(e.target.value) })
                              }
                              className="min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm tabular-nums"
                            />
                            <div className="flex justify-center">
                              <input
                                type="checkbox"
                                aria-label={`Mark ${ex.exerciseName} set ${setIdx + 1} completed`}
                                checked={set.completed}
                                onChange={(e) =>
                                  updateSet(exIdx, setIdx, { completed: e.target.checked })
                                }
                                className="h-6 w-6 rounded cursor-pointer"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <Button type="button" size="sm" variant="ghost" onClick={() => addSet(exIdx)}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Add set
                    </Button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add eligible exercise */}
          <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[var(--border)]">
            <select
              aria-label="Add eligible exercise"
              value={addExerciseId}
              onChange={(e) => setAddExerciseId(e.target.value)}
              className={inputBaseClass}
            >
              <option value="">Add an exercise from your eligible library…</option>
              {eligibleExercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.muscleGroupCategory})
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="secondary"
              disabled={!addExerciseId}
              onClick={() => addExerciseToSession(addExerciseId)}
            >
              Add exercise
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 pt-2">
            <Field id="effort-rpe" label="Overall session effort (1–10)">
              <input
                id="effort-rpe"
                type="number"
                min={1}
                max={10}
                value={effortRating}
                onChange={(e) => setEffortRating(Number(e.target.value))}
                className={inputBaseClass}
              />
            </Field>
            <Field id="workout-notes" label="Session note (optional)">
              <input
                id="workout-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={inputBaseClass}
                placeholder="e.g., felt strong, smooth tempo"
              />
            </Field>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={busy}>
              <Check className="h-4 w-4" aria-hidden="true" />
              Complete & save workout
            </Button>
            {user && exercises.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  clearActiveWorkoutDraft(user.id);
                  setExercises([]);
                }}
              >
                Clear draft
              </Button>
            )}
          </div>
        </Card>
      </form>

      {/* Personal Records & Recent History */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <Dumbbell className="h-4.5 w-4.5 text-[var(--primary)]" aria-hidden="true" />
            <h3 className="font-semibold text-base">Top Recorded Weights</h3>
          </div>
          {personalRecords.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              Log completed sets with weight to track personal records here.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)] text-sm">
              {personalRecords.map((pr) => (
                <li key={pr.name} className="flex justify-between py-2">
                  <span>{pr.name}</span>
                  <strong className="tabular-nums">
                    {isImperial ? `${kgToLb(pr.maxWeightKg)} lb` : `${pr.maxWeightKg} kg`}
                  </strong>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-3">
          <h3 className="font-semibold text-base">Recent Sessions</h3>
          {isLoading ? (
            <div className="h-20 rounded-xl bg-[var(--surface-subtle)] animate-pulse" />
          ) : (workoutBundle?.workoutLogs ?? []).length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No workouts logged yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--border)] text-sm">
              {workoutBundle!.workoutLogs.slice(0, 6).map((log) => (
                <li key={log.id} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-medium">{log.sessionTitle}</div>
                    <div className="text-xs text-[var(--muted)]">
                      {log.workoutDate} · {log.exercisesData.length} exercises · {log.durationMinutes} min
                    </div>
                  </div>
                  {log.effortRating && <Badge>Effort {log.effortRating}/10</Badge>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
