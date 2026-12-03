import {
  checkRateLimit,
  validateOriginAndCors,
  verifySupabaseUser,
  withSecurityHeaders,
  type WorkerEnv,
} from './security';

const COACH_PRIMARY_MODEL = '@cf/qwen/qwen3.8-27b';
const COACH_FALLBACK_MODEL = '@cf/meta/llama-3.2-3b-instruct';
const VOICE_TTS_MODEL = '@cf/deepgram/aura-2-en';
const VOICE_STT_MODEL = '@cf/openai/whisper-large-v3-turbo';
const FOOD_VISION_MODEL = '@cf/meta/llama-3.2-11b-vision-instruct';

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  te: 'Telugu (తెలుగు)',
  ta: 'Tamil (தமிழ்)',
  kn: 'Kannada (ಕನ್ನಡ)',
  mr: 'Marathi (मराठी)',
  bn: 'Bengali (বাংলা)',
};

function buildGinniSystemPrompt(ctx: Record<string, unknown>): string {
  const age = typeof ctx.ageYears === 'number' ? ctx.ageYears : 28;
  const experience = typeof ctx.experience === 'string' ? ctx.experience : 'beginner';
  const languageCode = typeof ctx.language === 'string' ? ctx.language : 'en';
  const languageLabel = LANGUAGE_NAMES[languageCode] ?? 'English';
  const allergens = Array.isArray(ctx.allergens) ? ctx.allergens.join(', ') : '';
  const comfort = Array.isArray(ctx.healthComfortTags) ? ctx.healthComfortTags.join(', ') : '';
  const limits = Array.isArray(ctx.movementLimitations) ? ctx.movementLimitations.join(', ') : '';
  const safetyFlags = (ctx.safetyFlags ?? {}) as Record<string, boolean>;
  const bench = (ctx.strengthBenchmark ?? {}) as { dbBenchKg?: number; dbBenchReps?: number };
  const daily = (ctx.dailySummary ?? {}) as Record<string, number | null | undefined>;

  const rules: string[] = [
    'You are Ginni, Calfit’s warm, intelligent, voice-first fitness, nutrition, weight-management, and longevity coach.',
    'You are NOT a doctor, dietitian, or therapist. Never diagnose, prescribe medication, recommend steroids/SARMs, or encourage extreme deficits.',
    'VOICE STYLE: Make "summary" natural, warm, and concise (2–4 spoken sentences) so it sounds great read aloud—never robotic bullet lists in summary.',
    `LANGUAGE: Reply in ${languageLabel} for "summary", "recommendations", "assumptions", and "safetyNotes" (keep JSON keys and food/exercise IDs in English).`,
    'SPECIFICITY: Put actionable exercises (including Warm-up + Working sets, rep ranges, and concrete suggested kg weights), meal swaps, or ingredient recipes into "recommendations".',
  ];

  if (allergens) {
    rules.push(`ALLERGEN HARD LOCK: Strictly EXCLUDE all foods containing: ${allergens}.`);
  }
  if (age >= 55 || comfort.includes('longevity')) {
    rules.push(
      'OLDER ADULT / LONGEVITY PRIORITY: Emphasize joint-friendly strength, balance/stability, slower controlled lowering, adequate protein per meal, and steady walking/Zone 2.'
    );
  }
  if (safetyFlags.medicalRestriction || safetyFlags.healthConditionOrMedication || comfort) {
    rules.push(
      `HEALTH COMFORT & CONDITIONS (${[comfort, limits].filter(Boolean).join('; ') || 'clinician restriction'}): Adapt meals & exercises conservatively (e.g. steady fiber/protein for blood sugar, lower sodium for BP, joint-safe seating/angles, gentle digestion) and keep effort sub-maximal.`
    );
  }
  if (experience === 'intermediate' || experience === 'advanced') {
    rules.push(
      `EXPERIENCE (${experience}): Do NOT suggest light resistance bands or floor bodyweight extensions when gym/dumbbell lifts fit. ${bench.dbBenchKg
        ? `User benches ${bench.dbBenchKg} kg dumbbells per hand for ${bench.dbBenchReps ?? 10} reps—scale suggested starting weights realistically.`
        : 'Include realistic warm-up + working weights in kg.'
      }`
    );
  } else {
    rules.push(
      `BEGINNER/RETURNING (${experience}): Suggest light, safe starting weights (~10–25% bodyweight or gentle bodyweight/machines) with 3–4 reps in reserve.`
    );
  }
  if (daily.caloriesLogged !== undefined || daily.latestSleepHours !== undefined) {
    rules.push(
      `TODAY’S CONTEXT: Calories ${daily.caloriesLogged ?? 0}${ctx.calorieTarget ? '/' + String(ctx.calorieTarget) : ''}, Protein ${daily.proteinLoggedG ?? 0}g, Fiber ${daily.fiberLoggedG ?? 0}g, Water ${daily.waterLoggedMl ?? 0}ml, Sleep ${daily.latestSleepHours ?? 'not logged'}h.`
    );
  }

  rules.push(
    'APP ACTIONS: When the user asks you to update someone’s age/weight/goal, build or refresh their 7-day meal plan or workout plan, or log water, include matching items in "actions" (e.g. {"type":"update_profile_goal","ageYears":42,"currentWeightKg":65,"goalWeightKg":58,"primaryGoal":"lose_fat"}, {"type":"regenerate_meal_plan"}, {"type":"regenerate_workout_plan"}, {"type":"log_water","waterMl":250}). Otherwise return "actions": [].'
  );

  rules.push(`Return ONLY valid JSON matching this exact schema (no markdown code fences):
{
  "summary": string,
  "recommendations": string[],
  "assumptions": string[],
  "safetyNotes": string[],
  "sourceIds": string[],
  "recommendedFoodIds": string[],
  "recommendedExerciseIds": string[],
  "actions": Array<{ "type": "update_profile_goal" | "regenerate_meal_plan" | "regenerate_workout_plan" | "log_water" | "open_page", "label"?: string, "ageYears"?: number, "currentWeightKg"?: number, "goalWeightKg"?: number, "primaryGoal"?: string, "waterMl"?: number, "targetPath"?: string }>,
  "needsUserConfirmation": true
}`);

  return rules.join('\n');
}

const FOOD_SCAN_PROMPT = `Identify visible food items and rough portion guesses from this image.
Never claim hidden oils/butter/sugar are exact. Never diagnose or give medical advice.
Return ONLY valid JSON:
{
  "detectedItemsText": string,
  "confidenceNote": string
}`;

/**
 * Normalizes Cloudflare Workers AI output across OpenAI-compat (`choices[0].message.content`),
 * parsed object (`result.response` as object), and raw string formats.
 */
function extractJsonPayload(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null;

  if (typeof raw === 'object' && raw !== null) {
    const obj = raw as Record<string, unknown>;
    if (obj.response && typeof obj.response === 'object' && !Array.isArray(obj.response)) {
      return obj.response as Record<string, unknown>;
    }
    const choiceText = (
      obj.choices as Array<{ message?: { content?: string | null } }> | undefined
    )?.[0]?.message?.content;
    if (typeof choiceText === 'string' && choiceText.trim()) {
      return extractJsonFromText(choiceText);
    }
    if (typeof obj.response === 'string' && obj.response.trim()) {
      return extractJsonFromText(obj.response);
    }
    if (typeof obj.summary === 'string' || typeof obj.detectedItemsText === 'string') {
      return obj;
    }
  }

  if (typeof raw === 'string') {
    return extractJsonFromText(raw);
  }

  return null;
}

function extractJsonFromText(text: string): Record<string, unknown> | null {
  const cleaned = text
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/```json\s*/gi, '')
    .replace(/```/g, '')
    .trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function normalizeCoachPayload(candidate: Record<string, unknown>): Record<string, unknown> | null {
  if (typeof candidate.summary !== 'string' || !candidate.summary.trim()) return null;
  const toStrArray = (v: unknown, max: number) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, max) : [];

  return {
    summary: candidate.summary.trim().slice(0, 780),
    recommendations: toStrArray(candidate.recommendations, 6).map((s) => s.slice(0, 250)),
    assumptions: toStrArray(candidate.assumptions, 5).map((s) => s.slice(0, 230)),
    safetyNotes: toStrArray(candidate.safetyNotes, 4).map((s) => s.slice(0, 270)),
    sourceIds: toStrArray(candidate.sourceIds, 6),
    recommendedFoodIds: toStrArray(candidate.recommendedFoodIds, 6),
    recommendedExerciseIds: toStrArray(candidate.recommendedExerciseIds, 6),
    actions: Array.isArray(candidate.actions) ? candidate.actions.slice(0, 4) : [],
    needsUserConfirmation: true,
  };
}

async function handleCoach(request: Request, env: WorkerEnv): Promise<Response> {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed.' }, { status: 405 });
  }

  const rate = checkRateLimit(request, 'coach', 25, 60_000);
  if (!rate.allowed) {
    return Response.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const contentLength = Number(request.headers.get('Content-Length') ?? '0');
  if (contentLength > 20_480) {
    return Response.json({ error: 'Request payload too large.' }, { status: 413 });
  }

  let body: { question?: string; topicHint?: string; anonymizedContext?: Record<string, unknown> };
  try {
    body = (await request.json()) as {
      question?: string;
      topicHint?: string;
      anonymizedContext?: Record<string, unknown>;
    };
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (
    !body?.question ||
    typeof body.question !== 'string' ||
    body.question.trim().length < 2 ||
    body.question.length > 500
  ) {
    return Response.json({ error: 'Question must be 2 to 500 characters.' }, { status: 400 });
  }

  const ctx = body.anonymizedContext ?? {};
  const systemPrompt = buildGinniSystemPrompt(ctx);
  const recentHistory = Array.isArray(ctx.recentHistory)
    ? (ctx.recentHistory as Array<{ role?: string; text?: string }>)
      .slice(-4)
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string')
      .map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.text!.slice(0, 300),
      }))
    : [];

  const userPrompt = JSON.stringify({
    question: body.question.trim(),
    topicHint: body.topicHint ?? 'general_education',
    context: {
      primaryGoal: ctx.primaryGoal,
      experience: ctx.experience,
      dietaryPattern: ctx.dietaryPattern,
      allergens: ctx.allergens,
      equipment: ctx.equipment,
      calorieTarget: ctx.calorieTarget,
      ageYears: ctx.ageYears,
      bodyWeightKg: ctx.bodyWeightKg,
      healthComfortTags: ctx.healthComfortTags,
      movementLimitations: ctx.movementLimitations,
      strengthBenchmark: ctx.strengthBenchmark,
      dailySummary: ctx.dailySummary,
      eligibleFoodIds: ctx.eligibleFoodIds,
      eligibleExerciseIds: ctx.eligibleExerciseIds,
    },
  });

  if (env.AI) {
    const messages = [
      { role: 'system', content: systemPrompt },
      ...recentHistory,
      { role: 'user', content: userPrompt },
    ];

    try {
      const qwenResult = await env.AI.run(COACH_PRIMARY_MODEL, {
        messages,
        chat_template_kwargs: { enable_thinking: false },
        response_format: { type: 'json_object' },
        max_completion_tokens: 650,
      });
      const parsed = normalizeCoachPayload(extractJsonPayload(qwenResult) ?? {});
      if (parsed) {
        return Response.json(parsed, {
          headers: { 'X-AI-Provider': 'cloudflare-qwen3.8-27b' },
        });
      }
      console.error(JSON.stringify({ message: 'qwen_unparsed', rawType: typeof qwenResult }));
    } catch (err) {
      console.error(
        JSON.stringify({
          message: 'qwen_primary_failed',
          error: err instanceof Error ? err.message : String(err),
        })
      );
      try {
        const qwenRetry = await env.AI.run(COACH_PRIMARY_MODEL, {
          messages,
          reasoning_effort: 'low',
          response_format: { type: 'json_object' },
          max_completion_tokens: 800,
        });
        const parsedRetry = normalizeCoachPayload(extractJsonPayload(qwenRetry) ?? {});
        if (parsedRetry) {
          return Response.json(parsedRetry, {
            headers: { 'X-AI-Provider': 'cloudflare-qwen3.8-27b' },
          });
        }
      } catch (retryErr) {
        console.error(
          JSON.stringify({
            message: 'qwen_retry_failed',
            error: retryErr instanceof Error ? retryErr.message : String(retryErr),
          })
        );
      }
    }

    try {
      const llamaResult = await env.AI.run(COACH_FALLBACK_MODEL, {
        messages,
        max_tokens: 450,
      });
      const parsed = normalizeCoachPayload(extractJsonPayload(llamaResult) ?? {});
      if (parsed) {
        return Response.json(parsed, {
          headers: { 'X-AI-Provider': 'cloudflare-llama-3.2-3b' },
        });
      }
    } catch {
      // Fall through cleanly to deterministic fallback
    }
  }

  if (env.OLLAMA_BASE_URL) {
    try {
      const ollamaRes = await fetch(`${env.OLLAMA_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'qwen2.5:7b',
          stream: false,
          format: 'json',
          messages: [
            { role: 'system', content: systemPrompt },
            ...recentHistory,
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (ollamaRes.ok) {
        const data = (await ollamaRes.json()) as { message?: { content?: string } };
        const parsed = normalizeCoachPayload(extractJsonPayload(data.message?.content) ?? {});
        if (parsed) {
          return Response.json(parsed, {
            headers: { 'X-AI-Provider': 'ollama-local' },
          });
        }
      }
    } catch {
      // Fall through cleanly
    }
  }

  return Response.json({ fallback: true }, { status: 200 });
}

async function handleVoiceTts(request: Request, env: WorkerEnv): Promise<Response> {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed.' }, { status: 405 });
  }

  const rate = checkRateLimit(request, 'voice-tts', 30, 60_000);
  if (!rate.allowed) {
    return Response.json(
      { error: 'Too many voice requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  let body: { text?: string };
  try {
    body = (await request.json()) as { text?: string };
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const cleanText = typeof body?.text === 'string' ? body.text.trim().slice(0, 600) : '';
  if (!cleanText) {
    return Response.json({ error: 'Text is required.' }, { status: 400 });
  }

  if (env.AI) {
    try {
      const audioRes = await env.AI.run(VOICE_TTS_MODEL, {
        text: cleanText,
        speaker: 'luna',
        encoding: 'mp3',
      });
      if (audioRes instanceof Response) {
        return new Response(audioRes.body, {
          headers: {
            'Content-Type': 'audio/mpeg',
            'X-Voice-Provider': 'deepgram-aura-2',
          },
        });
      }
      if (
        audioRes instanceof ReadableStream ||
        audioRes instanceof Uint8Array ||
        audioRes instanceof ArrayBuffer
      ) {
        const bodyData: BodyInit =
          audioRes instanceof Uint8Array
            ? new Uint8Array(audioRes)
            : (audioRes as BodyInit);
        return new Response(bodyData, {
          headers: {
            'Content-Type': 'audio/mpeg',
            'X-Voice-Provider': 'deepgram-aura-2',
          },
        });
      }
    } catch {
      // Fall back cleanly to browser Web Speech
    }
  }

  return new Response(null, { status: 204 });
}

async function handleVoiceStt(request: Request, env: WorkerEnv): Promise<Response> {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed.' }, { status: 405 });
  }

  const rate = checkRateLimit(request, 'voice-stt', 20, 60_000);
  if (!rate.allowed) {
    return Response.json(
      { error: 'Too many transcription requests.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const contentLength = Number(request.headers.get('Content-Length') ?? '0');
  if (contentLength > 2_000_000) {
    return Response.json({ error: 'Audio recording too large.' }, { status: 413 });
  }

  let body: { audioBase64?: string; language?: string };
  try {
    body = (await request.json()) as { audioBase64?: string; language?: string };
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (!body?.audioBase64 || typeof body.audioBase64 !== 'string') {
    return Response.json({ error: 'Missing audio data.' }, { status: 400 });
  }

  if (env.AI) {
    try {
      const langCode = typeof body.language === 'string' && body.language !== 'en' ? body.language : undefined;
      const res = (await env.AI.run(VOICE_STT_MODEL, {
        audio: body.audioBase64,
        task: 'transcribe',
        vad_filter: true,
        initial_prompt:
          'Calfit wellness coaching: kg weights, dumbbell, squats, protein, calories, Hindi, Hinglish, Telugu, Tamil, Kannada, Marathi, Bengali, English.',
        ...(langCode ? { language: langCode } : {}),
      })) as { text?: string };
      if (res?.text && typeof res.text === 'string') {
        return Response.json({
          text: res.text.trim(),
          provider: 'whisper-large-v3-turbo',
        });
      }
    } catch {
      // Fall through
    }
  }

  return Response.json({ fallback: true, text: '' }, { status: 200 });
}

async function handleFoodScan(request: Request, env: WorkerEnv): Promise<Response> {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed.' }, { status: 405 });
  }

  const rate = checkRateLimit(request, 'food-scan', 12, 60_000);
  if (!rate.allowed) {
    return Response.json(
      { error: 'Too many scan requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const contentLength = Number(request.headers.get('Content-Length') ?? '0');
  if (contentLength > 2_600_000) {
    return Response.json({ error: 'Image must be under 2.5 MB.' }, { status: 413 });
  }

  let body: { imageBase64?: string; mimeType?: string };
  try {
    body = (await request.json()) as { imageBase64?: string; mimeType?: string };
  } catch {
    return Response.json({ error: 'Invalid request format.' }, { status: 400 });
  }

  if (!body.imageBase64 || typeof body.imageBase64 !== 'string') {
    return Response.json({ error: 'Missing image data.' }, { status: 400 });
  }

  // Ephemeral in-memory processing: image is NEVER written to disk or database
  if (env.AI) {
    try {
      const binaryString = atob(body.imageBase64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const result = await env.AI.run(FOOD_VISION_MODEL, {
        image: Array.from(bytes),
        prompt: FOOD_SCAN_PROMPT,
        max_tokens: 250,
      });

      const parsed = extractJsonPayload(result);
      if (parsed && typeof parsed.detectedItemsText === 'string') {
        return Response.json(
          {
            detectedItemsText: parsed.detectedItemsText,
            confidenceNote:
              typeof parsed.confidenceNote === 'string'
                ? parsed.confidenceNote
                : 'Approximate vision estimate—confirm portions before logging.',
          },
          { headers: { 'X-AI-Provider': 'cloudflare-llama-vision' } }
        );
      }
    } catch {
      // Fall back safely if Vision binding isn't enabled
    }
  }

  return Response.json(
    {
      fallback: true,
      confidenceNote:
        'Photo analyzed ephemerally (not stored). Confirm or type the visible foods below to match verified nutrition.',
    },
    { status: 200 }
  );
}

async function handleAccountDelete(request: Request, env: WorkerEnv): Promise<Response> {
  if (request.method !== 'DELETE') {
    return Response.json({ error: 'Method not allowed.' }, { status: 405 });
  }

  const rate = checkRateLimit(request, 'account-delete', 5, 60_000);
  if (!rate.allowed) {
    return Response.json(
      { error: 'Rate limit exceeded.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const user = await verifySupabaseUser(request, env);
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }

  if (!env.VITE_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return Response.json(
      { deletedAuthUser: false, message: 'Personal records wiped; admin auth key not configured.' },
      { status: 200 }
    );
  }

  const adminKey = env.SUPABASE_SERVICE_ROLE_KEY;
  const adminHeaders: Record<string, string> = { apikey: adminKey };
  if (!adminKey.startsWith('sb_secret_')) {
    adminHeaders.Authorization = `Bearer ${adminKey}`;
  }

  const delRes = await fetch(`${env.VITE_SUPABASE_URL}/auth/v1/admin/users/${user.id}`, {
    method: 'DELETE',
    headers: adminHeaders,
  });

  if (!delRes.ok) {
    return Response.json({ error: 'Unable to delete account.' }, { status: 500 });
  }

  return Response.json({ deletedAuthUser: true }, { status: 200 });
}

async function handleAdminHealth(request: Request, env: WorkerEnv): Promise<Response> {
  if (request.method !== 'GET') {
    return Response.json({ error: 'Method not allowed.' }, { status: 405 });
  }

  const user = await verifySupabaseUser(request, env);
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (!user.isAdmin) {
    return Response.json({ error: 'Forbidden: admin role required.' }, { status: 403 });
  }

  return Response.json({
    ok: true,
    aiConfigured: Boolean(env.AI || env.OLLAMA_BASE_URL),
    coachModel: COACH_PRIMARY_MODEL,
    serviceRoleConfigured: Boolean(env.SUPABASE_SERVICE_ROLE_KEY),
  });
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      const { allowed, corsHeaders } = validateOriginAndCors(request, env);
      if (!allowed) {
        return withSecurityHeaders(
          Response.json({ error: 'Origin not allowed.' }, { status: 403 })
        );
      }

      if (request.method === 'OPTIONS') {
        return withSecurityHeaders(new Response(null, { status: 204 }), corsHeaders);
      }

      let apiRes: Response;
      if (url.pathname === '/api/coach') {
        apiRes = await handleCoach(request, env);
      } else if (url.pathname === '/api/voice/tts') {
        apiRes = await handleVoiceTts(request, env);
      } else if (url.pathname === '/api/voice/stt') {
        apiRes = await handleVoiceStt(request, env);
      } else if (url.pathname === '/api/food-scan') {
        apiRes = await handleFoodScan(request, env);
      } else if (url.pathname === '/api/account/delete') {
        apiRes = await handleAccountDelete(request, env);
      } else if (url.pathname === '/api/admin/health') {
        apiRes = await handleAdminHealth(request, env);
      } else {
        apiRes = Response.json({ error: 'Endpoint not found.' }, { status: 404 });
      }

      return withSecurityHeaders(apiRes, corsHeaders);
    }

    if (env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      return withSecurityHeaders(assetRes);
    }

    return withSecurityHeaders(new Response('Not found', { status: 404 }));
  },
};
