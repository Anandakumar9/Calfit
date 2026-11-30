import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Camera,
  Check,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FOOD_CATALOG } from '../../data/foods';
import { filterSafeFoods, parseNaturalMealText } from '../../engine/nutrition';
import { filterEligibleExercises } from '../../engine/exerciseEligibility';
import {
  buildDeterministicCoachResponse,
  buildPrivacyMinimizedCoachContext,
  validateAndSanitizeAiResponse,
} from '../../engine/aiCoach';
import { buildMealIdeaFromPrompt, type IngredientRecipeIdea } from '../../engine/mealIdeas';
import { sanitizePlainText } from '../../utils/sanitize';
import { useAuth } from '../../context/AuthContext';
import { fetchUserBundle, updatePrivacyToggles } from '../../services/profileService';
import { addMealLog } from '../../services/foodService';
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
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const cameraInputRef = React.useRef<HTMLInputElement>(null);

  const { data: bundle } = useQuery({
    queryKey: ['userBundle', user?.id, isDemo],
    queryFn: () => fetchUserBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const displayName = bundle?.profile?.displayName || 'Friend';
  const declaredAllergens = bundle?.preferences?.allergens ?? [];
  const savedVoiceEnabled = bundle?.preferences?.privacyPreferences?.ai_voice_enabled !== false;

  const greetingText = `Hi ${displayName}, what's going on? How are you? What would you like to know—a workout plan, food, vitamins, protein, or something else?`;

  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [inputText, setInputText] = React.useState('');
  const [listening, setListening] = React.useState(false);
  const [voiceNotice, setVoiceNotice] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [loggedFeedback, setLoggedFeedback] = React.useState<string | null>(null);

  function speakText(text: string, allowed: boolean) {
    if (!allowed || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore synthesis unavailability
    }
  }

  function stopSpeaking() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  // Greet when opened and speak only if AI Voice is enabled
  React.useEffect(() => {
    if (open) {
      setMessages([
        {
          id: 'greeting',
          role: 'assistant',
          text: greetingText,
        },
      ]);
      setLoggedFeedback(null);
      setVoiceNotice(null);
      if (savedVoiceEnabled && initialMode !== 'camera') {
        speakText(greetingText, true);
      }
      if (initialMode === 'camera') {
        setTimeout(() => cameraInputRef.current?.click(), 120);
      }
    } else {
      stopSpeaking();
    }
  }, [open, greetingText, initialMode, savedVoiceEnabled]);

  const recognitionRef = React.useRef<SpeechRecognitionInstance | null>(null);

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
      if (listening) {
        recognitionRef.current?.stop();
        setListening(false);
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

  function startVoiceInput() {
    setVoiceNotice(null);
    if (!savedVoiceEnabled) {
      setVoiceNotice('Voice assistant is currently turned off. Turn Voice ON above or type below.');
      return;
    }
    if (!speechSupported) {
      setVoiceNotice('Voice recognition is not supported in this browser—please type below instead.');
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const Win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Rec = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!Rec) return;

    const rec = new Rec();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      if (transcript.trim()) {
        setInputText(transcript);
        void submitPrompt(transcript);
      }
    };
    rec.onerror = () => {
      setListening(false);
      setVoiceNotice('Could not hear clearly or mic permission denied. Type your message below.');
    };
    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  async function submitPrompt(rawPrompt?: string) {
    const clean = sanitizePlainText(rawPrompt ?? inputText, 500);
    if (clean.length < 2) return;

    setInputText('');
    setLoggedFeedback(null);
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: 'user', text: clean },
    ]);

    // Check if user listed specific ingredients on hand
    const recipeIdea = buildMealIdeaFromPrompt(clean, declaredAllergens);
    if (recipeIdea) {
      const replyText = `Here is a quick option: ${recipeIdea.title}.`;
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: replyText,
          recipeIdea,
        },
      ]);
      speakText(`${replyText} ${recipeIdea.steps.join(' ')}`, savedVoiceEnabled);
      return;
    }

    // Query general knowledge + in-app personal context via /api/coach with deterministic fallback
    setBusy(true);
    const safeFoodIds = filterSafeFoods(FOOD_CATALOG, {
      dietaryPattern: bundle?.profile?.dietaryPattern ?? 'omnivore',
      allergens: declaredAllergens,
      dislikedFoods: bundle?.preferences?.dislikedFoods ?? [],
    }).map((f) => f.id);

    const safeExerciseIds = filterEligibleExercises({
      equipment: bundle?.preferences?.equipment ?? ['bodyweight'],
      movementLimitations: bundle?.preferences?.movementLimitations ?? [],
      trainingExperience: bundle?.profile?.trainingExperience ?? 'beginner',
    }).eligible.map((e) => e.id);

    const context = buildPrivacyMinimizedCoachContext({
      primaryGoal: bundle?.profile?.primaryGoal ?? 'general_fitness',
      experience: bundle?.profile?.trainingExperience ?? 'beginner',
      dietaryPattern: bundle?.profile?.dietaryPattern ?? 'omnivore',
      allergens: declaredAllergens,
      equipment: bundle?.preferences?.equipment ?? ['bodyweight'],
      calorieTarget: bundle?.activeTarget?.calorieTarget,
      eligibleFoodIds: safeFoodIds,
      eligibleExerciseIds: safeExerciseIds,
    });

    let finalReply = buildDeterministicCoachResponse({
      question: clean,
      topicHint: clean.toLowerCase().includes('workout')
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

    const combinedText = `${finalReply.summary} ${finalReply.recommendations.join(' ')}`;
    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        text: `${finalReply.summary}\n• ${finalReply.recommendations.join('\n• ')}`,
        safetyNotes: finalReply.safetyNotes,
      },
    ]);
    speakText(combinedText, savedVoiceEnabled);
  }

  async function handleFoodCameraCapture(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (file.size > 2_500_000) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: 'Please choose or take a photo under 2.5 MB.',
        },
      ]);
      return;
    }

    setBusy(true);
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
        const data = (await res.json()) as {
          detectedItemsText?: string;
          fallback?: boolean;
        };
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
          return;
        }
      }
    } catch {
      // Fallback gracefully
    } finally {
      setBusy(false);
    }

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

  return (
    <NativeDialog open={open} onClose={onClose} title="Fitwise AI Assistant">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="primary">Nutrition · Workouts · Vitamins · App Help</Badge>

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

        {/* Quick in-app & general knowledge shortcuts */}
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              onClose();
              navigate('/plan');
            }}
          >
            Open workout & meal plan
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              onClose();
              navigate('/track');
            }}
          >
            Log food / water / workout
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void submitPrompt('What vitamins and protein foods should I include?')}
          >
            Vitamins & protein
          </Button>
        </div>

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

        {/* Chat thread */}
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

        {/* Input bar: Text + Mic + Camera */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitPrompt();
          }}
          className="flex items-center gap-2 pt-2 border-t border-[var(--border)]"
        >
          <button
            type="button"
            aria-label={listening ? 'Stop voice input' : 'Speak with voice assistant'}
            onClick={startVoiceInput}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border cursor-pointer ${
              listening
                ? 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)]'
            }`}
          >
            {listening ? <MicOff className="h-5 w-5" aria-hidden="true" /> : <Mic className="h-5 w-5" aria-hidden="true" />}
          </button>

          <button
            type="button"
            aria-label="Capture food photo with camera"
            onClick={() => cameraInputRef.current?.click()}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] cursor-pointer"
          >
            <Camera className="h-5 w-5" aria-hidden="true" />
          </button>

          <input
            type="text"
            aria-label="Ask Fitwise AI assistant"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ask anything or type ingredients…"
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
