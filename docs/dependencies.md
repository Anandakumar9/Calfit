# Approved Dependencies & Licenses

Every package is audited before installation for license compatibility (no GPL-3.0 code copied), active maintenance, and bundle size.

| Package | Role | License | Justification |
|---|---|---|---|
| `react`, `react-dom` | UI library | MIT | Core frontend framework |
| `react-router-dom` | Client routing | MIT | Lightweight routing & route-level code splitting |
| `tailwindcss`, `@tailwindcss/vite` | Utility styling | MIT | Semantic token styling + dark mode |
| `lucide-react` | Iconography | ISC | Crisp, consistent 1.75px line icons |
| `@radix-ui/react-dialog`, `@radix-ui/react-tabs`, `@radix-ui/react-switch`, `@radix-ui/react-tooltip` | Accessible UI primitives | MIT | WCAG 2.2 AA keyboard & screen-reader primitives |
| `zod` | Runtime schema validation | MIT | Shared validation across UI forms, API routes, and AI JSON outputs |
| `react-hook-form`, `@hookform/resolvers` | Form state & validation | MIT | Low-rerender multi-step onboarding & logging forms |
| `@tanstack/react-query` | Server state & caching | MIT | Reliable fetch, optimistic updates with safe rollback, retry states |
| `recharts` | Data visualisation | MIT | Responsive progress charts (lazy-loaded on Progress route only) |
| `@supabase/supabase-js` | Auth & Postgres client | MIT | Managed auth + RLS database access |
| `hono` | Lightweight API router | MIT | Runs identically on Cloudflare Pages Functions and Node 22 local server |
| `vitest`, `@testing-library/react`, `jsdom` | Unit & component tests | MIT | Fast verification of calculations, safety rules & forms |
| `@playwright/test` | End-to-end browser tests | Apache-2.0 | Mobile & desktop viewport testing |
