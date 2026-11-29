# Design Decisions & Original Design System

**Last updated:** 2026-11-30  
**Target Standard:** WCAG 2.2 AA, Mobile-first PWA, Calm Editorial Wellness Aesthetic

## 1. Visual Direction ("Warm Mineral & Sage")
Instead of sterile clinical blue or aggressive neon gym dark-mode, Fitwise uses a **warm mineral paper palette** with a **restrained botanical sage-teal accent** and **warm amber/terracotta** for secondary highlights:
- **Default Light Theme:** Warm alabaster background (`#F8F7F4`), crisp pure-white elevated cards (`#FFFFFF`), deep charcoal ink (`#18201D`) for high-contrast readability, muted slate (`#5B6762`), hairline borders (`#E4E2DC`).
- **Dark Theme:** Deep mineral slate (`#111614`), elevated card surface (`#19211E`), soft off-white text (`#F2F4F2`), adjusted sage-mint accent (`#4FB596`) preserving > 4.5:1 contrast.
- **Primary Accent:** Deep Sage Teal (`#1E7A62` in light mode, `#4FB596` in dark mode) — calm, optimistic, trustworthy.
- **Adherence-Neutral Progress:** Progress bars and rings use sage teal / warm neutral tones. Exceeding or missing a calorie or step target shifts to a calm amber/slate note ("+140 kcal above estimate") rather than punitive red alerts. True red (`#C94A4A`) is reserved strictly for validation errors, allergen warnings, and urgent safety notices.

## 2. Typography & Numeric Clarity
- **Display & Headings:** `Plus Jakarta Sans` (clean geometric warmth, excellent legibility).
- **Body & Controls:** `Inter` / system UI fallback for crisp performance.
- **Numeric Metrics:** `tabular-nums` on all calorie, macro, weight, timer, and set counters so numbers never jitter as values update.

## 3. Navigation & Layout Architecture
- **Mobile (< 768 px):** Sticky clean top header (Greeting / Date / Quick Theme or Profile) + **5-tab Bottom Navigation** (`Home`, `Plan`, `Track`, `Progress`, `Profile`) with >= 44×44 px touch targets and safe-area padding.
- **Desktop (>= 768 px):** Fixed left Navigation Rail (`240 px` expanded) + max-width `1120 px` centered content canvas so screens never stretch awkwardly on wide monitors.
- **Single-Focus Rule:** Each screen highlights 1–2 primary actions first (e.g., on Dashboard: Today's Readiness/Workout CTA + Quick Log Bar for Water/Meal/Sleep), avoiding grids of 15 competing buttons.

## 4. Core Component Rules
- Every interactive control supports default, hover, focus-visible ring, active, disabled, and loading states.
- All icons use `lucide-react` at consistent `1.75` stroke weight; icon-only buttons always include `aria-label`.
- Motion uses subtle CSS/Motion transitions (`150–220 ms`, `cubic-bezier(0.22, 1, 0.36, 1)`) and honours `@media (prefers-reduced-motion: reduce)`.
- All estimates display an explicit **"Estimate"** badge and expandable **"How was this calculated?"** drawer showing exact formulas and assumptions.
