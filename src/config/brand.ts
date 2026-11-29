export const BRAND = {
  name: 'Fitwise',
  tagline: 'Calm, practical fitness, nutrition & daily rhythm.',
  supportNote: 'General wellness companion — not a medical device or clinical service.',
} as const;

export const SAFETY_LIMITS = {
  minAgeYears: 18,
  minAdultCalorieFloor: 1200,
  minUnderweightBmi: 18.5,
  maxDeficitPercent: 0.15,
  maxSurplusPercent: 0.1,
  calculationVersion: '1.0.0',
} as const;
