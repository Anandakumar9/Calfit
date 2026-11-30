# Calfit

Calm, evidence-informed fitness, nutrition, hydration, sleep, and wellness companion built with React, TypeScript, Tailwind CSS, Supabase (PostgreSQL + Auth + Row Level Security), and Cloudflare Workers + Workers AI (`https://calfit.anandakumargutti.workers.dev`).

> **Important:** Calfit is a general wellness companion for adults 18+—not a medical device or clinical service.

## Prerequisites
- Node.js `22+` and npm
- A free [Supabase](https://supabase.com/) project (already provisioned in `.env.local` for local dev with the `Calfit` project)
- Optional: A free [Cloudflare Pages](https://pages.cloudflare.com/) account for deploying the app + `/api/coach` Workers AI function

## Local Setup & Run
1. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (never add service-role keys to `.env.local`).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## Tests & Verification
- Type check: `npm run lint`
- Unit & integration tests: `npm test`
- Production build: `npm run build`

## Database Migrations
All SQL schema and RLS migrations are in `supabase/migrations/` (and applied to the `Calfit` Supabase project):
- `001_milestone1_core.sql` — `profiles`, `user_preferences`, `targets`, `body_metrics`, `audit_events`
- `002_milestone2_trackers.sql` — `water_logs`, `sleep_logs`, `wellness_checkins`, `habit_definitions`, `habit_logs`, `daily_activity_logs`
- `003_milestone3_food.sql` — `meal_logs`, `meal_plans`
- `004_milestone4_workouts.sql` — `workout_plans`, `workout_logs`, `workout_recommendations`
- `005_milestone5_6_governance.sql` — `content_sources` (admin writes gated by `app_metadata.role = 'admin'`)
- `006_milestone7_dpdp_pwa.sql` — `consent_version`, `consent_given_at` on `profiles`

## Enabling Free OAuth Sign-In (Google, Slack, GitHub, Apple)
1. In **Supabase Dashboard → Authentication → Providers**, enable **Google**, **Slack (OIDC)**, **GitHub** (₹0), and **Apple** (requires an Apple Developer account) with their OAuth Client ID & Secret.
2. Add redirect URLs in **Supabase → Authentication → URL Configuration**:
   - `https://calfit.anandakumargutti.workers.dev/**` (production)
   - `http://localhost:5173/**` (local dev)
3. See [docs/dpdp-and-compliance-checklist.md](docs/dpdp-and-compliance-checklist.md) for DPDP Act 2023 and OAuth consent screen steps.

## Installing on Android / iOS (Free Chrome PWA)
- Once deployed over HTTPS on Cloudflare Workers, users on Android Chrome can tap **Install app** (or Profile → **Install Calfit app**), and iOS Safari users can tap **Share → Add to Home Screen**—with zero App Store or Play Store fees.

## Deploying to Cloudflare Workers & Static Assets (₹0 Free Tier — Default)
1. Push your repository to GitHub (`Anandakumar9/Calfit`).
2. In **Cloudflare Dashboard → Workers & Pages → Create → Import a repository**:
   - Name the project **`calfit`** (must match `name = "calfit"` in `wrangler.toml`).
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy` (default)
   - If Cloudflare shows *"error occurred while installing tools or dependencies"*, set `NODE_VERSION = 22` in Cloudflare Variables and click **Clear build cache** before retrying (`.nvmrc` and `.node-version` are also included).
3. Add environment variables in Cloudflare Worker Settings → **Variables and Secrets**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - Optional server-only secret for full Auth user deletion: `SUPABASE_SERVICE_ROLE_KEY`
4. To enable free-tier open-source AI (`@cf/meta/llama-3.2-3b-instruct` + Vision `@cf/meta/llama-3.2-11b-vision-instruct`, 10,000 neurons/day) on `/api/coach` and `/api/food-scan`, bind **Workers AI** to the variable name `AI` in Cloudflare Dashboard → Settings → Bindings (or uncomment `[ai]` in `wrangler.toml`).
5. Security headers, strict CSP, CORS validation, and rate limiting are enforced automatically by `worker/index.ts` and `public/_headers`.
