# AGENTS.md — Fitwise Project Operating Instructions

## Product & Master Specification
- Master PRD: `fitness_wellness_global_master_prd_v3.md` (Parts A–M).
- Working product name: **Fitwise** (branding configurable in `src/config/brand.ts`).
- Core promise: Calm, trustworthy, evidence-informed fitness, nutrition, hydration, sleep, and wellness companion—**not** a medical device or hormone-manipulation product.

## Non-Negotiable Principles
1. **Safety first:** No diagnoses, no prescriptions, no steroids/SARMs, no extreme deficits, no eating-disorder triggers.
2. **Allergens are hard exclusions:** Never suggest foods containing declared allergens; mark uncertain nutrition as approximate.
3. **Deterministic engine first, AI second:** BMR, TDEE, macros, workout safety eligibility, readiness rules, and double progression run in pure, unit-tested TypeScript functions. AI only explains approved results or ranks catalogue-verified IDs using strict JSON schemas.
4. **Graceful degradation:** Every core flow works 100% offline/without an AI API configured.
5. **Privacy & Security:** RLS on every user-owned Postgres table, no secrets in client code, scrypt/Argon2id (never plain SHA-256) if server hashes passwords, no sensitive health notes in logs/analytics.
6. **Adherence-neutral UX:** Never punish missed goals with red warning bars, shame copy, or coercive streak resets.
7. **Token & cost discipline:** Keep changes small and focused; reuse `src/components/ui` primitives and semantic CSS tokens; do not generate mock demos or fake buttons.

## Chosen Stack (Free-First)
- **Frontend:** React + TypeScript + Vite + Tailwind CSS + Radix/shadcn-style accessible components + Lucide icons + React Hook Form + Zod + TanStack Query + Recharts (lazy-loaded on chart routes).
- **Backend / API:** Cloudflare Pages Functions (Hono or lightweight TypeScript handlers) + local Node 22 dev server (`node:sqlite` dev mode when Supabase env vars are absent) so every feature works end-to-end locally and in production.
- **Database & Auth:** Supabase Auth + PostgreSQL + Row Level Security (SQL migrations in `supabase/migrations/`).
- **Lightweight Open-Source AI:** Cloudflare Workers AI (`@cf/meta/llama-3.2-3b-instruct`, 10,000 free neurons/day) with Ollama/local OpenAI-compatible fallback and deterministic rule-based explanation fallback.
- **Testing:** Vitest (unit & integration), Testing Library, Playwright (E2E mobile + desktop).

## Current Milestone
- **Active:** Milestones 0–8 complete & tested (`14` test files, `51` tests passing, `0` npm vulnerabilities, `0` Supabase security lints, `wrangler deploy --dry-run` verified). Includes hardened `worker/index.ts`, center AI Voice/Text/Camera Avatar, DPDP consent, OAuth, and PWA.
- Update `docs/implementation-status.md` after every milestone.
