# Testing & QA Checklist

## Automated Tests (Run at every milestone)
- [ ] **Calculations (`tests/unit/calculations.test.ts`):** BMI, Mifflin–St Jeor (male/female/not-provided), TDEE multipliers, conservative deficits/surpluses, underweight/minor safety blocks, macro calorie reconciliation, metric/imperial conversions.
- [ ] **Validation (`tests/unit/schemas.test.ts`):** Rejects underage (<18), implausible height/weight, missing required fields; accepts skipped optional fields.
- [ ] **API & Persistence (`tests/integration/api.test.ts`):** Sign up, login, onboarding save, target recalculation & confirmation, dashboard aggregation across timezone boundaries, cross-user isolation (User A cannot read User B).
- [ ] **E2E Browser (`tests/e2e/`):** Mobile (`390×844`) and Desktop (`1280×800`) flows with Playwright—no horizontal overflow, keyboard navigation, saved state survives page refresh.

## Manual & Release Gates
- [ ] Allergen exclusion verification (no meal ever violates declared allergens).
- [ ] Readiness & workout safety verification (12 test personas from PRD Section 59).
- [ ] Reduced-motion check (`prefers-reduced-motion: reduce`).
- [ ] No secrets in `dist/` client bundle.
