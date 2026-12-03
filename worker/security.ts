// Server-side security utilities for Cloudflare Worker API endpoints

export interface WorkerEnv {
  ASSETS?: { fetch: (req: Request) => Promise<Response> };
  AI?: {
    run: (
      model: string,
      input: Record<string, unknown>
    ) => Promise<
      | {
          response?: string | Record<string, unknown>;
          description?: string;
          text?: string;
          choices?: Array<{ message?: { content?: string | null } }>;
        }
      | ReadableStream<Uint8Array>
      | Uint8Array
      | ArrayBuffer
      | Response
    >;
  };
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  OLLAMA_BASE_URL?: string;
  ALLOWED_ORIGINS?: string;
}

export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://*.supabase.co; img-src 'self' data: blob: https://cdn.jsdelivr.net; media-src 'self' blob: data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self';",
};

// Sliding-window in-memory rate limiter per Worker isolate (IP + route key)
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(
  request: Request,
  routeKey: string,
  maxRequests = 20,
  windowMs = 60_000
): { allowed: boolean; retryAfterSeconds: number } {
  const ip =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'local';
  const key = `${routeKey}:${ip}`;
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateBuckets.set(key, timestamps);
    return { allowed: false, retryAfterSeconds };
  }

  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Enforces strict same-origin or explicitly allow-listed CORS.
 * Rejects arbitrary third-party cross-origin requests.
 */
export function validateOriginAndCors(
  request: Request,
  env: WorkerEnv
): { allowed: boolean; corsHeaders: Record<string, string> } {
  const origin = request.headers.get('Origin');
  const reqOrigin = new URL(request.url).origin;

  if (!origin) {
    // Same-origin non-CORS or server check
    return { allowed: true, corsHeaders: {} };
  }

  const configured = (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const isLocalDev = origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:');
  const isAllowed = origin === reqOrigin || configured.includes(origin) || isLocalDev;

  if (!isAllowed) {
    return { allowed: false, corsHeaders: {} };
  }

  return {
    allowed: true,
    corsHeaders: {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      Vary: 'Origin',
    },
  };
}

export function withSecurityHeaders(
  response: Response,
  extraHeaders: Record<string, string> = {}
): Response {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    headers.set(k, v);
  }
  for (const [k, v] of Object.entries(extraHeaders)) {
    headers.set(k, v);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function verifySupabaseUser(
  request: Request,
  env: WorkerEnv
): Promise<{ id: string; email?: string; isAdmin: boolean } | null> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const supabaseUrl = env.VITE_SUPABASE_URL;
  const apiKey = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !apiKey || !token) return null;

  const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: apiKey,
    },
  });
  if (!res.ok) return null;

  const user = (await res.json()) as {
    id?: string;
    email?: string;
    app_metadata?: { role?: string };
  };
  if (!user.id) return null;

  return {
    id: user.id,
    email: user.email,
    isAdmin: user.app_metadata?.role === 'admin',
  };
}
