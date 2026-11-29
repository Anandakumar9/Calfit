import { useQuery } from '@tanstack/react-query';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
} from 'recharts';
import { Link } from 'react-router-dom';
import { Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchUserBundle } from '../services/profileService';
import { fetchTrackerBundle } from '../services/trackerService';
import {
  calculate7DayWeightTrend,
  generateDescriptiveWellnessInsight,
  getLocalDateKey,
} from '../engine/trackers';
import { kgToLb } from '../engine/calculations';
import { Badge, Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export default function ProgressPage() {
  const { user, isDemo } = useAuth();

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

  if (isLoading) {
    return <div className="h-56 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />;
  }

  const tz = userBundle?.profile?.timezone;
  const isImperial = userBundle?.profile?.preferredUnits === 'imperial';
  const showWeight = userBundle?.preferences?.privacyPreferences?.weight_tracking_enabled !== false;

  // Build honest 7-day calendar window (no fake interpolated values for missing days)
  const last7Keys: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    last7Keys.push(getLocalDateKey(d, tz));
  }

  const waterByDate = new Map<string, number>();
  for (const w of trackers?.waterLogs ?? []) {
    const key = getLocalDateKey(new Date(w.loggedAt), tz);
    waterByDate.set(key, (waterByDate.get(key) ?? 0) + w.amountMl);
  }

  const sleepByDate = new Map<string, number>();
  for (const s of trackers?.sleepLogs ?? []) {
    const key = getLocalDateKey(new Date(s.wakeTime), tz);
    sleepByDate.set(key, (sleepByDate.get(key) ?? 0) + s.durationMinutes);
  }

  const activityByDate = new Map(
    (trackers?.dailyActivities ?? []).map((a) => [a.logDate, a])
  );

  const weeklyChartData = last7Keys.map((dateKey) => {
    const label = dateKey.slice(5);
    const sleepMins = sleepByDate.get(dateKey);
    const act = activityByDate.get(dateKey);
    return {
      date: label,
      waterMl: waterByDate.get(dateKey) ?? 0,
      sleepHours: sleepMins !== undefined ? Math.round((sleepMins / 60) * 10) / 10 : null,
      fiberG: act?.fiberG ?? null,
      steps: act?.steps ?? null,
    };
  });

  // Weight trend (7-day rolling average across recorded entries only)
  const weightTrend = calculate7DayWeightTrend(
    (trackers?.bodyMetrics ?? []).map((m) => ({
      dateKey: getLocalDateKey(new Date(m.recordedAt), tz),
      weightKg: m.weightKg,
    }))
  ).map((pt) => ({
    date: pt.dateKey.slice(5),
    weight: isImperial ? kgToLb(pt.weightKg) : pt.weightKg,
    rollingAvg: pt.rollingAvgKg !== null ? (isImperial ? kgToLb(pt.rollingAvgKg) : pt.rollingAvgKg) : null,
  }));

  const descriptiveInsight = generateDescriptiveWellnessInsight({
    sleepLogs: (trackers?.sleepLogs ?? []).map((s) => ({
      dateKey: getLocalDateKey(new Date(s.wakeTime), tz),
      durationMinutes: s.durationMinutes,
    })),
    checkins: (trackers?.checkins ?? []).map((c) => ({
      dateKey: getLocalDateKey(new Date(c.recordedAt), tz),
      energyRating: c.energyRating,
    })),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Weekly Progress & Trends</h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            Missing days are left blank honestly—never guessed or interpolated.
          </p>
        </div>
        <Link to="/track">
          <Button variant="secondary" size="sm">Log today's metrics</Button>
        </Link>
      </div>

      {descriptiveInsight && (
        <Card className="bg-[var(--primary-soft)] border-transparent flex items-start gap-3">
          <Info className="h-5 w-5 text-[var(--primary)] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm text-[var(--text)]">{descriptiveInsight}</p>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Hydration Chart */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base">7-Day Hydration (ml)</h2>
            <Badge>Target: {userBundle?.activeTarget?.waterMl ?? 2200} ml</Badge>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                <Tooltip />
                <Bar dataKey="waterMl" name="Water (ml)" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Sleep Chart */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base">7-Day Sleep Duration (hours)</h2>
            <Badge>
              Goal: {((userBundle?.activeTarget?.sleepMinutes ?? 450) / 60).toFixed(1)} h
            </Badge>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                <YAxis domain={[0, 12]} tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="sleepHours"
                  name="Sleep (h)"
                  stroke="var(--primary)"
                  strokeWidth={2.5}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Fiber Chart */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base">7-Day Fiber Intake (g)</h2>
            <Badge>Goal: {userBundle?.activeTarget?.fibreG ?? 28} g</Badge>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                <Tooltip />
                <Bar dataKey="fiberG" name="Fiber (g)" fill="var(--amber)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Weight Trend Chart */}
        {showWeight && (
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-base">
                Weight & 7-Day Rolling Trend ({isImperial ? 'lb' : 'kg'})
              </h2>
              <Badge>Estimate trend</Badge>
            </div>
            {weightTrend.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-sm text-[var(--muted)]">
                Log at least 2 weigh-ins in Track → Weight & Waist to see your rolling trend.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                    <YAxis domain={['auto', 'auto']} tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      name="Recorded"
                      stroke="var(--muted)"
                      strokeDasharray="4 4"
                    />
                    <Line
                      type="monotone"
                      dataKey="rollingAvg"
                      name="7-day rolling avg"
                      stroke="var(--primary)"
                      strokeWidth={2.5}
                      connectNulls={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
