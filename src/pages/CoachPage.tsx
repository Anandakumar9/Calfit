import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, ShieldCheck, Sparkles } from 'lucide-react';
import { EDUCATIONAL_TOPICS } from '../data/education';
import { FOOD_CATALOG } from '../data/foods';
import { filterSafeFoods } from '../engine/nutrition';
import { filterEligibleExercises } from '../engine/exerciseEligibility';
import {
  buildDeterministicCoachResponse,
  buildPrivacyMinimizedCoachContext,
  validateAndSanitizeAiResponse,
} from '../engine/aiCoach';
import { aiCoachRequestSchema, type AiCoachResponse } from '../schemas/aiCoach';
import { useAuth } from '../context/AuthContext';
import { fetchUserBundle } from '../services/profileService';
import { Badge, Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Field, inputBaseClass } from '../components/ui/Field';

export function CoachPage() {
  const { user, isDemo } = useAuth();
  const [question, setQuestion] = React.useState('');
  const [topicHint, setTopicHint] = React.useState<
    'plan_explain' | 'meal_swap' | 'workout_swap' | 'general_education'
  >('plan_explain');
  const [reply, setReply] = React.useState<AiCoachResponse | null>(null);
  const [busy, setBusy] = React.useState(false);

  const { data: bundle } = useQuery({
    queryKey: ['userBundle', user?.id, isDemo],
    queryFn: () => fetchUserBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  const safeFoodIds = React.useMemo(() => {
    return filterSafeFoods(FOOD_CATALOG, {
      dietaryPattern: bundle?.profile?.dietaryPattern ?? 'omnivore',
      allergens: bundle?.preferences?.allergens ?? [],
      dislikedFoods: bundle?.preferences?.dislikedFoods ?? [],
    }).map((f) => f.id);
  }, [bundle]);

  const safeExerciseIds = React.useMemo(() => {
    return filterEligibleExercises({
      equipment: bundle?.preferences?.equipment ?? ['bodyweight'],
      movementLimitations: bundle?.preferences?.movementLimitations ?? [],
      trainingExperience: bundle?.profile?.trainingExperience ?? 'beginner',
      hasClinicianRestriction: Boolean(bundle?.profile?.safetyFlags?.medicalRestriction),
      isMinor: (bundle?.profile?.ageYears ?? 25) < 18,
      isPregnantOrBreastfeeding: Boolean(bundle?.profile?.safetyFlags?.pregnantOrBreastfeeding),
    }).eligible.map((e) => e.id);
  }, [bundle]);

  async function askCoach(customPrompt?: string) {
    const qText = (customPrompt ?? question).trim();
    if (qText.length < 2) return;

    const context = buildPrivacyMinimizedCoachContext({
      primaryGoal: bundle?.profile?.primaryGoal ?? 'general_fitness',
      experience: bundle?.profile?.trainingExperience ?? 'beginner',
      dietaryPattern: bundle?.profile?.dietaryPattern ?? 'omnivore',
      allergens: bundle?.preferences?.allergens ?? [],
      equipment: bundle?.preferences?.equipment ?? ['bodyweight'],
      calorieTarget: bundle?.activeTarget?.calorieTarget,
      eligibleFoodIds: safeFoodIds,
      eligibleExerciseIds: safeExerciseIds,
    });

    const parsedReq = aiCoachRequestSchema.safeParse({
      question: qText,
      topicHint,
      anonymizedContext: context,
    });
    if (!parsedReq.success) return;

    setBusy(true);
    try {
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsedReq.data),
      });
      if (res.ok) {
        const providerHeader = res.headers.get('X-AI-Provider') ?? undefined;
        const raw = (await res.json()) as Record<string, unknown>;
        if (!raw.fallback) {
          const validated = validateAndSanitizeAiResponse(
            { ...raw, providerUsed: providerHeader ?? 'server_open_source_ai' },
            context
          );
          if (validated) {
            setReply(validated);
            return;
          }
        }
      }
    } catch {
      // Fall back gracefully offline / in Vite local dev without Cloudflare Worker
    } finally {
      setBusy(false);
    }

    setReply(buildDeterministicCoachResponse(parsedReq.data));
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <Badge tone="primary">Transparent AI + Evidence Library</Badge>
        </div>
        <h1 className="text-2xl font-bold sm:text-3xl mt-2">Guidance & Education</h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          Powered by server-side open-source AI (Meta Llama 3.2 3B on Cloudflare Workers AI) with strict safety rules and automatic offline fallback. Never replaces clinical care.
        </p>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Explain my targets', hint: 'plan_explain' as const, q: 'Explain my current daily plan and targets simply.' },
            { label: 'Safe high-protein meal ideas', hint: 'meal_swap' as const, q: 'Suggest allergy-safe protein meal options for my diet.' },
            { label: 'Alternative exercises', hint: 'workout_swap' as const, q: 'Suggest eligible workout exercise alternatives for my equipment.' },
          ].map((preset) => (
            <Button
              key={preset.label}
              size="sm"
              variant="secondary"
              onClick={() => {
                setTopicHint(preset.hint);
                setQuestion(preset.q);
                void askCoach(preset.q);
              }}
            >
              {preset.label}
            </Button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askCoach();
          }}
          className="space-y-3"
        >
          <Field
            id="coach-question"
            label="Ask a fitness, nutrition, sleep, or recovery question"
            hint="Only anonymized goals, dietary pattern, allergens, and eligible IDs are sent—never your name, email, or private notes."
          >
            <input
              id="coach-question"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., How should I adjust if I slept only 5 hours?"
              className={inputBaseClass}
            />
          </Field>
          <Button type="submit" loading={busy}>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Get explanation
          </Button>
        </form>

        {reply && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <Badge tone="primary">Structured Guidance</Badge>
              <span className="text-[11px] text-[var(--muted)]">
                Engine: {reply.providerUsed ?? 'deterministic_rules_engine'}
              </span>
            </div>
            <p className="font-medium leading-relaxed">{reply.summary}</p>
            <ul className="list-disc pl-5 space-y-1 text-[var(--muted)]">
              {reply.recommendations.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
            <div className="text-xs text-[var(--muted)] pt-2 border-t border-[var(--border)] space-y-1">
              <div>
                <strong>Assumptions:</strong> {reply.assumptions.join(' · ')}
              </div>
              <div className="text-[var(--amber)]">
                <strong>Safety notes:</strong> {reply.safetyNotes.join(' · ')}
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Curated Evidence Library (Including PRD Section 18 Androgen & Hormone Education) */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
          <h2 className="text-xl font-bold">Evidence-Informed Education Library</h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {EDUCATIONAL_TOPICS.map((topic) => (
            <Card key={topic.id} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Badge>{topic.category}</Badge>
                <span className="text-[11px] text-[var(--muted)]">Reviewed {topic.reviewedAt}</span>
              </div>
              <h3 className="font-semibold text-base">{topic.title}</h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">{topic.summary}</p>
              <ul className="list-disc pl-5 text-xs text-[var(--muted)] space-y-1">
                {topic.keyPoints.map((kp, i) => (
                  <li key={i}>{kp}</li>
                ))}
              </ul>
              <div className="rounded-xl bg-[var(--amber-soft)] p-3 text-xs text-[var(--amber)] flex gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{topic.safetyBoundary}</span>
              </div>
              <div className="text-[11px] text-[var(--muted)]">
                Source:{' '}
                <a
                  href={topic.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline text-[var(--primary)]"
                >
                  {topic.publisher}
                </a>{' '}
                · {topic.reviewer}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
