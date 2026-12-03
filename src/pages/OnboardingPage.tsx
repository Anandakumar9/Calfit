import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Check, Info, Leaf, ShieldAlert } from 'lucide-react';
import { BRAND } from '../config/brand';
import { useAuth } from '../context/AuthContext';
import {
  calculatePersonalisedTargets,
  cmToFtIn,
  ftInToCm,
  kgToLb,
  lbToKg,
} from '../engine/calculations';
import {
  onboardingFormSchema,
  targetConfirmationSchema,
  type OnboardingFormValues,
  type TargetConfirmationValues,
} from '../schemas/onboarding';
import {
  fetchUserBundle,
  loadOnboardingDraft,
  saveOnboardingAndTargets,
  saveOnboardingDraft,
} from '../services/profileService';
import { Button } from '../components/ui/Button';
import { Badge, Card } from '../components/ui/Card';
import { Field, inputBaseClass } from '../components/ui/Field';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { GinniOnboardingAssistant } from '../components/onboarding/GinniOnboardingAssistant';

const TOTAL_STEPS = 7;

const STEP_TITLES = [
  'Basic details',
  'Your main goal',
  'Activity & training routine',
  'Food preferences & allergies',
  'Sleep & stress rhythm',
  'Quick safety check',
  'Review & confirm targets',
];

const COMMON_ALLERGENS = [
  'Peanuts',
  'Tree nuts',
  'Dairy / Milk',
  'Eggs',
  'Soy',
  'Wheat / Gluten',
  'Fish',
  'Shellfish',
  'Sesame',
];

const EQUIPMENT_OPTIONS = [
  { id: 'bodyweight', label: 'Bodyweight only' },
  { id: 'dumbbells', label: 'Dumbbells' },
  { id: 'resistance_bands', label: 'Resistance bands' },
  { id: 'barbell_plates', label: 'Barbell & plates' },
  { id: 'bench', label: 'Weight bench' },
  { id: 'pullup_bar', label: 'Pull-up bar' },
  { id: 'full_gym', label: 'Full commercial gym' },
  { id: 'cardio_machine', label: 'Cardio equipment' },
];

const LIMITATION_OPTIONS = [
  { id: 'knee_discomfort', label: 'Knee discomfort' },
  { id: 'lower_back_sensitivity', label: 'Lower back sensitivity' },
  { id: 'shoulder_overhead_limit', label: 'Overhead shoulder limit' },
  { id: 'wrist_discomfort', label: 'Wrist discomfort' },
  { id: 'low_impact_only', label: 'Prefer low-impact / no jumping' },
];

const HEALTH_COMFORT_OPTIONS = [
  { id: 'blood_sugar_steady', label: 'Blood-sugar-steady whole foods & higher fiber' },
  { id: 'bp_heart_friendly', label: 'Heart & blood-pressure-friendly lower-sodium choices' },
  { id: 'joint_care_arthritis', label: 'Joint comfort / arthritis-friendly exercises' },
  { id: 'gentle_digestion', label: 'Gentle digestion / low-acid meals' },
  { id: 'longevity_balance_55plus', label: 'Healthy ageing & balance / stability focus' },
];

const DEFAULT_VALUES: OnboardingFormValues = {
  displayName: '',
  ageYears: 28,
  sexForFormula: 'prefer_not_to_say',
  preferredUnits: 'metric',
  heightCm: 170,
  currentWeightKg: 70,
  goalWeightKg: null,
  region: 'IN',
  primaryGoal: 'general_fitness',
  selectedGoals: ['general_fitness'],
  goalPace: 'moderate',
  activityLevel: 'moderate',
  typicalSteps: null,
  trainingExperience: 'beginner',
  trainingDaysPerWeek: 3,
  sessionDurationMinutes: 45,
  equipment: ['bodyweight'],
  movementLimitations: [],
  dbBenchPerHandKg: null,
  dbBenchReps: null,
  dietaryPattern: 'omnivore',
  allergens: [],
  customAllergens: '',
  dislikedFoods: '',
  cuisinePreferences: ['Indian', 'Mixed'],
  cookingAbility: 'basic',
  budgetTier: 'moderate',
  foodAvailability: 'home_cooked',
  mealCount: 3,
  averageSleepHours: 7,
  sleepQuality: 3,
  stressLevel: 'moderate',
  safetyFlags: {
    under18: false,
    pregnantOrBreastfeeding: false,
    medicalRestriction: false,
    eatingDisorderHistory: false,
    healthConditionOrMedication: false,
  },
  healthComfortTags: [],
};

export function OnboardingPage() {
  const { user, isDemo } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const headingRef = React.useRef<HTMLHeadingElement>(null);

  const [step, setStep] = React.useState(1);
  const [values, setValues] = React.useState<OnboardingFormValues>(DEFAULT_VALUES);
  const [stepError, setStepError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  // Editable target overrides on Step 7
  const [editableTargets, setEditableTargets] = React.useState<TargetConfirmationValues>({
    calorieTarget: 2000,
    proteinG: 120,
    carbsG: 230,
    fatG: 60,
    fibreG: 28,
    waterMl: 2200,
    sleepMinutes: 450,
  });

  // Load saved draft or existing profile
  React.useEffect(() => {
    if (!user) return;
    let active = true;
    const draft = loadOnboardingDraft(user.id);
    if (draft) {
      setValues((prev) => ({ ...prev, ...draft.values }));
      setStep(Math.min(TOTAL_STEPS, Math.max(1, draft.step)));
      return;
    }

    fetchUserBundle(user.id, isDemo)
      .then((bundle) => {
        if (!active || !bundle.profile) return;
        const p = bundle.profile;
        const pr = bundle.preferences;
        setValues((prev) => ({
          ...prev,
          displayName: p.displayName,
          ageYears: p.ageYears,
          sexForFormula: p.sexForFormula ?? 'prefer_not_to_say',
          preferredUnits: p.preferredUnits,
          heightCm: p.heightCm,
          currentWeightKg: p.currentWeightKg,
          goalWeightKg: p.goalWeightKg,
          region: p.region,
          primaryGoal: p.primaryGoal,
          selectedGoals: (pr?.privacyPreferences?.goals_list as OnboardingFormValues['selectedGoals']) ?? [
            p.primaryGoal,
          ],
          goalPace: p.goalPace,
          activityLevel: p.activityLevel,
          typicalSteps: p.typicalSteps,
          trainingExperience: p.trainingExperience,
          trainingDaysPerWeek: p.trainingDaysPerWeek,
          sessionDurationMinutes: p.sessionDurationMinutes,
          dietaryPattern: p.dietaryPattern,
          safetyFlags: {
            under18: Boolean(p.safetyFlags?.under18),
            pregnantOrBreastfeeding: Boolean(p.safetyFlags?.pregnantOrBreastfeeding),
            medicalRestriction: Boolean(p.safetyFlags?.medicalRestriction),
            eatingDisorderHistory: Boolean(p.safetyFlags?.eatingDisorderHistory),
            healthConditionOrMedication: Boolean(p.safetyFlags?.healthConditionOrMedication),
          },
          allergens: pr?.allergens ?? [],
          dislikedFoods: (pr?.dislikedFoods ?? []).join(', '),
          cuisinePreferences: pr?.cuisinePreferences ?? ['Indian', 'Mixed'],
          cookingAbility: pr?.cookingAbility ?? 'basic',
          budgetTier: pr?.budgetTier ?? 'moderate',
          foodAvailability: pr?.foodAvailability ?? 'home_cooked',
          mealCount: pr?.mealCount ?? 3,
          equipment: pr?.equipment ?? ['bodyweight'],
          movementLimitations: pr?.movementLimitations ?? [],
          dbBenchPerHandKg: pr?.privacyPreferences?.db_bench_kg ?? null,
          dbBenchReps: pr?.privacyPreferences?.db_bench_reps ?? null,
          healthComfortTags: pr?.privacyPreferences?.health_comfort_tags ?? [],
          averageSleepHours: pr?.sleepRoutine?.averageSleepHours ?? 7,
          sleepQuality: pr?.sleepRoutine?.sleepQuality ?? 3,
          stressLevel: (pr?.sleepRoutine?.stressLevel as 'low' | 'moderate' | 'high') ?? 'moderate',
        }));
      })
      .catch(() => {
        // Ignore initial fetch errors during onboarding
      });

    return () => {
      active = false;
    };
  }, [user, isDemo]);

  // Autosave draft whenever step or values change
  React.useEffect(() => {
    if (!user) return;
    saveOnboardingDraft(user.id, step, values);
  }, [user, step, values]);

  // Compute live calculation whenever reaching Step 7
  const calculated = React.useMemo(() => {
    try {
      return calculatePersonalisedTargets({
        ageYears: Number(values.ageYears) || 25,
        sexForFormula: values.sexForFormula,
        heightCm: Number(values.heightCm) || 170,
        weightKg: Number(values.currentWeightKg) || 70,
        goalWeightKg: values.goalWeightKg,
        primaryGoal: values.primaryGoal,
        goalPace: values.goalPace,
        activityLevel: values.activityLevel,
        safetyFlags: values.safetyFlags,
      });
    } catch {
      return null;
    }
  }, [values]);

  React.useEffect(() => {
    if (step === 7 && calculated) {
      setEditableTargets({
        calorieTarget: calculated.calorieTarget,
        proteinG: calculated.proteinG,
        carbsG: calculated.carbsG,
        fatG: calculated.fatG,
        fibreG: calculated.fibreG,
        waterMl: calculated.waterMl,
        sleepMinutes: Math.round(Math.min(10, Math.max(6, values.averageSleepHours)) * 60),
      });
    }
  }, [step, calculated, values.averageSleepHours]);

  function moveToStep(nextStep: number) {
    setStepError(null);
    setStep(nextStep);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  function handleNext(e: React.FormEvent) {
    e.preventDefault();
    setStepError(null);

    if (step === 1) {
      if (!values.ageYears || values.ageYears < 13 || values.ageYears > 120) {
        setStepError('Please enter a valid age in years.');
        return;
      }
      if (!values.heightCm || values.heightCm < 90 || values.heightCm > 250) {
        setStepError('Please enter a height between 90 cm and 250 cm.');
        return;
      }
      if (!values.currentWeightKg || values.currentWeightKg < 25 || values.currentWeightKg > 350) {
        setStepError('Please enter a weight between 25 kg and 350 kg.');
        return;
      }
    }

    if (step < TOTAL_STEPS) {
      moveToStep(step + 1);
    }
  }

  async function handleFinishAndSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !calculated) return;
    setStepError(null);

    const parsedForm = onboardingFormSchema.safeParse(values);
    if (!parsedForm.success) {
      setStepError(parsedForm.error.issues[0]?.message ?? 'Please review your details.');
      return;
    }

    const parsedTargets = targetConfirmationSchema.safeParse(editableTargets);
    if (!parsedTargets.success) {
      setStepError(parsedTargets.error.issues[0]?.message ?? 'Please check your target values.');
      return;
    }

    try {
      setSaving(true);
      const bundle = await saveOnboardingAndTargets({
        userId: user.id,
        isDemo,
        values: parsedForm.data,
        calculated,
        confirmedTargets: parsedTargets.data,
      });
      queryClient.setQueryData(['userBundle', user.id, isDemo], bundle);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setStepError(err instanceof Error ? err.message : 'Unable to save your profile right now.');
    } finally {
      setSaving(false);
    }
  }

  function toggleArrayValue(
    field: 'equipment' | 'movementLimitations' | 'allergens' | 'cuisinePreferences' | 'healthComfortTags',
    item: string
  ) {
    setValues((prev) => {
      const list = prev[field] ?? [];
      const next = list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
      return { ...prev, [field]: next };
    });
  }

  const isImperial = values.preferredUnits === 'imperial';
  const ftIn = cmToFtIn(values.heightCm || 170);

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)] px-4 py-6 sm:py-8">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 font-bold text-base">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
              <Leaf className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>{BRAND.name}</span>
          </div>
          <LanguageSelector compact />
        </div>

        {/* Ginni Voice-Guided Onboarding Assistant */}
        <GinniOnboardingAssistant
          step={step}
          values={values}
          onApplyPatch={(patch) => setValues((prev) => ({ ...prev, ...patch }))}
          onNextStep={() => {
            if (step < TOTAL_STEPS) moveToStep(step + 1);
          }}
        />

        {/* Progress Indicator */}
        <nav aria-label="Onboarding progress" className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
            <span>
              Step {step} of {TOTAL_STEPS}
            </span>
            <span>{STEP_TITLES[step - 1]}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
            <div
              className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
              style={{ width: `${Math.round((step / TOTAL_STEPS) * 100)}%` }}
            />
          </div>
        </nav>

        <Card className="p-6 sm:p-8">
          {stepError && (
            <div role="alert" className="mb-5 rounded-xl bg-[var(--danger-soft)] p-3.5 text-sm text-[var(--danger)]">
              {stepError}
            </div>
          )}

          {step < TOTAL_STEPS ? (
            <form onSubmit={handleNext} noValidate className="space-y-6">
              <div>
                <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none">
                  {STEP_TITLES[step - 1]}
                </h1>
              </div>

              {step === 1 && (
                <div className="space-y-4">
                  <Field
                    id="displayName"
                    label="Preferred name (optional)"
                    hint="Used only to greet you warmly inside the app."
                  >
                    <input
                      id="displayName"
                      type="text"
                      autoComplete="name"
                      value={values.displayName}
                      onChange={(e) => setValues((p) => ({ ...p, displayName: e.target.value }))}
                      className={inputBaseClass}
                      placeholder="Skip or enter your name"
                    />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      id="ageYears"
                      label="Age (years)"
                      hint="Calfit adult plans are designed for ages 18+."
                      required
                    >
                      <input
                        id="ageYears"
                        type="number"
                        inputMode="numeric"
                        min={13}
                        max={120}
                        required
                        value={values.ageYears}
                        onChange={(e) => setValues((p) => ({ ...p, ageYears: Number(e.target.value) }))}
                        className={inputBaseClass}
                      />
                    </Field>

                    <Field
                      id="region"
                      label="Country / region"
                      hint="Helps tailor units and familiar food staples."
                      required
                    >
                      <select
                        id="region"
                        value={values.region}
                        onChange={(e) => {
                          const reg = e.target.value;
                          setValues((p) => ({
                            ...p,
                            region: reg,
                            preferredUnits: reg === 'US' ? 'imperial' : 'metric',
                          }));
                        }}
                        className={inputBaseClass}
                      >
                        <option value="IN">India</option>
                        <option value="US">United States</option>
                        <option value="GB">United Kingdom</option>
                        <option value="CA">Canada</option>
                        <option value="AU">Australia</option>
                        <option value="SG">Singapore</option>
                        <option value="OTHER">Other region</option>
                      </select>
                    </Field>
                  </div>

                  {values.ageYears < 18 && (
                    <div className="rounded-xl bg-[var(--amber-soft)] p-4 text-sm text-[var(--amber)] flex gap-3">
                      <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">Youth safety notice</p>
                        <p className="mt-1">
                          Calfit does not generate calorie-deficit or adult body-composition plans for anyone under 18. You can still review general healthy habits with a parent or doctor.
                        </p>
                      </div>
                    </div>
                  )}

                  <fieldset className="space-y-2">
                    <legend className="text-sm font-medium text-[var(--text)]">
                      Preferred measurement units
                    </legend>
                    <div className="grid grid-cols-2 gap-2">
                      {(['metric', 'imperial'] as const).map((unit) => (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => setValues((p) => ({ ...p, preferredUnits: unit }))}
                          className={`min-h-[44px] rounded-xl border text-sm font-medium cursor-pointer ${
                            values.preferredUnits === unit
                              ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                              : 'border-[var(--border)] text-[var(--muted)]'
                          }`}
                        >
                          {unit === 'metric' ? 'Metric (kg / cm)' : 'Imperial (lb / ft·in)'}
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {!isImperial ? (
                      <Field id="heightCm" label="Height (cm)" required>
                        <input
                          id="heightCm"
                          type="number"
                          inputMode="decimal"
                          min={90}
                          max={250}
                          required
                          value={values.heightCm}
                          onChange={(e) => setValues((p) => ({ ...p, heightCm: Number(e.target.value) }))}
                          className={inputBaseClass}
                        />
                      </Field>
                    ) : (
                      <Field id="heightFt" label="Height (ft / in)" required>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            id="heightFt"
                            aria-label="Height feet"
                            type="number"
                            min={3}
                            max={8}
                            value={ftIn.feet}
                            onChange={(e) =>
                              setValues((p) => ({
                                ...p,
                                heightCm: ftInToCm(Number(e.target.value), ftIn.inches),
                              }))
                            }
                            className={inputBaseClass}
                          />
                          <input
                            aria-label="Height inches"
                            type="number"
                            min={0}
                            max={11}
                            value={ftIn.inches}
                            onChange={(e) =>
                              setValues((p) => ({
                                ...p,
                                heightCm: ftInToCm(ftIn.feet, Number(e.target.value)),
                              }))
                            }
                            className={inputBaseClass}
                          />
                        </div>
                      </Field>
                    )}

                    <Field
                      id="weightInput"
                      label={isImperial ? 'Current weight (lb)' : 'Current weight (kg)'}
                      required
                    >
                      <input
                        id="weightInput"
                        type="number"
                        step="0.1"
                        inputMode="decimal"
                        required
                        value={isImperial ? kgToLb(values.currentWeightKg) : values.currentWeightKg}
                        onChange={(e) => {
                          const num = Number(e.target.value);
                          setValues((p) => ({
                            ...p,
                            currentWeightKg: isImperial ? lbToKg(num) : num,
                          }));
                        }}
                        className={inputBaseClass}
                      />
                    </Field>
                  </div>

                  <Field
                    id="sexForFormula"
                    label="Optional input for energy-estimation equation"
                    hint="Only used if you want a sex-specific Mifflin–St Jeor BMR formula. We never infer gender identity, and skipping gives a safe broad range instead."
                  >
                    <select
                      id="sexForFormula"
                      value={values.sexForFormula}
                      onChange={(e) =>
                        setValues((p) => ({
                          ...p,
                          sexForFormula: e.target.value as OnboardingFormValues['sexForFormula'],
                        }))
                      }
                      className={inputBaseClass}
                    >
                      <option value="prefer_not_to_say">Prefer not to say (use broad estimate range)</option>
                      <option value="female">Female formula constant (-161)</option>
                      <option value="male">Male formula constant (+5)</option>
                    </select>
                  </Field>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <fieldset className="space-y-2.5">
                    <legend className="text-sm font-medium text-[var(--text)]">
                      Choose one or more goals (e.g., Lose fat + Build muscle together)
                    </legend>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {[
                        { id: 'lose_fat', title: 'Lose fat gradually', desc: 'Modest 10–15% deficit with muscle support' },
                        { id: 'build_muscle', title: 'Build muscle', desc: 'Strength focus + optimal protein intake' },
                        { id: 'recomposition', title: 'Body recomposition', desc: 'Lose fat & gain lean muscle at once' },
                        { id: 'general_fitness', title: 'Improve general fitness', desc: 'Balanced energy, hydration, and movement' },
                        { id: 'maintain', title: 'Maintain current weight', desc: 'Consistent nutrition & steady habits' },
                        { id: 'strength_endurance', title: 'Strength or endurance', desc: 'Fuel performance and recovery well' },
                      ].map((g) => {
                        const goals = values.selectedGoals ?? [values.primaryGoal];
                        const selected = goals.includes(g.id as OnboardingFormValues['primaryGoal']);
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() =>
                              setValues((p) => {
                                const current = p.selectedGoals ?? [p.primaryGoal];
                                const targetId = g.id as OnboardingFormValues['primaryGoal'];
                                const nextList = current.includes(targetId)
                                  ? current.length > 1
                                    ? current.filter((x) => x !== targetId)
                                    : current
                                  : [...current, targetId];
                                // If both lose_fat & build_muscle are picked, automatically compute as recomposition!
                                const resolvedPrimary: OnboardingFormValues['primaryGoal'] =
                                  nextList.includes('lose_fat') && nextList.includes('build_muscle')
                                    ? 'recomposition'
                                    : nextList[0];
                                return {
                                  ...p,
                                  selectedGoals: nextList,
                                  primaryGoal: resolvedPrimary,
                                };
                              })
                            }
                            className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                              selected
                                ? 'border-[var(--primary)] bg-[var(--primary-soft)]'
                                : 'border-[var(--border)] hover:bg-[var(--surface-subtle)]'
                            }`}
                          >
                            <div className="font-semibold text-sm">{g.title}</div>
                            <div className="text-xs text-[var(--muted)] mt-0.5">{g.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                    {(values.selectedGoals ?? []).includes('lose_fat') &&
                      (values.selectedGoals ?? []).includes('build_muscle') && (
                        <p className="text-xs font-medium text-[var(--primary)]">
                          Combined goal detected: Calfit will tune your plan for Body Recomposition (high protein + steady fat loss & strength).
                        </p>
                      )}
                  </fieldset>

                  {(values.primaryGoal === 'lose_fat' || values.primaryGoal === 'build_muscle') && (
                    <fieldset className="space-y-2">
                      <legend className="text-sm font-medium text-[var(--text)]">
                        Preferred pace (conservative & sustainable only)
                      </legend>
                      <p className="text-xs text-[var(--muted)]">
                        Aggressive crash targets are intentionally disabled for safety.
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'gentle', label: 'Gentle' },
                          { id: 'moderate', label: 'Moderate' },
                          { id: 'steady', label: 'Steady' },
                        ].map((pace) => (
                          <button
                            key={pace.id}
                            type="button"
                            onClick={() =>
                              setValues((p) => ({
                                ...p,
                                goalPace: pace.id as OnboardingFormValues['goalPace'],
                              }))
                            }
                            className={`min-h-[44px] rounded-xl border text-sm font-medium cursor-pointer ${
                              values.goalPace === pace.id
                                ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                                : 'border-[var(--border)] text-[var(--muted)]'
                            }`}
                          >
                            {pace.label}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <Field
                    id="activityLevel"
                    label="Daily non-workout activity"
                    hint="Rough average across your work and daily movement."
                  >
                    <select
                      id="activityLevel"
                      value={values.activityLevel}
                      onChange={(e) =>
                        setValues((p) => ({
                          ...p,
                          activityLevel: e.target.value as OnboardingFormValues['activityLevel'],
                        }))
                      }
                      className={inputBaseClass}
                    >
                      <option value="mostly_sitting">Mostly sitting (desk job, low walking)</option>
                      <option value="light">Lightly active (some walking or chores)</option>
                      <option value="moderate">Moderately active (regular movement/training)</option>
                      <option value="high">Very active (active job + regular workouts)</option>
                      <option value="very_high">Extra active (heavy physical work + training)</option>
                    </select>
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field id="trainingExperience" label="Experience">
                      <select
                        id="trainingExperience"
                        value={values.trainingExperience}
                        onChange={(e) =>
                          setValues((p) => ({
                            ...p,
                            trainingExperience: e.target.value as OnboardingFormValues['trainingExperience'],
                          }))
                        }
                        className={inputBaseClass}
                      >
                        <option value="beginner">Beginner</option>
                        <option value="returning">Returning</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                      </select>
                    </Field>

                    <Field id="trainingDays" label="Days / week">
                      <input
                        id="trainingDays"
                        type="number"
                        min={0}
                        max={7}
                        value={values.trainingDaysPerWeek}
                        onChange={(e) =>
                          setValues((p) => ({ ...p, trainingDaysPerWeek: Number(e.target.value) }))
                        }
                        className={inputBaseClass}
                      />
                    </Field>

                    <Field id="sessionLength" label="Minutes / session">
                      <select
                        id="sessionLength"
                        value={values.sessionDurationMinutes}
                        onChange={(e) =>
                          setValues((p) => ({
                            ...p,
                            sessionDurationMinutes: Number(e.target.value),
                          }))
                        }
                        className={inputBaseClass}
                      >
                        <option value={20}>20 min</option>
                        <option value={30}>30 min</option>
                        <option value={45}>45 min</option>
                        <option value={60}>60 min</option>
                        <option value={90}>90 min</option>
                      </select>
                    </Field>
                  </div>

                  <fieldset className="space-y-2">
                    <legend className="text-sm font-medium">Available equipment</legend>
                    <div className="flex flex-wrap gap-2">
                      {EQUIPMENT_OPTIONS.map((eq) => {
                        const active = values.equipment.includes(eq.id);
                        return (
                          <button
                            key={eq.id}
                            type="button"
                            onClick={() => toggleArrayValue('equipment', eq.id)}
                            className={`min-h-[40px] rounded-full border px-3.5 text-xs font-medium cursor-pointer ${
                              active
                                ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                                : 'border-[var(--border)] text-[var(--muted)]'
                            }`}
                          >
                            {eq.label}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  {(values.trainingExperience === 'intermediate' ||
                    values.trainingExperience === 'advanced') && (
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 space-y-3">
                      <div>
                        <p className="text-sm font-medium">
                          Optional strength benchmark (for starting weights)
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          Share one comfortable lift—like dumbbell chest press (kg per hand & reps)—so Calfit and Ginni calibrate your starting weights accurately.
                        </p>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field id="dbBenchKg" label="Dumbbell press (kg per hand)">
                          <input
                            id="dbBenchKg"
                            type="number"
                            step="0.5"
                            min={1}
                            max={150}
                            placeholder="e.g., 25"
                            value={values.dbBenchPerHandKg ?? ''}
                            onChange={(e) =>
                              setValues((p) => ({
                                ...p,
                                dbBenchPerHandKg: e.target.value ? Number(e.target.value) : null,
                              }))
                            }
                            className={inputBaseClass}
                          />
                        </Field>
                        <Field id="dbBenchReps" label="Comfortable reps">
                          <input
                            id="dbBenchReps"
                            type="number"
                            min={1}
                            max={50}
                            placeholder="e.g., 12"
                            value={values.dbBenchReps ?? ''}
                            onChange={(e) =>
                              setValues((p) => ({
                                ...p,
                                dbBenchReps: e.target.value ? Number(e.target.value) : null,
                              }))
                            }
                            className={inputBaseClass}
                          />
                        </Field>
                      </div>
                    </div>
                  )}

                  <fieldset className="space-y-2">
                    <legend className="text-sm font-medium">
                      Movements to avoid or keep gentle (optional)
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {LIMITATION_OPTIONS.map((lim) => {
                        const active = values.movementLimitations.includes(lim.id);
                        return (
                          <button
                            key={lim.id}
                            type="button"
                            onClick={() => toggleArrayValue('movementLimitations', lim.id)}
                            className={`min-h-[40px] rounded-full border px-3.5 text-xs font-medium cursor-pointer ${
                              active
                                ? 'border-[var(--amber)] bg-[var(--amber-soft)] text-[var(--amber)]'
                                : 'border-[var(--border)] text-[var(--muted)]'
                            }`}
                          >
                            {lim.label}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field id="dietaryPattern" label="Dietary pattern">
                      <select
                        id="dietaryPattern"
                        value={values.dietaryPattern}
                        onChange={(e) =>
                          setValues((p) => ({
                            ...p,
                            dietaryPattern: e.target.value as OnboardingFormValues['dietaryPattern'],
                          }))
                        }
                        className={inputBaseClass}
                      >
                        <option value="omnivore">Non-Veg (Chicken, Fish, Eggs & Veg)</option>
                        <option value="vegetarian">Vegetarian / Lacto-Veg (Dairy OK)</option>
                        <option value="eggetarian">Eggetarian (Veg + Eggs)</option>
                        <option value="pescatarian">Pescatarian (Veg + Fish / Seafood)</option>
                        <option value="vegan">Vegan (100% Plant-Only, No Dairy)</option>
                        <option value="other">Other</option>
                      </select>
                    </Field>

                    <Field id="foodAvailability" label="Typical food setup">
                      <select
                        id="foodAvailability"
                        value={values.foodAvailability}
                        onChange={(e) =>
                          setValues((p) => ({
                            ...p,
                            foodAvailability: e.target.value as OnboardingFormValues['foodAvailability'],
                          }))
                        }
                        className={inputBaseClass}
                      >
                        <option value="home_cooked">Home-cooked</option>
                        <option value="mixed">Mixed (home + eating out)</option>
                        <option value="office">Office / canteen</option>
                        <option value="hostel">Hostel / dorm</option>
                        <option value="restaurant">Mostly restaurant / delivery</option>
                      </select>
                    </Field>
                  </div>

                  <fieldset className="space-y-2">
                    <legend className="text-sm font-medium">
                      Food allergies & intolerances (hard exclusions)
                    </legend>
                    <p className="text-xs text-[var(--muted)]">
                      Selected allergens are strictly excluded from meal suggestions.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {COMMON_ALLERGENS.map((alg) => {
                        const active = values.allergens.includes(alg);
                        return (
                          <button
                            key={alg}
                            type="button"
                            onClick={() => toggleArrayValue('allergens', alg)}
                            className={`min-h-[40px] rounded-full border px-3.5 text-xs font-medium cursor-pointer ${
                              active
                                ? 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]'
                                : 'border-[var(--border)] text-[var(--muted)]'
                            }`}
                          >
                            {alg}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      id="customAllergens"
                      label="Other allergies (comma-separated, optional)"
                    >
                      <input
                        id="customAllergens"
                        type="text"
                        value={values.customAllergens}
                        onChange={(e) =>
                          setValues((p) => ({ ...p, customAllergens: e.target.value }))
                        }
                        className={inputBaseClass}
                        placeholder="e.g., mustard, chickpea"
                      />
                    </Field>

                    <Field
                      id="dislikedFoods"
                      label="Foods disliked / avoided (optional)"
                    >
                      <input
                        id="dislikedFoods"
                        type="text"
                        value={values.dislikedFoods}
                        onChange={(e) =>
                          setValues((p) => ({ ...p, dislikedFoods: e.target.value }))
                        }
                        className={inputBaseClass}
                        placeholder="e.g., brinjal, mushrooms"
                      />
                    </Field>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-5">
                  <p className="text-sm text-[var(--muted)]">
                    Sleep and stress are optional context so Calfit avoids pushing intense plans when you are stretched thin. Never used for advertising.
                  </p>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field id="sleepHours" label="Typical sleep duration (hours)">
                      <input
                        id="sleepHours"
                        type="number"
                        step="0.5"
                        min={3}
                        max={14}
                        value={values.averageSleepHours}
                        onChange={(e) =>
                          setValues((p) => ({ ...p, averageSleepHours: Number(e.target.value) }))
                        }
                        className={inputBaseClass}
                      />
                    </Field>

                    <Field id="stressLevel" label="Typical stress level (optional)">
                      <select
                        id="stressLevel"
                        value={values.stressLevel}
                        onChange={(e) =>
                          setValues((p) => ({
                            ...p,
                            stressLevel: e.target.value as 'low' | 'moderate' | 'high',
                          }))
                        }
                        className={inputBaseClass}
                      >
                        <option value="low">Low</option>
                        <option value="moderate">Moderate</option>
                        <option value="high">High</option>
                      </select>
                    </Field>
                  </div>
                </div>
              )}

              {step === 6 && (
                <div className="space-y-4">
                  <p className="text-sm text-[var(--muted)]">
                    Please let us know if any of these apply so Calfit keeps your targets conservative and safe. We do not ask for or store diagnoses.
                  </p>

                  {[
                    {
                      key: 'pregnantOrBreastfeeding' as const,
                      label: 'Currently pregnant, breastfeeding, or trying to conceive',
                    },
                    {
                      key: 'medicalRestriction' as const,
                      label: 'Advised by a clinician to follow a specific diet or exercise restriction',
                    },
                    {
                      key: 'eatingDisorderHistory' as const,
                      label: 'History of an eating disorder (will disable deficits and let you hide calorie/weight numbers)',
                    },
                    {
                      key: 'healthConditionOrMedication' as const,
                      label: 'Health condition or medication affecting diet, hydration, or heart rate',
                    },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-start gap-3 rounded-xl border border-[var(--border)] p-3.5 cursor-pointer hover:bg-[var(--surface-subtle)]"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(values.safetyFlags[item.key])}
                        onChange={(e) =>
                          setValues((p) => ({
                            ...p,
                            safetyFlags: { ...p.safetyFlags, [item.key]: e.target.checked },
                          }))
                        }
                        className="mt-1 h-4.5 w-4.5 rounded"
                      />
                      <span className="text-sm leading-relaxed">{item.label}</span>
                    </label>
                  ))}

                  <fieldset className="space-y-2 pt-2">
                    <legend className="text-sm font-medium">
                      Health comfort & longevity priorities (optional — guides Ginni & meal/exercise picks)
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {HEALTH_COMFORT_OPTIONS.map((tag) => {
                        const active = (values.healthComfortTags ?? []).includes(tag.id);
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            onClick={() => toggleArrayValue('healthComfortTags', tag.id)}
                            className={`min-h-[38px] rounded-full border px-3.5 text-xs font-medium cursor-pointer text-left ${
                              active
                                ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                                : 'border-[var(--border)] text-[var(--muted)]'
                            }`}
                          >
                            {tag.label}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
                {step > 1 ? (
                  <Button variant="secondary" onClick={() => moveToStep(step - 1)}>
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Back
                  </Button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  {step === 5 && (
                    <Button variant="ghost" onClick={() => moveToStep(step + 1)}>
                      Skip for now
                    </Button>
                  )}
                  <Button type="submit">
                    Next
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleFinishAndSave} noValidate className="space-y-6">
              <div>
                <Badge tone="primary">Transparent Estimates</Badge>
                <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold mt-2 outline-none">
                  Review & confirm your starting targets
                </h1>
                <p className="text-sm text-[var(--muted)] mt-1">
                  Every number below is an estimate derived from your inputs. You can edit any target before saving.
                </p>
              </div>

              {calculated && (
                <>
                  {calculated.safetyNotices.length > 0 && (
                    <div className="rounded-xl bg-[var(--amber-soft)] p-4 space-y-2 text-sm text-[var(--amber)]">
                      <div className="font-semibold flex items-center gap-2">
                        <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Important safety notes</span>
                      </div>
                      <ul className="list-disc pl-5 space-y-1">
                        {calculated.safetyNotices.map((n, i) => (
                          <li key={i}>{n}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-[var(--surface-subtle)] p-3.5">
                      <div className="text-xs text-[var(--muted)]">BMI screening</div>
                      <div className="text-lg font-bold tabular-nums mt-0.5">{calculated.bmi}</div>
                      <div className="text-[11px] text-[var(--muted)] mt-1">Population screening only</div>
                    </div>
                    <div className="rounded-xl bg-[var(--surface-subtle)] p-3.5">
                      <div className="text-xs text-[var(--muted)]">Estimated BMR</div>
                      <div className="text-lg font-bold tabular-nums mt-0.5">
                        {calculated.bmrKcal !== null
                          ? `${calculated.bmrKcal} kcal`
                          : `${calculated.bmrRangeLow}–${calculated.bmrRangeHigh}`}
                      </div>
                      <div className="text-[11px] text-[var(--muted)] mt-1">Mifflin–St Jeor estimate</div>
                    </div>
                    <div className="rounded-xl bg-[var(--surface-subtle)] p-3.5">
                      <div className="text-xs text-[var(--muted)]">Estimated TDEE</div>
                      <div className="text-lg font-bold tabular-nums mt-0.5">
                        {calculated.tdeeKcal !== null
                          ? `${calculated.tdeeKcal} kcal`
                          : `${calculated.tdeeRangeLow}–${calculated.tdeeRangeHigh}`}
                      </div>
                      <div className="text-[11px] text-[var(--muted)] mt-1">Rough daily expenditure</div>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field id="confirm-cal" label="Daily calorie target (kcal)" hint="Minimum adult floor: 1,200 kcal">
                      <input
                        id="confirm-cal"
                        type="number"
                        min={1200}
                        max={6000}
                        value={editableTargets.calorieTarget}
                        onChange={(e) =>
                          setEditableTargets((p) => ({ ...p, calorieTarget: Number(e.target.value) }))
                        }
                        className={`${inputBaseClass} tabular-nums`}
                      />
                    </Field>
                    <Field id="confirm-pro" label="Protein target (g)">
                      <input
                        id="confirm-pro"
                        type="number"
                        min={20}
                        max={400}
                        value={editableTargets.proteinG}
                        onChange={(e) =>
                          setEditableTargets((p) => ({ ...p, proteinG: Number(e.target.value) }))
                        }
                        className={`${inputBaseClass} tabular-nums`}
                      />
                    </Field>
                    <Field id="confirm-carbs" label="Carbohydrates (g)">
                      <input
                        id="confirm-carbs"
                        type="number"
                        min={20}
                        max={900}
                        value={editableTargets.carbsG}
                        onChange={(e) =>
                          setEditableTargets((p) => ({ ...p, carbsG: Number(e.target.value) }))
                        }
                        className={`${inputBaseClass} tabular-nums`}
                      />
                    </Field>
                    <Field id="confirm-fat" label="Dietary fat (g)">
                      <input
                        id="confirm-fat"
                        type="number"
                        min={20}
                        max={300}
                        value={editableTargets.fatG}
                        onChange={(e) =>
                          setEditableTargets((p) => ({ ...p, fatG: Number(e.target.value) }))
                        }
                        className={`${inputBaseClass} tabular-nums`}
                      />
                    </Field>
                    <Field id="confirm-water" label="Water baseline (ml)">
                      <input
                        id="confirm-water"
                        type="number"
                        min={1000}
                        max={5000}
                        step={50}
                        value={editableTargets.waterMl}
                        onChange={(e) =>
                          setEditableTargets((p) => ({ ...p, waterMl: Number(e.target.value) }))
                        }
                        className={`${inputBaseClass} tabular-nums`}
                      />
                    </Field>
                    <Field id="confirm-sleep" label="Sleep goal (minutes)">
                      <input
                        id="confirm-sleep"
                        type="number"
                        min={240}
                        max={720}
                        step={15}
                        value={editableTargets.sleepMinutes}
                        onChange={(e) =>
                          setEditableTargets((p) => ({ ...p, sleepMinutes: Number(e.target.value) }))
                        }
                        className={`${inputBaseClass} tabular-nums`}
                      />
                    </Field>
                  </div>

                  <div className="rounded-xl border border-[var(--border)] p-4 space-y-2 text-xs text-[var(--muted)]">
                    <div className="font-semibold text-[var(--text)] flex items-center gap-1.5">
                      <Info className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
                      <span>Assumptions used</span>
                    </div>
                    <ul className="list-disc pl-4 space-y-1">
                      {calculated.assumptions.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                </>
              )}

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
                <Button variant="secondary" onClick={() => moveToStep(6)}>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back
                </Button>
                <Button type="submit" loading={saving}>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Confirm & save targets
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
