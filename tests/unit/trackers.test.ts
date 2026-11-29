import { describe, expect, it } from 'vitest';
import {
  calculate7DayWeightTrend,
  calculateSleepInterval,
  detectSelfHarmCrisisSignal,
  detectSleepRedFlags,
  generateDescriptiveWellnessInsight,
} from '../../src/engine/trackers';

describe('Sleep interval calculations', () => {
  it('handles crossing midnight accurately', () => {
    const res = calculateSleepInterval('2026-11-30', '23:15', '06:45');
    expect(res.durationMinutes).toBe(450); // 7.5 hours
    expect(new Date(res.sleepStartIso).getTime()).toBeLessThan(new Date(res.wakeTimeIso).getTime());
  });

  it('handles same-day daytime sleep accurately', () => {
    const res = calculateSleepInterval('2026-11-30', '13:00', '14:30');
    expect(res.durationMinutes).toBe(90);
  });

  it('rejects implausible sleep duration (< 15 min)', () => {
    expect(() => calculateSleepInterval('2026-11-30', '06:40', '06:45')).toThrow();
  });
});

describe('7-day rolling weight trend', () => {
  it('computes rolling average on recorded dates without interpolating gaps', () => {
    const trend = calculate7DayWeightTrend([
      { dateKey: '2026-11-20', weightKg: 72.0 },
      { dateKey: '2026-11-22', weightKg: 71.4 },
      { dateKey: '2026-11-25', weightKg: 71.1 },
    ]);
    expect(trend).toHaveLength(3);
    expect(trend[0].rollingAvgKg).toBeNull();
    expect(trend[1].rollingAvgKg).toBe(71.7);
    expect(trend[2].rollingAvgKg).toBe(71.5);
  });
});

describe('Safety & descriptive insight guards', () => {
  it('detects crisis terms deterministically while ignoring normal notes', () => {
    expect(detectSelfHarmCrisisSignal('I feel tired after legs day')).toBe(false);
    expect(detectSelfHarmCrisisSignal('I want to hurt myself tonight')).toBe(true);
  });

  it('detects sleep apnoea warning phrases', () => {
    expect(detectSleepRedFlags('Slept soundly')).toBe(false);
    expect(detectSleepRedFlags('Partner noticed loud snoring and gasping')).toBe(true);
  });

  it('generates descriptive sleep-energy observation when data supports it', () => {
    const msg = generateDescriptiveWellnessInsight({
      sleepLogs: [
        { dateKey: '2026-11-24', durationMinutes: 460 },
        { dateKey: '2026-11-25', durationMinutes: 450 },
        { dateKey: '2026-11-26', durationMinutes: 320 },
      ],
      checkins: [
        { dateKey: '2026-11-24', energyRating: 4 },
        { dateKey: '2026-11-25', energyRating: 5 },
        { dateKey: '2026-11-26', energyRating: 2 },
      ],
    });
    expect(msg).toContain('7+ hours');
  });
});
