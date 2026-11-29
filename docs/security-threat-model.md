# Security Threat Model

**Last updated:** 2026-11-30  
**Reference:** OWASP ASVS & OWASP Password Storage Cheat Sheet

## 1. Sensitive Assets
- Authentication credentials & session tokens.
- Personal body metrics (age, weight, height, optional sex-for-formula).
- Sensitive wellness logs (food diaries, sleep, stress, mood, optional reproductive-health notes, medical screening flags).

## 2. Trust Boundaries
1. **Browser (Untrusted Client):** Holds only public anon keys and user session cookie/token. Never receives `SUPABASE_SERVICE_ROLE_KEY` or AI provider keys.
2. **Serverless API (`functions/api/`):** Validates every payload with Zod, enforces rate limits, checks user authentication, strips sensitive free-text before AI calls, and logs only non-PII event metadata.
3. **Database (Supabase PostgreSQL):** Enforces Row Level Security (`auth.uid() = user_id`) on every user-owned table so User A can never read or mutate User B's rows even if an API bug occurs.

## 3. Cryptography & Authentication Controls
- **Production Auth:** Managed by Supabase Auth (bcrypt/scrypt managed internally, secure JWT rotation, email verification, password reset).
- **Local Dev Mode Auth:** Uses Node `crypto.scrypt` with 16-byte random CSPRNG salts and timing-safe comparison (`crypto.timingSafeEqual`) + HMAC-SHA256 signed `HttpOnly; SameSite=Lax` session cookies. **Plain SHA-256 is never used for passwords.**
- **Admin Access:** Verified server-side role claim (`app_metadata.role === 'admin'`), never hidden-UI security.

## 4. AI & Privacy Controls
- Free-text stress/mood notes and medical disclosures are **never** sent to external AI endpoints.
- AI coach receives only minimal anonymised numeric/enum context + approved catalogue IDs.
- Every AI output is validated against a strict Zod schema; invented IDs or out-of-range targets are rejected.
- Full JSON data export (`POST /api/account/export`) and permanent account deletion (`DELETE /api/account`) are mandatory MVP endpoints.

## 5. Logging Policy & Limitations
- Never log passwords, session tokens, weight, food diaries, or stress notes.
- Free-tier hosting limitation: Supabase Free pauses inactive projects after 7 days and has no automatic daily backups—mitigated by user JSON export and documented manual DB export procedure.
