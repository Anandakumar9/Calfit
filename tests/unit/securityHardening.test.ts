import { describe, expect, it } from 'vitest';
import { sanitizePlainText, sanitizeSingleLine } from '../../src/utils/sanitize';
import { buildMealIdeaFromPrompt } from '../../src/engine/mealIdeas';
import worker from '../../worker/index';
import { checkRateLimit, validateOriginAndCors } from '../../worker/security';

describe('XSS & form input sanitization', () => {
  it('strips HTML tags and control characters from user text', () => {
    expect(sanitizePlainText('<script>alert(1)</script>Hello\u0007')).toBe('alert(1)Hello');
    expect(sanitizeSingleLine('Line1\nLine2 <b>bold</b>')).toBe('Line1 Line2 bold');
  });
});

describe('Healthy ingredient meal-idea suggestions', () => {
  it('suggests egg-milk pan toast for "brown bread, two eggs, and some milk" and flags allergies', () => {
    const idea = buildMealIdeaFromPrompt(
      'I want to make breakfast. I had these items: brown bread, two eggs, and some milk',
      []
    );
    expect(idea).not.toBeNull();
    expect(idea!.title).toContain('Pan-Toast');
    expect(idea!.steps.join(' ').toLowerCase()).toContain('whisk');
    expect(idea!.estimatedNutrition.caloriesKcal).toBeGreaterThan(200);

    const withAllergy = buildMealIdeaFromPrompt(
      'brown bread, two eggs, and some milk',
      ['Eggs']
    );
    expect(withAllergy!.allergenWarnings).toContain('Eggs');
  });
});

describe('Worker API security: CORS, rate limits, admin protection & security headers', () => {
  it('rejects untrusted cross-origin requests and allows same-origin', () => {
    const evilReq = new Request('https://calfit.workers.dev/api/coach', {
      method: 'POST',
      headers: { Origin: 'https://evil-attacker.example' },
    });
    expect(validateOriginAndCors(evilReq, {}).allowed).toBe(false);

    const sameReq = new Request('https://calfit.workers.dev/api/coach', {
      method: 'POST',
      headers: { Origin: 'https://calfit.workers.dev' },
    });
    expect(validateOriginAndCors(sameReq, {}).allowed).toBe(true);
  });

  it('enforces sliding-window rate limits per IP and route', () => {
    const req = new Request('https://calfit.workers.dev/api/coach', {
      headers: { 'CF-Connecting-IP': '203.0.113.55' },
    });
    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit(req, 'test-route', 3, 60_000).allowed).toBe(true);
    }
    const blocked = checkRateLimit(req, 'test-route', 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });

  it('protects admin and account-deletion routes from unauthenticated calls and applies security headers', async () => {
    const adminRes = await worker.fetch(
      new Request('https://calfit.workers.dev/api/admin/health', { method: 'GET' }),
      {}
    );
    expect(adminRes.status).toBe(401);
    expect(adminRes.headers.get('X-Frame-Options')).toBe('DENY');
    expect(adminRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(adminRes.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");

    const delRes = await worker.fetch(
      new Request('https://calfit.workers.dev/api/account/delete', { method: 'DELETE' }),
      {}
    );
    expect(delRes.status).toBe(401);
  });
});
