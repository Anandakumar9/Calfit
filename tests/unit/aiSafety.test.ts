import { describe, expect, it } from 'vitest';
import {
  buildDeterministicCoachResponse,
  buildPrivacyMinimizedCoachContext,
  extractDeterministicCoachActions,
  validateAndSanitizeAiResponse,
} from '../../src/engine/aiCoach';
import { buildMealIdeaFromPrompt } from '../../src/engine/mealIdeas';
import { buildGinniPromptDirectives } from '../../src/engine/ginniPromptAgent';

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

  it('Ginni prompt engineer adapts directives for older adults, medical comfort & 25kg DB bench strength', () => {
    const olderDirectives = buildGinniPromptDirectives(
      buildPrivacyMinimizedCoachContext({
        primaryGoal: 'general_fitness',
        experience: 'beginner',
        dietaryPattern: 'vegetarian',
        allergens: ['Dairy / Milk'],
        equipment: ['bodyweight'],
        ageYears: 61,
        healthComfortTags: ['blood_sugar_steady', 'bp_heart_friendly', 'joint_care_arthritis'],
        safetyFlags: { healthConditionOrMedication: true },
        eligibleFoodIds: ['food_dal_cooked'],
        eligibleExerciseIds: ['ex_brisk_walk'],
      })
    );
    expect(olderDirectives.clinicalSafetyDirectives.join(' ')).toContain('Older adult');
    expect(olderDirectives.clinicalSafetyDirectives.join(' ')).toContain('Dairy / Milk');
    expect(olderDirectives.nutritionCalibrationDirectives.join(' ')).toContain('Blood-sugar');
    expect(olderDirectives.nutritionCalibrationDirectives.join(' ')).toContain('lower-sodium');

    const lifterDirectives = buildGinniPromptDirectives(
      buildPrivacyMinimizedCoachContext({
        primaryGoal: 'build_muscle',
        experience: 'intermediate',
        dietaryPattern: 'omnivore',
        allergens: [],
        equipment: ['full_gym'],
        ageYears: 28,
        strengthBenchmark: { dbBenchKg: 25, dbBenchReps: 12 },
        eligibleFoodIds: [],
        eligibleExerciseIds: ['ex_lat_pulldown'],
      })
    );
    expect(lifterDirectives.trainingCalibrationDirectives.join(' ')).toContain('25 kg');
    expect(lifterDirectives.trainingCalibrationDirectives.join(' ')).toContain('NEVER suggest light resistance-band');
  });

  it('never hijacks fat-loss planning questions as a recipe card and extracts structured app actions', () => {
    const prompt =
      'my mother is 42 years and she want to lose weight she is around 65 kg come around 55 to 60 plan a meal and workout plan';
    expect(buildMealIdeaFromPrompt(prompt, [])).toBeNull();

    const actions = extractDeterministicCoachActions(prompt);
    const updateAct = actions.find((a) => a.type === 'update_profile_goal');
    expect(updateAct).toBeDefined();
    expect(updateAct?.ageYears).toBe(42);
    expect(updateAct?.currentWeightKg).toBe(65);
    expect(updateAct?.goalWeightKg).toBe(57.5);
    expect(updateAct?.primaryGoal).toBe('lose_fat');
    expect(actions.some((a) => a.type === 'regenerate_meal_plan')).toBe(true);
    expect(actions.some((a) => a.type === 'regenerate_workout_plan')).toBe(true);
  });
});
