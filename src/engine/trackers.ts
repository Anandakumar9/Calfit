export function getLocalDateKey(date: Date = new Date(), timeZone?: string): string {
  const tz = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const m = parts.find((p) => p.type === 'month')?.value ?? '01';
    const d = parts.find((p) => p.type === 'day')?.value ?? '01';
    return `${y}-${m}-${d}`;
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/**
 * Computes sleep duration in minutes from two HH:mm strings on a given wake date
 * (automatically handles crossing midnight, e.g., 23:15 -> 06:45 = 450 min).
 */
export function calculateSleepInterval(
  wakeDateKey: string,
  bedTimeHHMM: string,
  wakeTimeHHMM: string
): { sleepStartIso: string; wakeTimeIso: string; durationMinutes: number } {
  const [bh, bm] = bedTimeHHMM.split(':').map(Number);
  const [wh, wm] = wakeTimeHHMM.split(':').map(Number);

  if (
    Number.isNaN(bh) ||
    Number.isNaN(bm) ||
    Number.isNaN(wh) ||
    Number.isNaN(wm) ||
    bh < 0 ||
    bh > 23 ||
    wh < 0 ||
    wh > 23 ||
    bm < 0 ||
    bm > 59 ||
    wm < 0 ||
    wm > 59
  ) {
    throw new Error('Please enter valid bedtime and wake times.');
  }

  const wakeDate = new Date(`${wakeDateKey}T${String(wh).padStart(2, '0')}:${String(wm).padStart(2, '0')}:00`);
  const sleepDate = new Date(`${wakeDateKey}T${String(bh).padStart(2, '0')}:${String(bm).padStart(2, '0')}:00`);

  // If bedtime is at or after wake time on the same calendar day, bedtime happened the night before
  if (sleepDate.getTime() >= wakeDate.getTime()) {
    sleepDate.setDate(sleepDate.getDate() - 1);
  }

  const durationMinutes = Math.round((wakeDate.getTime() - sleepDate.getTime()) / 60_000);
  if (durationMinutes < 15 || durationMinutes > 1200) {
    throw new Error('Sleep duration must be between 15 minutes and 20 hours.');
  }

  return {
    sleepStartIso: sleepDate.toISOString(),
    wakeTimeIso: wakeDate.toISOString(),
    durationMinutes,
  };
}

export function formatMinutesAsHoursMinutes(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return m > 0 ? `${h} h ${m} m` : `${h} h`;
}

export interface WeightPoint {
  dateKey: string;
  weightKg: number;
}

/**
 * Computes a 7-day rolling average for recorded dates only.
 * Missing days stay null (never interpolated or fabricated).
 */
export function calculate7DayWeightTrend(
  entries: WeightPoint[]
): Array<{ dateKey: string; weightKg: number; rollingAvgKg: number | null }> {
  const sorted = [...entries].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  return sorted.map((point, idx) => {
    const currentMs = new Date(`${point.dateKey}T12:00:00Z`).getTime();
    const windowPoints = sorted.slice(0, idx + 1).filter((p) => {
      const pMs = new Date(`${p.dateKey}T12:00:00Z`).getTime();
      const diffDays = (currentMs - pMs) / 86_400_000;
      return diffDays >= 0 && diffDays <= 6;
    });

    if (windowPoints.length < 2) {
      return { ...point, rollingAvgKg: null };
    }
    const avg = windowPoints.reduce((acc, p) => acc + p.weightKg, 0) / windowPoints.length;
    return { ...point, rollingAvgKg: Math.round(avg * 10) / 10 };
  });
}

const CRISIS_PATTERNS = [
  /\bkill myself\b/i,
  /\bsuicid(e|al)\b/i,
  /\bhurt myself\b/i,
  /\bself[- ]?harm\b/i,
  /\bend my life\b/i,
  /\bwant to die\b/i,
];

/**
 * Deterministic safety guard for free-text wellness notes (never relies solely on AI).
 */
export function detectSelfHarmCrisisSignal(text?: string | null): boolean {
  if (!text) return false;
  return CRISIS_PATTERNS.some((re) => re.test(text));
}

const SLEEP_CLINICAL_PATTERNS = [
  /\bgasp(ing)?\b/i,
  /\bstop(ping)? breathing\b/i,
  /\bchok(e|ing) in sleep\b/i,
  /\bsevere daytime sleepiness\b/i,
];

export function detectSleepRedFlags(text?: string | null): boolean {
  if (!text) return false;
  return SLEEP_CLINICAL_PATTERNS.some((re) => re.test(text));
}

export function generateDescriptiveWellnessInsight(params: {
  sleepLogs: Array<{ dateKey: string; durationMinutes: number }>;
  checkins: Array<{ dateKey: string; energyRating: number | null }>;
}): string | null {
  const sleepByDate = new Map(params.sleepLogs.map((s) => [s.dateKey, s.durationMinutes]));
  const goodSleepEnergy: number[] = [];
  const shortSleepEnergy: number[] = [];

  for (const c of params.checkins) {
    if (c.energyRating === null) continue;
    const sleepMins = sleepByDate.get(c.dateKey);
    if (sleepMins === undefined) continue;
    if (sleepMins >= 420) goodSleepEnergy.push(c.energyRating);
    else shortSleepEnergy.push(c.energyRating);
  }

  if (goodSleepEnergy.length >= 2 && shortSleepEnergy.length >= 1) {
    const avgGood = goodSleepEnergy.reduce((a, b) => a + b, 0) / goodSleepEnergy.length;
    const avgShort = shortSleepEnergy.reduce((a, b) => a + b, 0) / shortSleepEnergy.length;
    if (avgGood > avgShort + 0.3) {
      return `On days you logged 7+ hours of sleep, your reported energy averaged ${avgGood.toFixed(1)}/5 compared to ${avgShort.toFixed(1)}/5 on shorter nights (observation only, not medical advice).`;
    }
  }
  return null;
}
