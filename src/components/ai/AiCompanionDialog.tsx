import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  MessageSquareText,
  Mic,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FOOD_CATALOG } from '../../data/foods';
import { filterSafeFoods, generateSevenDayMealPlan, parseNaturalMealText } from '../../engine/nutrition';
import { filterEligibleExercises } from '../../engine/exerciseEligibility';
import { generateWeeklyWorkoutPlan } from '../../engine/workoutPlanner';
import { calculatePersonalisedTargets } from '../../engine/calculations';
import {
  buildDeterministicCoachResponse,
  buildPrivacyMinimizedCoachContext,
  extractDeterministicCoachActions,
  validateAndSanitizeAiResponse,
} from '../../engine/aiCoach';
import type { AiAction } from '../../schemas/aiCoach';
import { buildMealIdeaFromPrompt, type IngredientRecipeIdea } from '../../engine/mealIdeas';
import { getLocalDateKey } from '../../engine/trackers';
import { sanitizePlainText } from '../../utils/sanitize';
import { startWhisperCapture, type WhisperSession } from '../../utils/whisperRecorder';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  fetchUserBundle,
  saveOnboardingAndTargets,
  updatePrivacyToggles,
} from '../../services/profileService';
import { addWaterLog, fetchTrackerBundle } from '../../services/trackerService';
import { addMealLog, fetchFoodBundle, saveMealPlan } from '../../services/foodService';
import { fetchWorkoutBundle, saveWorkoutPlan } from '../../services/workoutService';
import { GinniOceanOrb } from './GinniOceanOrb';
import { NativeDialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Card';
import { inputBaseClass } from '../ui/Field';

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  recipeIdea?: IngredientRecipeIdea | null;
  safetyNotes?: string[];
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type VoiceStageState = 'idle' | 'listening' | 'thinking' | 'speaking';

export function AiCompanionDialog({
  open,
  onClose,
  initialMode = 'chat',
}: {
  open: boolean;
  onClose: () => void;
  initialMode?: 'chat' | 'camera';
}) {
  const { user, isDemo } = useAuth();
  const { language, languageOption, copy } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const cameraInputRef = React.useRef<HTMLInputElement>(null);
  const activeAudioRef = React.useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = React.useRef<string | null>(null);
  const recognitionRef = React.useRef<SpeechRecognitionInstance | null>(null);
  const whisperSessionRef = React.useRef<WhisperSession | null>(null);
  const speechTokenRef = React.useRef(0);
  const dialogOpenRef = React.useRef(open);
  dialogOpenRef.current = open;

  const { data: bundle } = useQuery({
    queryKey: ['userBundle', user?.id, isDemo],
    queryFn: () => fetchUserBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });
  const { data: trackers } = useQuery({
    queryKey: ['trackerBundle', user?.id, isDemo],
    queryFn: () => fetchTrackerBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });
  const { data: foodBundle } = useQuery({
    queryKey: ['foodBundle', user?.id, isDemo],
    queryFn: () => fetchFoodBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });
  const { data: workoutBundle } = useQuery({
    queryKey: ['workoutBundle', user?.id, isDemo],
    queryFn: () => fetchWorkoutBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const displayName = bundle?.profile?.displayName || 'Friend';
  const declaredAllergens = bundle?.preferences?.allergens ?? [];
  const savedVoiceEnabled = bundle?.preferences?.privacyPreferences?.ai_voice_enabled !== false;

  const greetingText = `${copy.ginniGreetingPrefix} ${displayName}, what's going on? How are you? I'm Ginni—ask me anything about your workouts, starting weights, meals, vitamins, or health goals.`;

  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [inputText, setInputText] = React.useState('');
  const [voiceState, setVoiceState] = React.useState<VoiceStageState>('idle');
  const [liveHandsFree, setLiveHandsFree] = React.useState(true);
  const [showTranscript, setShowTranscript] = React.useState(false);
  const [voiceNotice, setVoiceNotice] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [loggedFeedback, setLoggedFeedback] = React.useState<string | null>(null);

  function stopSpeaking() {
    speechTokenRef.current += 1;
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.onended = null;
        activeAudioRef.current.onerror = null;
        activeAudioRef.current.pause();
        activeAudioRef.current.currentTime = 0;
      } catch {
        // Ignore audio stop errors
      }
      activeAudioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    setVoiceState((s) => (s === 'speaking' ? 'idle' : s));
  }

  async function speakText(text: string, allowed: boolean, autoResumeListen = false) {
    if (!allowed || typeof window === 'undefined') return;
    stopSpeaking();
    const myToken = speechTokenRef.current;
    setVoiceState('speaking');

    const handleFinish = () => {
      if (speechTokenRef.current !== myToken) return;
      setVoiceState('idle');
      if (autoResumeListen && liveHandsFree && savedVoiceEnabled && dialogOpenRef.current) {
        window.setTimeout(() => {
          if (dialogOpenRef.current && speechTokenRef.current === myToken) {
            void startVoiceInput();
          }
        }, 280);
      }
    };

    // For English, try Cloudflare Workers AI natural voice (Deepgram Aura-2) first when online
    if (
      language === 'en' &&
      typeof Audio !== 'undefined' &&
      typeof URL.createObjectURL === 'function' &&
      navigator.onLine !== false
    ) {
      try {
        const res = await fetch('/api/voice/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: text.slice(0, 580) }),
        });
        if (speechTokenRef.current !== myToken) return;
        if (res.ok && res.status === 200) {
          const blob = await res.blob();
          if (speechTokenRef.current !== myToken) return;
          if (blob.size > 200) {
            const url = URL.createObjectURL(blob);
            audioUrlRef.current = url;
            const audio = new Audio(url);
            activeAudioRef.current = audio;
            audio.onended = handleFinish;
            audio.onerror = handleFinish;
            await audio.play();
            return;
          }
        }
      } catch {
        // Fall through cleanly to browser Web Speech fallback
      }
    }

    // Multilingual or offline fallback via browser Web Speech
    if ('speechSynthesis' in window && speechTokenRef.current === myToken) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = languageOption.speechLocale;
        utter.rate = 1;
        utter.onend = handleFinish;
        utter.onerror = handleFinish;
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Ignore synthesis unavailability
      }
    }
    setVoiceState('idle');
  }

  // Greet when opened and speak only if AI Voice is enabled
  React.useEffect(() => {
    if (open) {
      setMessages([{ id: 'greeting', role: 'assistant', text: greetingText }]);
      setLoggedFeedback(null);
      setVoiceNotice(null);
      setShowTranscript(false);
      if (savedVoiceEnabled && initialMode !== 'camera') {
        void speakText(greetingText, true, false);
      } else {
        setVoiceState('idle');
      }
      if (initialMode === 'camera') {
        setShowTranscript(true);
        setTimeout(() => cameraInputRef.current?.click(), 120);
      }
    } else {
      stopSpeaking();
      whisperSessionRef.current?.cancel();
      whisperSessionRef.current = null;
      recognitionRef.current?.stop();
      setVoiceState('idle');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, greetingText, initialMode]);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );

  async function toggleVoiceSetting() {
    if (!user) return;
    const nextVal = !savedVoiceEnabled;
    if (!nextVal) {
      stopSpeaking();
      if (voiceState === 'listening') {
        recognitionRef.current?.stop();
        setVoiceState('idle');
      }
    }
    const prevPrefs = bundle?.preferences?.privacyPreferences ?? {
      weight_tracking_enabled: true,
      calorie_tracking_enabled: true,
    };
    await updatePrivacyToggles({
      userId: user.id,
      isDemo,
      privacyPreferences: {
        ...prevPrefs,
        ai_voice_enabled: nextVal,
      },
    });
    await queryClient.invalidateQueries({ queryKey: ['userBundle', user.id, isDemo] });
  }

  async function startVoiceInput() {
    setVoiceNotice(null);
    if (!savedVoiceEnabled) {
      setVoiceNotice('Voice assistant is currently turned off. Turn Voice ON above or type below.');
      return;
    }

    // Barge-in: cleanly stop Ginni's speaking audio immediately before listening
    if (voiceState === 'speaking') {
      stopSpeaking();
    }

    if (voiceState === 'listening') {
      if (whisperSessionRef.current) {
        whisperSessionRef.current.stop();
        return;
      }
      recognitionRef.current?.stop();
      setVoiceState('idle');
      return;
    }

    // 1. Prefer Wispr-Flow-style Whisper transcription (/api/voice/transcribe) with silence auto-stop
    const whisper = startWhisperCapture(language);
    if (whisper) {
      whisperSessionRef.current = whisper;
      setVoiceState('listening');
      const result = await whisper.promise;
      whisperSessionRef.current = null;
      if ('cancelled' in result) {
        setVoiceState('idle');
        return;
      }
      if ('text' in result && result.text) {
        setInputText(result.text);
        await submitPrompt(result.text, true);
        return;
      }
      // Fall through seamlessly to browser SpeechRecognition if Whisper unavailable
    }

    if (!speechSupported) {
      setVoiceState('idle');
      setVoiceNotice('Microphone dictation is unavailable here—please type your question below.');
      setShowTranscript(true);
      return;
    }

    const Win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Rec = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!Rec) return;

    const rec = new Rec();
    rec.lang = languageOption.speechLocale;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      if (transcript.trim()) {
        setInputText(transcript);
        void submitPrompt(transcript, true);
      }
    };
    rec.onerror = () => {
      setVoiceState('idle');
      setVoiceNotice('Could not hear clearly or mic permission denied. Try tapping the orb again or type below.');
    };
    rec.onend = () => {
      setVoiceState((s) => (s === 'listening' ? 'idle' : s));
    };

    recognitionRef.current = rec;
    setVoiceState('listening');
    rec.start();
  }

  async function executeGinniActions(rawActions: AiAction[]): Promise<string[]> {
    if (!user || !bundle?.profile || rawActions.length === 0) return [];
    const appliedNotes: string[] = [];
    let currentBundle = bundle;

    for (const act of rawActions) {
      try {
        if (act.type === 'update_profile_goal') {
          const p = currentBundle.profile!;
          const pref = currentBundle.preferences;
          const nextAge = act.ageYears ?? p.ageYears;
          const nextWeight = act.currentWeightKg ?? p.currentWeightKg;
          const nextGoalWeight = act.goalWeightKg ?? p.goalWeightKg;
          const nextGoal = act.primaryGoal ?? p.primaryGoal;
          const nextDiet = act.dietaryPattern ?? p.dietaryPattern;

          const computed = calculatePersonalisedTargets({
            ageYears: nextAge,
            sexForFormula: p.sexForFormula,
            heightCm: p.heightCm,
            weightKg: nextWeight,
            primaryGoal: nextGoal,
            goalPace: p.goalPace,
            activityLevel: p.activityLevel,
          });

          await saveOnboardingAndTargets({
            userId: user.id,
            isDemo,
            values: {
              displayName: p.displayName ?? '',
              ageYears: nextAge,
              sexForFormula: p.sexForFormula ?? 'prefer_not_to_say',
              preferredUnits: p.preferredUnits,
              heightCm: p.heightCm,
              currentWeightKg: nextWeight,
              goalWeightKg: nextGoalWeight,
              region: p.region,
              primaryGoal: nextGoal,
              selectedGoals: act.primaryGoal
                ? [nextGoal]
                : ((pref?.privacyPreferences?.goals_list as Array<typeof nextGoal> | undefined) ?? [
                    nextGoal,
                  ]),
              goalPace: p.goalPace,
              activityLevel: p.activityLevel,
              typicalSteps: p.typicalSteps,
              trainingExperience: p.trainingExperience,
              trainingDaysPerWeek: p.trainingDaysPerWeek,
              sessionDurationMinutes: p.sessionDurationMinutes,
              equipment: pref?.equipment ?? ['bodyweight'],
              movementLimitations: pref?.movementLimitations ?? [],
              dbBenchPerHandKg: pref?.privacyPreferences?.db_bench_kg ?? null,
              dbBenchReps: pref?.privacyPreferences?.db_bench_reps ?? null,
              dietaryPattern: nextDiet,
              allergens: pref?.allergens ?? [],
              customAllergens: '',
              dislikedFoods: (pref?.dislikedFoods ?? []).join(', '),
              cuisinePreferences: pref?.cuisinePreferences ?? ['Indian', 'Mixed'],
              cookingAbility: pref?.cookingAbility ?? 'basic',
              budgetTier: pref?.budgetTier ?? 'moderate',
              foodAvailability: pref?.foodAvailability ?? 'home_cooked',
              mealCount: pref?.mealCount ?? 3,
              averageSleepHours: pref?.sleepRoutine?.averageSleepHours ?? 7,
              sleepQuality: pref?.sleepRoutine?.sleepQuality ?? 3,
              stressLevel:
                (pref?.sleepRoutine?.stressLevel as 'low' | 'moderate' | 'high') ?? 'moderate',
              healthComfortTags: pref?.privacyPreferences?.health_comfort_tags ?? [],
              safetyFlags: p.safetyFlags,
            },
            calculated: computed,
            confirmedTargets: {
              calorieTarget: computed.calorieTarget,
              proteinG: computed.proteinG,
              carbsG: computed.carbsG,
              fatG: computed.fatG,
              fibreG: computed.fibreG,
              waterMl: computed.waterMl,
              sleepMinutes: computed.sleepMinutes,
            },
          });

          currentBundle = await fetchUserBundle(user.id, isDemo);
          await queryClient.invalidateQueries({ queryKey: ['userBundle', user.id, isDemo] });
          appliedNotes.push(
            `Updated targets (${nextAge} yrs, ${nextWeight} kg${nextGoalWeight ? ` -> ${nextGoalWeight} kg` : ''}, ~${computed.calorieTarget} kcal/day)`
          );
        } else if (act.type === 'regenerate_meal_plan') {
          const p = currentBundle.profile!;
          const pref = currentBundle.preferences;
          const planData = generateSevenDayMealPlan({
            filter: {
              dietaryPattern: p.dietaryPattern,
              allergens: pref?.allergens ?? [],
              dislikedFoods: pref?.dislikedFoods ?? [],
            },
            calorieTarget: currentBundle.activeTarget?.calorieTarget ?? 1900,
            mealCount: pref?.mealCount ?? 3,
          });
          await saveMealPlan({ userId: user.id, isDemo, planData, approved: true });
          await queryClient.invalidateQueries({ queryKey: ['foodBundle', user.id, isDemo] });
          appliedNotes.push('Updated 7-day meal plan');
        } else if (act.type === 'regenerate_workout_plan') {
          const p = currentBundle.profile!;
          const pref = currentBundle.preferences;
          const { eligible } = filterEligibleExercises({
            equipment: pref?.equipment ?? ['bodyweight'],
            movementLimitations: pref?.movementLimitations ?? [],
            trainingExperience: p.trainingExperience,
            hasClinicianRestriction: Boolean(p.safetyFlags?.medicalRestriction),
            isMinor: p.ageYears < 18,
            isPregnantOrBreastfeeding: Boolean(p.safetyFlags?.pregnantOrBreastfeeding),
          });
          if (eligible.length > 0) {
            const scheduleData = generateWeeklyWorkoutPlan({
              equipment: pref?.equipment ?? ['bodyweight'],
              movementLimitations: pref?.movementLimitations ?? [],
              trainingExperience: p.trainingExperience,
              primaryGoal: p.primaryGoal,
              trainingDaysPerWeek: p.trainingDaysPerWeek,
              sessionDurationMinutes: p.sessionDurationMinutes,
              hasClinicianRestriction: Boolean(p.safetyFlags?.medicalRestriction),
              isMinor: p.ageYears < 18,
              isPregnantOrBreastfeeding: Boolean(p.safetyFlags?.pregnantOrBreastfeeding),
            });
            await saveWorkoutPlan({ userId: user.id, isDemo, scheduleData, approved: true });
            await queryClient.invalidateQueries({ queryKey: ['workoutBundle', user.id, isDemo] });
            appliedNotes.push('Updated weekly workout plan');
          }
        } else if (act.type === 'log_water') {
          await addWaterLog({ userId: user.id, isDemo, amountMl: act.waterMl ?? 250 });
          await queryClient.invalidateQueries({ queryKey: ['trackerBundle', user.id, isDemo] });
          appliedNotes.push(`Logged ${act.waterMl ?? 250} ml water`);
        } else if (act.type === 'open_page' && act.targetPath) {
          onClose();
          navigate(act.targetPath);
        }
      } catch {
        // Non-blocking fallback
      }
    }
    return appliedNotes;
  }

  async function submitPrompt(rawPrompt?: string, fromVoiceTurn = false) {
    const clean = sanitizePlainText(rawPrompt ?? inputText, 500);
    if (clean.length < 2) return;

    setInputText('');
    setLoggedFeedback(null);
    const prevMessages = messages.slice(-4).map((m) => ({
      role: m.role,
      text: m.text.slice(0, 280),
    }));

    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: 'user', text: clean }]);

    // Check if user listed specific ingredients on hand
    const recipeIdea = buildMealIdeaFromPrompt(clean, declaredAllergens);
    if (recipeIdea) {
      const replyText = `Here is a quick option: ${recipeIdea.title}.`;
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'assistant', text: replyText, recipeIdea },
      ]);
      setShowTranscript(true);
      void speakText(`${replyText} ${recipeIdea.steps.join(' ')}`, savedVoiceEnabled);
      return;
    }

    setBusy(true);
    setVoiceState('thinking');

    const safeFoodIds = filterSafeFoods(FOOD_CATALOG, {
      dietaryPattern: bundle?.profile?.dietaryPattern ?? 'omnivore',
      allergens: declaredAllergens,
      dislikedFoods: bundle?.preferences?.dislikedFoods ?? [],
    }).map((f) => f.id);

    const safeExerciseIds = filterEligibleExercises({
      equipment: bundle?.preferences?.equipment ?? ['bodyweight'],
      movementLimitations: bundle?.preferences?.movementLimitations ?? [],
      trainingExperience: bundle?.profile?.trainingExperience ?? 'beginner',
      hasClinicianRestriction: Boolean(bundle?.profile?.safetyFlags?.medicalRestriction),
      isMinor: (bundle?.profile?.ageYears ?? 25) < 18,
      isPregnantOrBreastfeeding: Boolean(bundle?.profile?.safetyFlags?.pregnantOrBreastfeeding),
    }).eligible.map((e) => e.id);

    const tz = bundle?.profile?.timezone;
    const todayKey = getLocalDateKey(new Date(), tz);
    const todayMeals = (foodBundle?.mealLogs ?? []).filter(
      (m) => getLocalDateKey(new Date(m.loggedAt), tz) === todayKey
    );
    const todayWaterMl = (trackers?.waterLogs ?? [])
      .filter((w) => getLocalDateKey(new Date(w.loggedAt), tz) === todayKey)
      .reduce((sum, w) => sum + w.amountMl, 0);
    const todayFiberQuick = trackers?.dailyActivities.find((a) => a.logDate === todayKey)?.fiberG ?? 0;

    // Derive strength benchmark from logged dumbbell press OR onboarding preference
    const benchLogs = (workoutBundle?.workoutLogs ?? [])
      .flatMap((l) => l.exercisesData)
      .filter((ex) => ex.exerciseId === 'ex_db_floor_press' || ex.exerciseName.toLowerCase().includes('dumbbell bench'))
      .flatMap((ex) => ex.sets.filter((s) => s.completed && s.weightKg > 0));
    const topBench = benchLogs[0];
    const prefBenchKg = bundle?.preferences?.privacyPreferences?.db_bench_kg;
    const prefBenchReps = bundle?.preferences?.privacyPreferences?.db_bench_reps;

    const context = buildPrivacyMinimizedCoachContext({
      primaryGoal: bundle?.profile?.primaryGoal ?? 'general_fitness',
      experience: bundle?.profile?.trainingExperience ?? 'beginner',
      dietaryPattern: bundle?.profile?.dietaryPattern ?? 'omnivore',
      allergens: declaredAllergens,
      equipment: bundle?.preferences?.equipment ?? ['bodyweight'],
      calorieTarget: bundle?.activeTarget?.calorieTarget,
      eligibleFoodIds: safeFoodIds,
      eligibleExerciseIds: safeExerciseIds,
      ageYears: bundle?.profile?.ageYears,
      bodyWeightKg: bundle?.profile?.currentWeightKg,
      healthComfortTags: bundle?.preferences?.privacyPreferences?.health_comfort_tags ?? [],
      movementLimitations: bundle?.preferences?.movementLimitations ?? [],
      safetyFlags: bundle?.profile?.safetyFlags,
      language,
      strengthBenchmark:
        topBench
          ? { dbBenchKg: topBench.weightKg, dbBenchReps: topBench.reps }
          : typeof prefBenchKg === 'number' && prefBenchKg > 0
            ? { dbBenchKg: prefBenchKg, dbBenchReps: typeof prefBenchReps === 'number' ? prefBenchReps : 12 }
            : undefined,
      dailySummary: {
        caloriesLogged: todayMeals.reduce((s, m) => s + m.nutritionSnapshot.caloriesKcal, 0),
        proteinLoggedG: Math.round(todayMeals.reduce((s, m) => s + m.nutritionSnapshot.proteinG, 0)),
        proteinTargetG: bundle?.activeTarget?.proteinG,
        fiberLoggedG: Math.round(
          todayFiberQuick + todayMeals.reduce((s, m) => s + m.nutritionSnapshot.fibreG, 0)
        ),
        fiberTargetG: bundle?.activeTarget?.fibreG,
        waterLoggedMl: todayWaterMl,
        waterTargetMl: bundle?.activeTarget?.waterMl,
        latestSleepHours: trackers?.sleepLogs[0]
          ? Math.round((trackers.sleepLogs[0].durationMinutes / 60) * 10) / 10
          : null,
      },
      recentHistory: prevMessages,
    });

    let finalReply = buildDeterministicCoachResponse({
      question: clean,
      topicHint: clean.toLowerCase().includes('workout') || clean.toLowerCase().includes('weight')
        ? 'workout_swap'
        : clean.toLowerCase().includes('food') || clean.toLowerCase().includes('meal')
        ? 'meal_swap'
        : 'general_education',
      anonymizedContext: context,
    });

    try {
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: clean, anonymizedContext: context }),
      });
      if (res.ok) {
        const raw = (await res.json()) as Record<string, unknown>;
        if (!raw.fallback) {
          const validated = validateAndSanitizeAiResponse(raw, context);
          if (validated) finalReply = validated;
        }
      }
    } catch {
      // Offline / local fallback already prepared
    } finally {
      setBusy(false);
    }

    let actionNotes: string[] = [];
    const inferredActions = extractDeterministicCoachActions(clean);
    const mergedActions = [
      ...(finalReply.actions ?? []),
      ...inferredActions.filter(
        (ia) => !(finalReply.actions ?? []).some((fa) => fa.type === ia.type)
      ),
    ];
    if (mergedActions.length > 0) {
      actionNotes = await executeGinniActions(mergedActions);
      if (actionNotes.length > 0) {
        setLoggedFeedback(`Done in Calfit: ${actionNotes.join(' · ')}`);
      }
    }

    const actionSpeechPrefix =
      actionNotes.length > 0 ? `I have updated your app directly: ${actionNotes.join(', ')}. ` : '';
    const combinedSpeech = `${actionSpeechPrefix}${finalReply.summary} ${finalReply.recommendations.slice(0, 2).join(' ')}`;
    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        text: `${actionSpeechPrefix}${finalReply.summary}\n• ${finalReply.recommendations.join('\n• ')}`,
        safetyNotes: finalReply.safetyNotes,
      },
    ]);
    if (savedVoiceEnabled) {
      void speakText(combinedSpeech, true, fromVoiceTurn);
    } else {
      setVoiceState('idle');
    }
  }

  async function handleFoodCameraCapture(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setShowTranscript(true);

    if (file.size > 2_500_000) {
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'assistant', text: 'Please choose or take a photo under 2.5 MB.' },
      ]);
      return;
    }

    setBusy(true);
    setVoiceState('thinking');
    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        role: 'user',
        text: `Captured food photo: ${file.name} (ephemeral scan — never saved to server)`,
      },
    ]);

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const res = String(reader.result ?? '');
          resolve(res.split(',')[1] ?? '');
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/food-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType: file.type }),
      });

      if (res.ok) {
        const data = (await res.json()) as { detectedItemsText?: string };
        if (data.detectedItemsText) {
          const parsed = parseNaturalMealText(data.detectedItemsText, declaredAllergens);
          setMessages((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              role: 'assistant',
              text: `Detected from photo (confirm portions & hidden oils): ${data.detectedItemsText}`,
              recipeIdea: parsed.items.length
                ? {
                    title: 'Detected Photo Items (Review Before Logging)',
                    steps: ['Confirm quantities and hidden cooking oil/ghee before saving.'],
                    estimatedNutrition: parsed.items.reduce(
                      (acc, i) => ({
                        caloriesKcal: acc.caloriesKcal + i.caloriesKcal,
                        proteinG: Math.round((acc.proteinG + i.proteinG) * 10) / 10,
                        carbsG: Math.round((acc.carbsG + i.carbsG) * 10) / 10,
                        fatG: Math.round((acc.fatG + i.fatG) * 10) / 10,
                        fibreG: Math.round((acc.fibreG + i.fibreG) * 10) / 10,
                      }),
                      { caloriesKcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0 }
                    ),
                    matchedFoods: parsed.items,
                    allergenWarnings: Array.from(
                      new Set(parsed.items.flatMap((i) => i.allergenConflicts))
                    ),
                  }
                : null,
            },
          ]);
          setVoiceState('idle');
          return;
        }
      }
    } catch {
      // Fallback gracefully
    } finally {
      setBusy(false);
    }

    setVoiceState('idle');
    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        text: 'Photo checked in memory (not stored). Type what is on your plate (e.g., "2 roti 1 bowl dal") so we can calculate exact verified macros and allergies.',
      },
    ]);
  }

  async function logMatchedFoods(idea: IngredientRecipeIdea) {
    if (!user || idea.matchedFoods.length === 0) return;
    setBusy(true);
    try {
      for (const item of idea.matchedFoods) {
        await addMealLog({
          userId: user.id,
          isDemo,
          mealType: 'breakfast',
          foodCatalogId: item.food.id,
          foodName: item.food.name,
          quantity: Math.round(item.food.servingQuantity * item.multiplier * 10) / 10,
          unit: item.food.servingUnit,
          nutritionSnapshot: {
            caloriesKcal: item.caloriesKcal,
            proteinG: item.proteinG,
            carbsG: item.carbsG,
            fatG: item.fatG,
            fibreG: item.fibreG,
            sourceName: item.food.sourceName,
            dataConfidence: item.food.dataConfidence,
          },
        });
      }
      await queryClient.invalidateQueries({ queryKey: ['foodBundle', user.id, isDemo] });
      setLoggedFeedback(`Logged ${idea.matchedFoods.length} item(s) to today's food log.`);
    } finally {
      setBusy(false);
    }
  }

  const latestAssistantMsg = [...messages].reverse().find((m) => m.role === 'assistant');

  const voiceStatusLabel =
    voiceState === 'listening'
      ? 'Listening… pause briefly when done'
      : voiceState === 'thinking'
        ? 'Ginni is thinking & updating your plan…'
        : voiceState === 'speaking'
          ? 'Ginni is speaking… (tap orb to interrupt)'
          : savedVoiceEnabled
            ? liveHandsFree
              ? 'Hands-Free Live Voice · Tap orb once to converse'
              : 'Voice ready — tap the orb or mic to talk'
            : 'Voice muted — type below or turn Voice ON';

  return (
    <NativeDialog open={open} onClose={onClose} title="GINNI · Calfit AI">
      <div className="space-y-4">
        {/* Minimal Voice Controls Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="primary">Voice-First Wellness Coach</Badge>

          <div className="flex flex-wrap items-center gap-2">
            {savedVoiceEnabled && (
              <button
                type="button"
                aria-pressed={liveHandsFree}
                onClick={() => setLiveHandsFree((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  liveHandsFree
                    ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
                }`}
              >
                <span>{liveHandsFree ? 'Hands-Free ON' : 'Tap-to-Talk'}</span>
              </button>
            )}
            <button
              type="button"
              role="switch"
              aria-checked={savedVoiceEnabled}
              onClick={() => void toggleVoiceSetting()}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
                savedVoiceEnabled
                  ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
              }`}
            >
              {savedVoiceEnabled ? (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{savedVoiceEnabled ? 'Voice ON' : 'Voice OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showTranscript ? 'Orb Focus' : `Transcript (${messages.length})`}</span>
              {showTranscript ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
          </div>
        </div>

        {/* Hidden native mobile camera input */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          aria-label="Capture food photo"
          className="visually-hidden"
          onChange={handleFoodCameraCapture}
        />

        {/* Primary 3D Ocean-Wave Voice Orb Stage */}
        {!showTranscript && (
          <div className="flex flex-col items-center justify-center rounded-3xl bg-[var(--surface-subtle)] px-5 py-7 text-center space-y-5">
            <GinniOceanOrb
              state={voiceState}
              onClick={startVoiceInput}
              ariaLabel={voiceState === 'listening' ? 'Stop listening' : 'Talk to Ginni'}
            />

            <div className="space-y-2 max-w-md">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
                {voiceStatusLabel}
              </p>
              {latestAssistantMsg && (
                <p className="text-sm leading-relaxed text-[var(--text)] whitespace-pre-line max-h-32 overflow-y-auto">
                  {latestAssistantMsg.text}
                </p>
              )}
            </div>

            {/* Primary Circular Voice & Camera Dock */}
            <div className="flex items-center justify-center gap-4 pt-1">
              <button
                type="button"
                aria-label="Capture food photo with camera"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--primary)] cursor-pointer"
              >
                <Camera className="h-5 w-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label={voiceState === 'listening' ? 'Stop voice input' : 'Speak with voice assistant'}
                onClick={startVoiceInput}
                className={`inline-flex h-14 w-14 items-center justify-center rounded-full shadow-md cursor-pointer ${
                  voiceState === 'listening'
                    ? 'bg-[var(--danger)] text-white'
                    : 'bg-[var(--primary)] text-[var(--primary-ink)]'
                }`}
              >
                {voiceState === 'listening' ? (
                  <Square className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Mic className="h-6 w-6" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                aria-label="Open text chat"
                onClick={() => setShowTranscript(true)}
                className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--primary)] cursor-pointer"
              >
                <MessageSquareText className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Quick Voice/Prompt Shortcuts */}
            <div className="flex flex-wrap justify-center gap-1.5 pt-1">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  onClose();
                  navigate('/plan');
                }}
              >
                Workout & meal plan
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  void submitPrompt('Suggest my starting sets, reps, and weights for today')
                }
              >
                Starting weights
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void submitPrompt('What vitamins and protein foods should I include?')}
              >
                Vitamins & protein
              </Button>
            </div>
          </div>
        )}

        {voiceNotice && (
          <div className="rounded-xl bg-[var(--amber-soft)] px-3 py-2 text-xs text-[var(--amber)]">
            {voiceNotice}
          </div>
        )}

        {loggedFeedback && (
          <div role="status" className="rounded-xl bg-[var(--primary-soft)] px-3 py-2 text-xs font-medium text-[var(--primary)]">
            {loggedFeedback}
          </div>
        )}

        {/* Secondary Text Thread (revealed when Transcript / Chat is open) */}
        {showTranscript && (
          <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl p-3.5 text-sm whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'ml-6 bg-[var(--primary-soft)] text-[var(--text)]'
                    : 'mr-2 border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]'
                }`}
              >
                <p>{msg.text}</p>

                {msg.recipeIdea && (
                  <div className="mt-3 space-y-2 rounded-xl bg-[var(--surface)] p-3 border border-[var(--border)]">
                    <ol className="list-decimal pl-4 space-y-1 text-xs text-[var(--muted)]">
                      {msg.recipeIdea.steps.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ol>
                    <div className="text-xs font-medium tabular-nums pt-1">
                      Approx: {msg.recipeIdea.estimatedNutrition.caloriesKcal} kcal · P{' '}
                      {msg.recipeIdea.estimatedNutrition.proteinG}g · Fiber{' '}
                      {msg.recipeIdea.estimatedNutrition.fibreG}g
                    </div>

                    {msg.recipeIdea.allergenWarnings.length > 0 && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--danger)]">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Allergy alert: matches {msg.recipeIdea.allergenWarnings.join(', ')}</span>
                      </div>
                    )}

                    {msg.recipeIdea.matchedFoods.length > 0 && (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() => void logMatchedFoods(msg.recipeIdea!)}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Log ingredients
                      </Button>
                    )}
                  </div>
                )}

                {msg.safetyNotes && msg.safetyNotes.length > 0 && (
                  <p className="mt-2 text-[11px] text-[var(--amber)]">{msg.safetyNotes.join(' ')}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Secondary Text Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setShowTranscript(true);
            void submitPrompt();
          }}
          className="flex items-center gap-2 pt-2 border-t border-[var(--border)]"
        >
          <input
            type="text"
            aria-label="Ask Ginni AI assistant"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Prefer typing? Ask Ginni here…"
            className={inputBaseClass}
          />

          <Button type="submit" size="md" loading={busy} aria-label="Send message">
            <Send className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>
      </div>
    </NativeDialog>
  );
}
