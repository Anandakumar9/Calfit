# Architecture Decision Record (ADR-001)

**Date:** 2026-11-30  
**Status:** Proposed for Milestone 1 Execution  

## 1. Repository Inspection Summary
- **Existing files:** `fitness_wellness_global_master_prd_v3.md` (Master PRD, 2,672 lines).
- **Existing framework / database / deployment:** None yet (greenfield workspace).
- **Local environment:** Windows, Node.js `v22.20.0`, npm `10.9.3`, Git `2.52.0`, Vercel CLI installed globally.

## 2. Stack Comparison

| Option | Build Complexity | Free Hosting & Commercial Use | Offline / PWA | Server AI Compatibility | Maintenance Burden |
|---|---|---|---|---|---|
| **React + TypeScript + Vite + Cloudflare Pages + Supabase** *(Selected)* | Low | **₹0** (Cloudflare Pages Free permits commercial use; Supabase Free Postgres + Auth) | Excellent (`vite-plugin-pwa` + local fallback) | **Native Cloudflare Workers AI** (`@cf/meta/llama-3.2-3b-instruct`, 10k free neurons/day) | Low — single TypeScript codebase |
| Next.js + Vercel | Medium | Vercel Hobby is documented for *non-commercial* personal use | Moderate | Requires external AI key or separate inference endpoint | Medium (SSR/Edge hydration overhead) |
| Expo / React Native | High | App Store ($99/yr) & Play Store ($25) fees | Excellent | Requires separate backend API | High for solo MVP |
| Flutter | High | Store fees apply | Excellent | Requires separate backend API | High (separate Dart stack) |

## 3. Selected Architecture
1. **Frontend (`src/`):** React 19 + TypeScript + Vite + Tailwind CSS v4 + Radix UI primitives + Lucide React + React Hook Form + Zod + TanStack Query + Recharts (code-split).
2. **Backend API (`functions/api/` + `server/`):**
   - Production: **Cloudflare Pages Functions** (Hono router) handling privileged validation, rate limiting, account export/deletion, and **Cloudflare Workers AI** inference.
   - Local Development & Automated Testing: **Node 22 Express/Hono dev server backed by built-in `node:sqlite`** mirroring the exact PostgreSQL schema when Supabase keys are not yet configured—allowing 100% real persistence, real auth (scrypt password hashing + signed HttpOnly session cookies), and automated integration tests immediately at ₹0.
   - Production Database & Auth: **Supabase Auth + PostgreSQL + Row Level Security (RLS)** via migrations in `supabase/migrations/`.
3. **Hybrid Personalisation & AI Layer (`src/engine/` + `functions/api/coach`):**
   - Pure deterministic TypeScript engines calculate BMI, BMR (Mifflin–St Jeor), TDEE, macro splits, hydration baselines, workout weekly splits, daily readiness adjustments, and double progression.
   - Lightweight open-source AI (`@cf/meta/llama-3.2-3b-instruct` on Cloudflare Workers AI, or Ollama `llama3.2:3b` locally) runs **only server-side** with compact anonymised payloads and strict Zod JSON schema validation to generate plain-language explanations and select catalogue-approved swaps. If AI is unavailable or disabled, deterministic explanations run instantly with zero degradation.

## 4. Folder Structure
```text
calfit/
├── docs/                          # Research, ADR, security, budget, test reports
├── supabase/migrations/           # PostgreSQL schema + RLS policies
├── functions/                     # Cloudflare Pages Functions (API + Workers AI)
├── server/                        # Local Node dev server (mirrors API + node:sqlite for local runs)
├── src/
│   ├── components/ui/             # Reusable accessible design-system primitives
│   ├── components/layout/         # AppShell (mobile bottom nav + desktop rail)
│   ├── config/                    # Brand config, safety thresholds, feature flags
│   ├── data/                      # Curated food & exercise catalogues + sources
│   ├── engine/                    # Pure deterministic calculations, planner, readiness, progression
│   ├── schemas/                   # Shared Zod validation schemas (client + server)
│   ├── services/                  # Typed API client & persistence adapters
│   ├── pages/                     # Route screens (Landing, Auth, Onboarding, Dashboard, etc.)
│   └── styles/                    # Design tokens (light/dark CSS variables)
└── tests/                         # Unit, integration, security/RLS & Playwright E2E tests
```
