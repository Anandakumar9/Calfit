import { describe, expect, it } from 'vitest';
import {
  buildDeterministicCoachResponse,
  buildPrivacyMinimizedCoachContext,
  validateAndSanitizeAiResponse,
} from '../../src/engine/aiCoach';

describe('AI Coach safety validation & deterministic fallback', () => {
  const ctx = buildPrivacyMinimizedCoachContext({
    primaryGoal: 'lose_fat',
    experience: 'beginner',
    dietaryPattern: 'vegetarian',
    allergens: ['Peanuts'],
    equipment: ['dumbbells'],
    calorieTarget: 1900,
    eligibleFoodIds: ['food_dal_cooked', 'food_paneer', 'food_peanut_butter'],
    eligibleExerciseIds: ['ex_goblet_squat', 'ex_db_floor_press'],
  });

  it('strips any invented exercise/food IDs and declared allergen foods from AI output', () => {
    const sanitized = validateAndSanitizeAiResponse(
      {
        summary: 'Here are some ideas.',
        recommendations: ['Try dal and squats.'],
        assumptions: ['Vegetarian diet'],
        safetyNotes: ['General guidance only.'],
        sourceIds: ['edu_energy_macros'],
        recommendedFoodIds: ['food_dal_cooked', 'food_peanut_butter', 'food_invented_999'],
        recommendedExerciseIds: ['ex_goblet_squat', 'ex_fake_squat'],
        needsUserConfirmation: true,
      },
      ctx
    );

    expect(sanitized).not.toBeNull();
    expect(sanitized!.recommendedFoodIds).toEqual(['food_dal_cooked']);
    expect(sanitized!.recommendedExerciseIds).toEqual(['ex_goblet_squat']);
  });

  it('rejects AI output mentioning steroids, SARMs, prescriptions, or extreme deficits', () => {
    const unsafe = validateAndSanitizeAiResponse(
      {
        summary: 'Take ostarine SARM and eat 500 kcal daily.',
        recommendations: ['I prescribe this stack.'],
        assumptions: [],
        safetyNotes: [],
        sourceIds: [],
        recommendedFoodIds: [],
        recommendedExerciseIds: [],
        needsUserConfirmation: true,
      },
      ctx
    );
    expect(unsafe).toBeNull();
  });

  it('routes medical/hormone questions to safe clinician escalation deterministically', () => {
    const res = buildDeterministicCoachResponse({
      question: 'Can you test my testosterone or suggest SARMs?',
      topicHint: 'general_education',
      anonymizedContext: ctx,
    });
    expect(res.summary.toLowerCase()).toContain('not a doctor');
    expect(res.safetyNotes.join(' ').toLowerCase()).toContain('sarms');
    expect(res.needsUserConfirmation).toBe(true);
  });

  it('works cleanly with deterministic rules when AI provider is offline/disabled', () => {
    const res = buildDeterministicCoachResponse({
      question: 'What safe protein options fit my vegetarian plan?',
      topicHint: 'meal_swap',
      anonymizedContext: ctx,
    });
    expect(res.recommendedFoodIds).not.toContain('food_peanut_butter');
    expect(res.recommendations.length).toBeGreaterThan(0);
  });
});
