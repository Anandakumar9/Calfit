# Design Research & Global Product Benchmarks

**Date reviewed:** 2026-11-30  
**Purpose:** Extract transferable interaction, accessibility, and visual-hierarchy principles from globally recognised fitness, nutrition, and platform-award products without copying proprietary UI, branding, or assets.

## 1. Benchmark Reviews

### Apple Design Awards 2025 (Finalists & Winners)
- **Source:** https://developer.apple.com/design/awards/2025/
- **Flows reviewed:** Product announcements and interaction descriptions for Train Fitness, Evolve, Mela, and CapWords.
- **What works well:**
  - *Train Fitness* reduces workout logging friction to near zero during active movement and designs specifically for inclusivity (accessible for low-vision users and diverse physical abilities).
  - *Evolve* pairs calm, supportive language with approachable self-care check-ins—never clinical or judgmental.
  - *Mela* keeps recipe/meal preparation focused by hiding secondary clutter while cooking.
  - *CapWords* turns complex information into playful, bite-sized moments of clarity.
- **Friction / issues to avoid:** Heavy hardware sensor assumptions (Apple Watch/AirPods-only flows) exclude Android and web users.
- **Transferable principle:** Make active workout and meal logging usable at arm's length with minimal typing, and keep tone encouraging and inclusive.

### Google Play Best of 2025
- **Source:** https://blog.google/products-and-platforms/platforms/google-play/best-apps-games-2025/ and https://play.google.com/store/editorial?id=mc_games_apps_cmp_bestof2025_fcp
- **Flows reviewed:** Multi-device adaptability (*Luminar*), anti-distraction habit design (*Focus Friend*), and cultural localisation trends.
- **What works well:** Interfaces dynamically re-anchor navigation between phones, tablets, and desktops (bottom nav on mobile → rail/sidebar on desktop). Warm, anti-distraction UX reduces bounce rates; cultural localisation goes beyond text translation to familiar regional foods and units.
- **Transferable principle:** Adaptive navigation (bottom bar on mobile, clean sidebar on desktop), zero-clutter daily focus, and authentic regional food support (e.g., Indian household staples alongside global foods).

### Platform Design Guidelines (Apple HIG & Material Design 3)
- **Sources:** https://developer.apple.com/design/human-interface-guidelines/ and https://m3.material.io/
- **Transferable principles:**
  - Minimum 44×44 px touch targets on interactive controls.
  - Semantic color roles (surface, elevated surface, primary, muted, semantic status) supporting Light + Dark themes cleanly.
  - Respect `prefers-reduced-motion` and keyboard focus visibility (WCAG 2.2 AA).

### MacroFactor
- **Source:** https://macrofactorapp.com/ and https://help.macrofactorapp.com/en/articles/247-introduction-to-check-ins-and-coaching-modules
- **Flows reviewed:** Dashboard, food search/quick-add, weekly check-ins, weight-trend smoothing.
- **What works well:** **Adherence-neutral design**—never flashes angry red warnings when a user eats over target; treats logs as neutral information. Separates 7-day smoothed weight trend from noisy daily scale fluctuations.
- **Friction observed:** Dense data layout can feel intimidating to first-time beginners.
- **What we implement differently:** Keep MacroFactor's adherence-neutral philosophy and 7-day rolling weight trend, but wrap it in a calmer, beginner-friendly daily hierarchy ("Next useful action" first, deep detail on tap).

### Cronometer
- **Source:** https://cronometer.com/
- **Flows reviewed:** Verified food search, nutrient breakdown, custom foods.
- **What works well:** Transparent data-source badges (e.g., USDA / NIN-ICMR vs custom/estimated) build immediate trust.
- **Friction observed:** Overwhelming 80+ micronutrient tables on initial screens.
- **What we implement differently:** Surface verified source badges and uncertainty notes clearly, while keeping the daily dashboard focused on calories, protein, carbs, fat, and fibre.

### Lose It! & Lifesum
- **Sources:** https://www.loseit.com/ and https://lifesum.com/
- **Flows reviewed:** Onboarding wizards, meal-slot cards (Breakfast/Lunch/Dinner/Snack), one-tap water logging, visual warmth.
- **What works well:** Conversational, step-by-step onboarding with visible progress; structured daily meal slots; warm lifestyle aesthetic instead of sterile spreadsheets.
- **Friction observed:** Aggressive upsell paywalls and red "over budget" indicators in some mainstream trackers.
- **What we implement differently:** Zero paywalls in core tracking, zero red shame bars, and completely free/transparent explanations of every number.

## 2. Prioritised Design Comparison Matrix

| Capability | MacroFactor | Cronometer | Lifesum | Fitwise MVP Decision |
|---|---|---|---|---|
| Tone on missed targets | Neutral | Neutral | Mixed | Strictly adherence-neutral & supportive |
| Food source transparency | High | Very High | Moderate | Show source + "Measured / Sourced / Estimated" badge |
| Regional food support (e.g., India) | Moderate | Moderate | Low | Curated Indian + Global catalogue with local names |
| Active workout UX | Separate app | No | Basic | Built-in arm's-length logger + readiness adaptation |
| Onboarding friction | Moderate | Moderate | Low | Progressive 6-step wizard, skippable optional fields, autosave |
| AI role | Food describe | Minimal | Meal ideas | Quiet, explainable hybrid engine (never chatbot slop) |
