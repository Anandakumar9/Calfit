import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  CheckSquare,
  Droplets,
  Dumbbell,
  HeartPulse,
  Leaf,
  Moon,
  Plus,
  Scale,
  ShieldAlert,
  Trash2,
  Utensils,
} from 'lucide-react';
import { FoodLoggerPanel } from '../components/food/FoodLoggerPanel';
import { WorkoutLoggerPanel } from '../components/workout/WorkoutLoggerPanel';
import { useAuth } from '../context/AuthContext';
import { fetchUserBundle } from '../services/profileService';
import {
  addBodyMetric,
  addCustomHabit,
  addSleepLog,
  addWaterLog,
  addWellnessCheckin,
  deleteSleepLog,
  deleteWaterLog,
  fetchTrackerBundle,
  toggleHabitForDate,
  upsertDailyActivity,
  type WaterLogEntry,
} from '../services/trackerService';
import {
  detectSelfHarmCrisisSignal,
  detectSleepRedFlags,
  formatMinutesAsHoursMinutes,
  getLocalDateKey,
} from '../engine/trackers';
import { kgToLb, lbToKg, mlToOz, ozToMl } from '../engine/calculations';
import { bodyMetricSchema, sleepLogSchema, waterLogSchema } from '../schemas/trackers';
import { Badge, Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Field, inputBaseClass } from '../components/ui/Field';
import { ProgressBar } from '../components/ui/ProgressBar';

type TrackTab = 'food' | 'workout' | 'water' | 'sleep' | 'fiber' | 'checkin' | 'body';

export function TrackPage() {
  const { user, isDemo } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TrackTab) || 'food';
  const [tab, setTab] = React.useState<TrackTab>(initialTab);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    const paramTab = searchParams.get('tab') as TrackTab | null;
    if (paramTab && ['food', 'workout', 'water', 'sleep', 'fiber', 'checkin', 'body'].includes(paramTab)) {
      setTab(paramTab);
    }
  }, [searchParams]);

  const { data: userBundle } = useQuery({
    queryKey: ['userBundle', user?.id, isDemo],
    queryFn: () => fetchUserBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const { data: trackers, isLoading } = useQuery({
    queryKey: ['trackerBundle', user?.id, isDemo],
    queryFn: () => fetchTrackerBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const tz = userBundle?.profile?.timezone;
  const todayKey = getLocalDateKey(new Date(), tz);
  const isImperial = userBundle?.profile?.preferredUnits === 'imperial';
  const showWeight = userBundle?.preferences?.privacyPreferences?.weight_tracking_enabled !== false;

  // Water form state
  const [waterUnit, setWaterUnit] = React.useState<'ml' | 'oz'>(isImperial ? 'oz' : 'ml');
  const [customWater, setCustomWater] = React.useState(isImperial ? '8' : '250');
  const [beverageType, setBeverageType] = React.useState<WaterLogEntry['beverageType']>('water');

  // Sleep form state
  const [wakeDateKey, setWakeDateKey] = React.useState(todayKey);
  const [bedTimeHHMM, setBedTimeHHMM] = React.useState('23:00');
  const [wakeTimeHHMM, setWakeTimeHHMM] = React.useState('06:45');
  const [awakenings, setAwakenings] = React.useState(0);
  const [qualityRating, setQualityRating] = React.useState(4);
  const [sleepNotes, setSleepNotes] = React.useState('');

  // Fiber & steps state
  const todayActivity = trackers?.dailyActivities.find((a) => a.logDate === todayKey);
  const [fiberInput, setFiberInput] = React.useState('0');
  const [stepsInput, setStepsInput] = React.useState('0');

  React.useEffect(() => {
    if (todayActivity) {
      setFiberInput(String(todayActivity.fiberG));
      setStepsInput(String(todayActivity.steps));
    }
  }, [todayActivity]);

  // Wellness Check-in & Habit state
  const [stressRating, setStressRating] = React.useState<number>(3);
  const [moodRating, setMoodRating] = React.useState<number>(4);
  const [energyRating, setEnergyRating] = React.useState<number>(3);
  const [recoveryRating, setRecoveryRating] = React.useState<'fresh' | 'okay' | 'tired'>('okay');
  const [checkinNotes, setCheckinNotes] = React.useState('');
  const [newHabitName, setNewHabitName] = React.useState('');

  // Body metric state
  const [weightInput, setWeightInput] = React.useState(
    userBundle?.profile
      ? String(isImperial ? kgToLb(userBundle.profile.currentWeightKg) : userBundle.profile.currentWeightKg)
      : '70'
  );
  const [waistInput, setWaistInput] = React.useState('');
  const [metricNotes, setMetricNotes] = React.useState('');

  const crisisDetected = detectSelfHarmCrisisSignal(checkinNotes) || detectSelfHarmCrisisSignal(sleepNotes);
  const sleepRedFlag = detectSleepRedFlags(sleepNotes);

  function selectTab(next: TrackTab) {
    setTab(next);
    setErrorMsg(null);
    setStatusMessage(null);
    setSearchParams({ tab: next });
  }

  async function refreshTrackers() {
    if (!user) return;
    await queryClient.invalidateQueries({ queryKey: ['trackerBundle', user.id, isDemo] });
  }

  async function handleQuickWater(amountMl: number) {
    if (!user) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      await addWaterLog({ userId: user.id, isDemo, amountMl, beverageType });
      await refreshTrackers();
      setStatusMessage(`Added ${amountMl} ml (${beverageType}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to log water.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCustomWaterSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numeric = Number(customWater);
    const amountMl = waterUnit === 'oz' ? ozToMl(numeric) : Math.round(numeric);
    const parsed = waterLogSchema.safeParse({ amountMl, beverageType });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Invalid water amount.');
      return;
    }
    await handleQuickWater(parsed.data.amountMl);
  }

  async function handleSleepSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);
    const parsed = sleepLogSchema.safeParse({
      wakeDateKey,
      bedTimeHHMM,
      wakeTimeHHMM,
      awakenings,
      qualityRating,
      notes: sleepNotes,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Please check your sleep times.');
      return;
    }
    setBusy(true);
    try {
      const interval = await addSleepLog({ userId: user.id, isDemo, ...parsed.data });
      await refreshTrackers();
      setSleepNotes('');
      setStatusMessage(
        `Saved ${formatMinutesAsHoursMinutes(interval.durationMinutes)} of sleep.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save sleep log.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDailyActivitySave(nextFiber?: number, nextSteps?: number) {
    if (!user) return;
    setErrorMsg(null);
    const fiberG = Math.max(0, Math.min(250, Math.round(nextFiber ?? Number(fiberInput) ?? 0)));
    const steps = Math.max(0, Math.min(150000, Math.round(nextSteps ?? Number(stepsInput) ?? 0)));
    setBusy(true);
    try {
      await upsertDailyActivity({ userId: user.id, isDemo, logDate: todayKey, steps, fiberG });
      await refreshTrackers();
      setStatusMessage(`Saved today's fiber (${fiberG} g) and steps (${steps.toLocaleString()}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save fiber & steps.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      await addWellnessCheckin({
        userId: user.id,
        isDemo,
        stressRating,
        moodRating,
        energyRating,
        recoveryRating,
        notes: checkinNotes,
      });
      await refreshTrackers();
      setStatusMessage('Saved your optional wellness check-in.');
      if (!crisisDetected) setCheckinNotes('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save check-in.');
    } finally {
      setBusy(false);
    }
  }

  async function handleBodyMetricSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);
    const weightKg = isImperial ? lbToKg(Number(weightInput)) : Number(weightInput);
    const waistCm = waistInput ? Number(waistInput) : null;
    const parsed = bodyMetricSchema.safeParse({ weightKg, waistCm, notes: metricNotes });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Please enter valid measurements.');
      return;
    }
    setBusy(true);
    try {
      await addBodyMetric({
        userId: user.id,
        isDemo,
        weightKg: parsed.data.weightKg,
        waistCm: parsed.data.waistCm ?? null,
        notes: parsed.data.notes,
      });
      await refreshTrackers();
      setMetricNotes('');
      setStatusMessage('Saved body measurement check-in.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save body measurement.');
    } finally {
      setBusy(false);
    }
  }

  const todayWaterLogs =
    trackers?.waterLogs.filter((w) => getLocalDateKey(new Date(w.loggedAt), tz) === todayKey) ?? [];
  const todayWaterMl = todayWaterLogs.reduce((sum, w) => sum + w.amountMl, 0);
  const waterGoalMl = userBundle?.activeTarget?.waterMl ?? 2200;
  const fiberGoalG = userBundle?.activeTarget?.fibreG ?? 28;

  const completedTodayIds = new Set(
    (trackers?.habitLogs ?? [])
      .filter((hl) => hl.logDate === todayKey && hl.status === 'completed')
      .map((hl) => hl.habitId)
  );

  const tabs: Array<{ id: TrackTab; label: string; icon: React.ReactNode }> = [
    { id: 'food', label: 'Food', icon: <Utensils className="h-4 w-4" aria-hidden="true" /> },
    { id: 'workout', label: 'Workout', icon: <Dumbbell className="h-4 w-4" aria-hidden="true" /> },
    { id: 'water', label: 'Water', icon: <Droplets className="h-4 w-4" aria-hidden="true" /> },
    { id: 'sleep', label: 'Sleep', icon: <Moon className="h-4 w-4" aria-hidden="true" /> },
    { id: 'fiber', label: 'Fiber & Steps', icon: <Leaf className="h-4 w-4" aria-hidden="true" /> },
    { id: 'checkin', label: 'Check-in & Habits', icon: <HeartPulse className="h-4 w-4" aria-hidden="true" /> },
    ...(showWeight
      ? [{ id: 'body' as const, label: 'Weight & Waist', icon: <Scale className="h-4 w-4" aria-hidden="true" /> }]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Daily Trackers</h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          Low-friction daily logging for hydration, sleep, fiber, movement, and optional check-ins.
        </p>
      </div>

      {/* Category Switcher */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Tracker sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => selectTab(t.id)}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors cursor-pointer ${
              tab === t.id
                ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {statusMessage && (
        <div role="status" aria-live="polite" className="rounded-xl bg-[var(--primary-soft)] px-4 py-3 text-sm font-medium text-[var(--primary)]">
          {statusMessage}
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="rounded-xl bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]">
          {errorMsg}
        </div>
      )}

      {crisisDetected && (
        <Card className="border-[var(--danger)] bg-[var(--danger-soft)] space-y-2">
          <div className="flex items-center gap-2 font-semibold text-[var(--danger)]">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            <span>Support is available right now</span>
          </div>
          <p className="text-sm text-[var(--text)]">
            If you are feeling overwhelmed or thinking about hurting yourself, please reach out to someone trained to help immediately:
          </p>
          <ul className="list-disc pl-5 text-sm space-y-1">
            <li><strong>India:</strong> Tele-MANAS (14416 or 1800-891-4416) or Kiran (1800-599-0019)</li>
            <li><strong>US / Canada:</strong> Call or text <strong>988</strong></li>
            <li><strong>UK:</strong> Call <strong>111</strong> or Samaritans <strong>116 123</strong></li>
            <li><strong>Emergency:</strong> Contact your local emergency number or nearest hospital.</li>
          </ul>
        </Card>
      )}

      {isLoading ? (
        <div className="h-48 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
      ) : (
        <>
          {/* FOOD TAB */}
          {tab === 'food' && <FoodLoggerPanel />}

          {/* WORKOUT TAB */}
          {tab === 'workout' && <WorkoutLoggerPanel />}

          {/* WATER TAB */}
          {tab === 'water' && (
            <div className="space-y-4">
              <Card className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-semibold text-base">Today's Hydration</h2>
                  <div className="flex items-center gap-1 rounded-lg border border-[var(--border)] p-0.5 text-xs">
                    {(['ml', 'oz'] as const).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setWaterUnit(u)}
                        className={`px-2.5 py-1 rounded-md cursor-pointer ${
                          waterUnit === u ? 'bg-[var(--primary-soft)] text-[var(--primary)] font-semibold' : 'text-[var(--muted)]'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>

                <ProgressBar
                  label="Hydration total"
                  value={waterUnit === 'oz' ? mlToOz(todayWaterMl) : todayWaterMl}
                  max={waterUnit === 'oz' ? mlToOz(waterGoalMl) : waterGoalMl}
                  unit={waterUnit}
                />

                <div className="flex flex-wrap gap-2">
                  {[150, 250, 500].map((ml) => (
                    <Button
                      key={ml}
                      variant="secondary"
                      disabled={busy}
                      onClick={() => handleQuickWater(ml)}
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      {waterUnit === 'oz' ? `${mlToOz(ml)} oz` : `${ml} ml`}
                    </Button>
                  ))}
                </div>

                <form onSubmit={handleCustomWaterSubmit} className="grid gap-3 sm:grid-cols-3 pt-2 border-t border-[var(--border)]">
                  <Field id="customWater" label={`Custom amount (${waterUnit})`}>
                    <input
                      id="customWater"
                      type="number"
                      min={1}
                      step="any"
                      value={customWater}
                      onChange={(e) => setCustomWater(e.target.value)}
                      className={inputBaseClass}
                    />
                  </Field>

                  <Field id="beverageType" label="Drink type">
                    <select
                      id="beverageType"
                      value={beverageType}
                      onChange={(e) => setBeverageType(e.target.value as WaterLogEntry['beverageType'])}
                      className={inputBaseClass}
                    >
                      <option value="water">Plain water</option>
                      <option value="tea">Tea / herbal</option>
                      <option value="coffee">Coffee</option>
                      <option value="milk">Milk / buttermilk</option>
                      <option value="electrolyte">Electrolyte drink</option>
                      <option value="other">Other</option>
                    </select>
                  </Field>

                  <div className="flex items-end">
                    <Button type="submit" loading={busy} className="w-full">
                      Add entry
                    </Button>
                  </div>
                </form>

                <p className="text-xs text-[var(--muted)]">
                  Hydration needs vary with heat, humidity, exercise, and medical advice. Plain water and sugary/caffeinated drinks are not nutritionally identical.
                </p>
              </Card>

              <Card className="space-y-3">
                <h3 className="font-semibold text-sm">Today's entries ({todayWaterLogs.length})</h3>
                {todayWaterLogs.length === 0 ? (
                  <p className="text-sm text-[var(--muted)]">No hydration entries logged today yet.</p>
                ) : (
                  <ul className="divide-y divide-[var(--border)]">
                    {todayWaterLogs.map((entry) => (
                      <li key={entry.id} className="flex items-center justify-between py-2.5 text-sm">
                        <div>
                          <span className="font-medium tabular-nums">
                            {waterUnit === 'oz' ? `${mlToOz(entry.amountMl)} oz` : `${entry.amountMl} ml`}
                          </span>{' '}
                          <span className="text-[var(--muted)] capitalize">· {entry.beverageType}</span>
                          <span className="text-xs text-[var(--muted)] ml-2">
                            {new Date(entry.loggedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <button
                          type="button"
                          aria-label="Delete water entry"
                          onClick={async () => {
                            if (!user) return;
                            await deleteWaterLog({ userId: user.id, isDemo, id: entry.id });
                            await refreshTrackers();
                          }}
                          className="p-2 text-[var(--muted)] hover:text-[var(--danger)] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )}

          {/* SLEEP TAB */}
          {tab === 'sleep' && (
            <div className="space-y-4">
              <Card className="space-y-4">
                <h2 className="font-semibold text-base">Log Sleep</h2>
                <form onSubmit={handleSleepSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field id="wakeDateKey" label="Morning wake date">
                      <input
                        id="wakeDateKey"
                        type="date"
                        value={wakeDateKey}
                        onChange={(e) => setWakeDateKey(e.target.value)}
                        className={inputBaseClass}
                      />
                    </Field>
                    <Field id="bedTime" label="Bedtime" hint="Cross-midnight calculated automatically">
                      <input
                        id="bedTime"
                        type="time"
                        value={bedTimeHHMM}
                        onChange={(e) => setBedTimeHHMM(e.target.value)}
                        className={inputBaseClass}
                      />
                    </Field>
                    <Field id="wakeTime" label="Wake time">
                      <input
                        id="wakeTime"
                        type="time"
                        value={wakeTimeHHMM}
                        onChange={(e) => setWakeTimeHHMM(e.target.value)}
                        className={inputBaseClass}
                      />
                    </Field>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field id="qualityRating" label="Sleep quality (1 = poor, 5 = restful)">
                      <select
                        id="qualityRating"
                        value={qualityRating}
                        onChange={(e) => setQualityRating(Number(e.target.value))}
                        className={inputBaseClass}
                      >
                        <option value={5}>5 — Very restful</option>
                        <option value={4}>4 — Good</option>
                        <option value={3}>3 — Okay</option>
                        <option value={2}>2 — Restless</option>
                        <option value={1}>1 — Very poor</option>
                      </select>
                    </Field>

                    <Field id="awakenings" label="Night awakenings (optional)">
                      <input
                        id="awakenings"
                        type="number"
                        min={0}
                        max={30}
                        value={awakenings}
                        onChange={(e) => setAwakenings(Number(e.target.value))}
                        className={inputBaseClass}
                      />
                    </Field>
                  </div>

                  <Field id="sleepNotes" label="Notes (optional)">
                    <input
                      id="sleepNotes"
                      type="text"
                      value={sleepNotes}
                      onChange={(e) => setSleepNotes(e.target.value)}
                      className={inputBaseClass}
                      placeholder="e.g., late tea, quiet room"
                    />
                  </Field>

                  {sleepRedFlag && (
                    <div className="rounded-xl bg-[var(--amber-soft)] p-3.5 text-xs text-[var(--amber)]">
                      You mentioned breathing/gasping or severe daytime sleepiness. Fitwise cannot evaluate sleep disorders—please consider discussing these symptoms with a qualified doctor.
                    </div>
                  )}

                  <Button type="submit" loading={busy}>
                    Save sleep entry
                  </Button>
                </form>
              </Card>

              <Card className="space-y-3">
                <h3 className="font-semibold text-sm">Recent sleep logs</h3>
                {(trackers?.sleepLogs ?? []).length === 0 ? (
                  <p className="text-sm text-[var(--muted)]">No sleep entries recorded yet.</p>
                ) : (
                  <ul className="divide-y divide-[var(--border)]">
                    {trackers!.sleepLogs.slice(0, 7).map((s) => (
                      <li key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                        <div>
                          <span className="font-medium tabular-nums">
                            {formatMinutesAsHoursMinutes(s.durationMinutes)}
                          </span>{' '}
                          <span className="text-[var(--muted)]">
                            · Quality {s.qualityRating}/5 · Wake {new Date(s.wakeTime).toLocaleDateString()}
                          </span>
                        </div>
                        <button
                          type="button"
                          aria-label="Delete sleep log"
                          onClick={async () => {
                            if (!user) return;
                            await deleteSleepLog({ userId: user.id, isDemo, id: s.id });
                            await refreshTrackers();
                          }}
                          className="p-2 text-[var(--muted)] hover:text-[var(--danger)] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )}

          {/* FIBER & STEPS TAB */}
          {tab === 'fiber' && (
            <Card className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-base">Daily Fiber & Movement</h2>
                <Badge tone="primary">Saved per day</Badge>
              </div>

              <ProgressBar
                label="Fiber intake"
                value={Number(fiberInput) || 0}
                max={fiberGoalG}
                unit="g"
              />

              <div className="flex flex-wrap gap-2">
                {[5, 10].map((g) => (
                  <Button
                    key={g}
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={() => {
                      const next = (Number(fiberInput) || 0) + g;
                      setFiberInput(String(next));
                      handleDailyActivitySave(next, Number(stepsInput) || 0);
                    }}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    +{g} g fiber (veg/fruit/dal/oats)
                  </Button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleDailyActivitySave();
                }}
                className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-[var(--border)]"
              >
                <Field
                  id="fiberInput"
                  label="Total fiber today (g)"
                  hint="Full food-by-food & text meal logging ('2 bread 1 spoon peanut butter') arrives in Milestone 3."
                >
                  <input
                    id="fiberInput"
                    type="number"
                    min={0}
                    max={250}
                    value={fiberInput}
                    onChange={(e) => setFiberInput(e.target.value)}
                    className={inputBaseClass}
                  />
                </Field>

                <Field id="stepsInput" label="Steps / daily movement" hint="Manual entry in MVP">
                  <input
                    id="stepsInput"
                    type="number"
                    min={0}
                    max={150000}
                    step={100}
                    value={stepsInput}
                    onChange={(e) => setStepsInput(e.target.value)}
                    className={inputBaseClass}
                  />
                </Field>

                <div className="sm:col-span-2">
                  <Button type="submit" loading={busy}>
                    <Activity className="h-4 w-4" aria-hidden="true" />
                    Save fiber & steps
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* CHECK-IN & HABITS TAB */}
          {tab === 'checkin' && (
            <div className="grid gap-4 md:grid-cols-2">
              <Card className="space-y-4">
                <h2 className="font-semibold text-base">Optional Stress, Mood & Recovery Check-in</h2>
                <p className="text-xs text-[var(--muted)]">
                  Private self-reflection only. Never used for diagnoses or advertising.
                </p>

                <form onSubmit={handleCheckinSubmit} className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <Field id="stressRating" label="Stress (1–5)">
                      <input
                        id="stressRating"
                        type="number"
                        min={1}
                        max={5}
                        value={stressRating}
                        onChange={(e) => setStressRating(Number(e.target.value))}
                        className={inputBaseClass}
                      />
                    </Field>
                    <Field id="moodRating" label="Mood (1–5)">
                      <input
                        id="moodRating"
                        type="number"
                        min={1}
                        max={5}
                        value={moodRating}
                        onChange={(e) => setMoodRating(Number(e.target.value))}
                        className={inputBaseClass}
                      />
                    </Field>
                    <Field id="energyRating" label="Energy (1–5)">
                      <input
                        id="energyRating"
                        type="number"
                        min={1}
                        max={5}
                        value={energyRating}
                        onChange={(e) => setEnergyRating(Number(e.target.value))}
                        className={inputBaseClass}
                      />
                    </Field>
                  </div>

                  <fieldset className="space-y-1.5">
                    <legend className="text-sm font-medium">How does your body feel?</legend>
                    <div className="grid grid-cols-3 gap-2">
                      {(['fresh', 'okay', 'tired'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRecoveryRating(r)}
                          className={`min-h-[42px] rounded-xl border text-sm font-medium capitalize cursor-pointer ${
                            recoveryRating === r
                              ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                              : 'border-[var(--border)] text-[var(--muted)]'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <Field id="checkinNotes" label="Private note (optional)">
                    <textarea
                      id="checkinNotes"
                      rows={2}
                      value={checkinNotes}
                      onChange={(e) => setCheckinNotes(e.target.value)}
                      className={inputBaseClass}
                      placeholder="How did today feel?"
                    />
                  </Field>

                  <Button type="submit" loading={busy}>
                    Save check-in
                  </Button>
                </form>
              </Card>

              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckSquare className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
                    <h2 className="font-semibold text-base">Today's Habits</h2>
                  </div>
                  <Badge>
                    {completedTodayIds.size} of {trackers?.habits.length ?? 0}
                  </Badge>
                </div>

                <ul className="space-y-2">
                  {(trackers?.habits ?? []).map((habit) => {
                    const checked = completedTodayIds.has(habit.id);
                    return (
                      <li key={habit.id}>
                        <label className="flex items-center gap-3 rounded-xl border border-[var(--border)] p-3 cursor-pointer hover:bg-[var(--surface-subtle)]">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={async (e) => {
                              if (!user) return;
                              await toggleHabitForDate({
                                userId: user.id,
                                isDemo,
                                habitId: habit.id,
                                logDate: todayKey,
                                completed: e.target.checked,
                              });
                              await refreshTrackers();
                            }}
                            className="h-5 w-5 rounded"
                          />
                          <span className={`text-sm ${checked ? 'line-through text-[var(--muted)]' : ''}`}>
                            {habit.name}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!user || !newHabitName.trim()) return;
                    await addCustomHabit({ userId: user.id, isDemo, name: newHabitName });
                    setNewHabitName('');
                    await refreshTrackers();
                  }}
                  className="flex gap-2 pt-2 border-t border-[var(--border)]"
                >
                  <input
                    type="text"
                    aria-label="New habit name"
                    value={newHabitName}
                    onChange={(e) => setNewHabitName(e.target.value)}
                    placeholder="Add a gentle habit…"
                    className={inputBaseClass}
                  />
                  <Button type="submit" variant="secondary">
                    Add
                  </Button>
                </form>
              </Card>
            </div>
          )}

          {/* BODY METRICS TAB */}
          {tab === 'body' && showWeight && (
            <div className="space-y-4">
              <Card className="space-y-4">
                <h2 className="font-semibold text-base">Log Weight & Waist (Optional)</h2>
                <p className="text-xs text-[var(--muted)]">
                  Daily weight fluctuates naturally from water, food, and cycle shifts. Progress charts focus on your 7-day rolling trend.
                </p>

                <form onSubmit={handleBodyMetricSubmit} className="grid gap-4 sm:grid-cols-3">
                  <Field
                    id="weightMetric"
                    label={isImperial ? 'Weight (lb)' : 'Weight (kg)'}
                    required
                  >
                    <input
                      id="weightMetric"
                      type="number"
                      step="0.1"
                      required
                      value={weightInput}
                      onChange={(e) => setWeightInput(e.target.value)}
                      className={inputBaseClass}
                    />
                  </Field>

                  <Field id="waistCm" label="Waist (cm, optional)">
                    <input
                      id="waistCm"
                      type="number"
                      step="0.5"
                      value={waistInput}
                      onChange={(e) => setWaistInput(e.target.value)}
                      className={inputBaseClass}
                      placeholder="Optional"
                    />
                  </Field>

                  <Field id="metricNotes" label="Note (optional)">
                    <input
                      id="metricNotes"
                      type="text"
                      value={metricNotes}
                      onChange={(e) => setMetricNotes(e.target.value)}
                      className={inputBaseClass}
                      placeholder="e.g., morning"
                    />
                  </Field>

                  <div className="sm:col-span-3">
                    <Button type="submit" loading={busy}>
                      Save measurement
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
