# Workout Personalisation & Safety Test Report

**Test Suite:** `tests/unit/workoutEngine.test.ts` + `tests/integration/workoutFlow.test.tsx`  
**PRD Coverage:** Sections 50–62 (All 12 test personas + Double Progression + Deterministic Stability)

## Verified Assertions
1. **Equipment Isolation:** Bodyweight-only users never receive barbell, leg-press, or gym-machine exercises.
2. **Contraindication Exclusion:** Users with `knee_discomfort` and `shoulder_overhead_limit` never receive squats/lunges or overhead presses/lat pulldowns.
3. **Beginner Safety:** Beginners and returning lifters receive conservative full-body templates (`2` working sets, `3–4 RIR`) and no advanced lifts.
4. **Daily Activity Cap:** Selecting `7` training days mixes `<= 3` resistance days with walking/mobility & rest rather than daily intense lifting.
5. **Readiness & Recovery Adaptation:**
   - Low sleep + low energy reduces working sets without fabricating medical claims.
   - Reported muscle soreness rotates away from sore muscle groups (or shifts to gentle mobility).
   - Reported cycle symptoms adjust session volume supportively when voluntarily flagged by the user.
   - Sharp pain / acute symptoms immediately pause the workout and show medical escalation guidance.
   - Missed workouts resume normally without punitive double volume.
6. **Clinician Restriction Gate:** Limits programming strictly to gentle locomotion & mobility pending clinician clearance.
7. **Deterministic Reproducibility:** Refreshing or regenerating with identical inputs yields the exact same plan.
8. **Double Progression:** Reaching top reps across completed sets suggests a small increment requiring explicit user confirmation.
