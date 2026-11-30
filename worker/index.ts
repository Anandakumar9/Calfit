import {
  checkRateLimit,
  validateOriginAndCors,
  verifySupabaseUser,
  withSecurityHeaders,
  type WorkerEnv,
} from './security';

const COACH_SYSTEM_PROMPT = `You are Calfit, a supportive general fitness, nutrition, and wellness assistant.
You are not a doctor, dietitian, or therapist. Use only the user's anonymized context and approved IDs.
If the user lists ingredients on hand (e.g. brown bread, eggs, milk), suggest practical, quick, healthy home-cooked combinations while strictly excluding declared allergens.
Never diagnose, prescribe medication, recommend steroids/SARMs, or encourage extreme dieting or unsafe exercise.
Return ONLY valid JSON matching:
{
  "summary": string,
  "recommendations": string[],
  "assumptions": string[],
  "safetyNotes": string[],
  "sourceIds": string[],
  "recommendedFoodIds": string[],
  "recommendedExerciseIds": string[],
  "needsUserConfirmation": true
}`;

const FOOD_SCAN_PROMPT = `Identify visible food items and rough portion guesses from this image.
Never claim hidden oils/butter/sugar are exact. Never diagnose or give medical advice.
Return ONLY valid JSON:
{
  "detectedItemsText": string,
  "confidenceNote": string
}`;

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
  if (contentLength > 8192) {
    return Response.json({ error: 'Request payload too large.' }, { status: 413 });
  }

  let body: { question?: string; anonymizedContext?: Record<string, unknown> };
  try {
    body = (await request.json()) as { question?: string; anonymizedContext?: Record<string, unknown> };
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (!body?.question || typeof body.question !== 'string' || body.question.trim().length < 2 || body.question.length > 500) {
    return Response.json({ error: 'Question must be 2 to 500 characters.' }, { status: 400 });
  }

  const userPrompt = JSON.stringify({
    question: body.question.trim(),
    context: body.anonymizedContext ?? {},
  });

  if (env.AI) {
    try {
      const result = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
        messages: [
          { role: 'system', content: COACH_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 450,
      });
      if (result?.response) {
        const jsonMatch = result.response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return new Response(jsonMatch[0], {
            headers: {
              'Content-Type': 'application/json',
              'X-AI-Provider': 'cloudflare-llama-3.2-3b',
            },
          });
        }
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
          model: 'llama3.2:3b',
          stream: false,
          format: 'json',
          messages: [
            { role: 'system', content: COACH_SYSTEM_PROMPT },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (ollamaRes.ok) {
        const data = (await ollamaRes.json()) as { message?: { content?: string } };
        if (data.message?.content) {
          return new Response(data.message.content, {
            headers: {
              'Content-Type': 'application/json',
              'X-AI-Provider': 'ollama-llama-3.2-3b',
            },
          });
        }
      }
    } catch {
      // Fall through cleanly
    }
  }

  return Response.json({ fallback: true }, { status: 200 });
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

      const result = await env.AI.run('@cf/meta/llama-3.2-11b-vision-instruct', {
        image: Array.from(bytes),
        prompt: FOOD_SCAN_PROMPT,
        max_tokens: 250,
      });

      const rawText = result?.response || result?.description || '';
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return new Response(jsonMatch[0], {
          headers: {
            'Content-Type': 'application/json',
            'X-AI-Provider': 'cloudflare-llama-3.2-11b-vision',
          },
        });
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
