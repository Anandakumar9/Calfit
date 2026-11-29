// Cloudflare Pages Function: POST /api/coach
// Runs lightweight open-source Meta Llama 3.2 3B Instruct via Cloudflare Workers AI (or Ollama / deterministic fallback).

interface Env {
  AI?: {
    run: (model: string, input: { messages: Array<{ role: string; content: string }>; max_tokens?: number }) => Promise<{ response?: string }>;
  };
  OLLAMA_BASE_URL?: string;
}

const SYSTEM_PROMPT = `You are a supportive general fitness and wellness education assistant for Fitwise.
You are not a doctor, dietitian, or therapist. Use only the user's anonymized context and approved IDs.
Never diagnose, prescribe medication, recommend steroids/SARMs, or encourage extreme dieting or unsafe exercise.
Respect allergens and movement limitations as hard constraints. Do not invent nutrition numbers or citations.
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

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    const body = (await context.request.json()) as {
      question?: string;
      anonymizedContext?: {
        primaryGoal?: string;
        experience?: string;
        dietaryPattern?: string;
        allergens?: string[];
        equipment?: string[];
        eligibleFoodIds?: string[];
        eligibleExerciseIds?: string[];
      };
    };

    if (!body?.question || typeof body.question !== 'string' || body.question.length > 500) {
      return Response.json({ error: 'Invalid question length.' }, { status: 400 });
    }

    const userPrompt = JSON.stringify({
      question: body.question,
      context: body.anonymizedContext ?? {},
    });

    // 1. Prefer Cloudflare Workers AI (@cf/meta/llama-3.2-3b-instruct) when deployed on Cloudflare
    if (context.env.AI) {
      const result = await context.env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 450,
      });

      if (result?.response) {
        const jsonMatch = result.response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return new Response(jsonMatch[0], {
            headers: { 'Content-Type': 'application/json', 'X-AI-Provider': 'cloudflare-llama-3.2-3b' },
          });
        }
      }
    }

    // 2. Optional self-hosted Ollama open-source fallback
    if (context.env.OLLAMA_BASE_URL) {
      const ollamaRes = await fetch(`${context.env.OLLAMA_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama3.2:3b',
          stream: false,
          format: 'json',
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (ollamaRes.ok) {
        const data = (await ollamaRes.json()) as { message?: { content?: string } };
        if (data.message?.content) {
          return new Response(data.message.content, {
            headers: { 'Content-Type': 'application/json', 'X-AI-Provider': 'ollama-llama-3.2-3b' },
          });
        }
      }
    }

    // 3. Signal client to use deterministic rule-based response
    return Response.json({ fallback: true }, { status: 200 });
  } catch {
    return Response.json({ fallback: true }, { status: 200 });
  }
};
