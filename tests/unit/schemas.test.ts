import { describe, expect, it } from 'vitest';
import { authSignInSchema, authSignUpSchema, onboardingFormSchema } from '../../src/schemas/onboarding';

describe('Validation schemas', () => {
  it('rejects invalid email and short password on sign-up', () => {
    const res = authSignUpSchema.safeParse({
      fullName: 'Test User',
      email: 'not-an-email',
      password: '123',
    });
    expect(res.success).toBe(false);
  });

  it('accepts valid sign-in credentials', () => {
    const res = authSignInSchema.safeParse({
      email: 'founder@fitwise.app',
      password: 'strong-password-123',
    });
    expect(res.success).toBe(true);
  });

  it('rejects implausible height and weight in onboarding', () => {
    const res = onboardingFormSchema.safeParse({
      ageYears: 25,
      heightCm: 350,
      currentWeightKg: 10,
      primaryGoal: 'general_fitness',
      activityLevel: 'moderate',
    });
    expect(res.success).toBe(false);
  });
});
