import { EXERCISE_CATALOG, type ExerciseCatalogItem } from '../data/exercises';

export interface EligibilityContext {
  equipment: string[];
  movementLimitations: string[];
  trainingExperience: 'beginner' | 'returning' | 'intermediate' | 'advanced';
  hasClinicianRestriction?: boolean;
  isMinor?: boolean;
  isPregnantOrBreastfeeding?: boolean;
  dislikedExerciseIds?: string[];
}

/**
 * Deterministic safety & equipment filter.
 * Guarantees excluded movements, unowned equipment, and high-complexity beginner lifts are filtered out.
 */
export function filterEligibleExercises(
  ctx: EligibilityContext,
  catalog: ExerciseCatalogItem[] = EXERCISE_CATALOG
): { eligible: ExerciseCatalogItem[]; excludedReasons: Record<string, string> } {
  const owned = new Set(ctx.equipment.length > 0 ? ctx.equipment : ['bodyweight']);
  // Full gym implies access to dumbbells, barbells, bench, cardio machines
  if (owned.has('full_gym')) {
    owned.add('dumbbells');
    owned.add('barbell_plates');
    owned.add('bench');
    owned.add('pullup_bar');
    owned.add('cardio_machine');
  }
  owned.add('bodyweight');

  const limitations = new Set(ctx.movementLimitations);
  const disliked = new Set(ctx.dislikedExerciseIds ?? []);
  const isNoviceOrReturning =
    ctx.trainingExperience === 'beginner' || ctx.trainingExperience === 'returning';
  const lowRiskOnly = Boolean(ctx.hasClinicianRestriction || ctx.isMinor || ctx.isPregnantOrBreastfeeding);

  const eligible: ExerciseCatalogItem[] = [];
  const excludedReasons: Record<string, string> = {};

  for (const ex of catalog) {
    if (disliked.has(ex.id)) {
      excludedReasons[ex.id] = 'Marked as avoided/disliked by user';
      continue;
    }

    // Check equipment match
    const hasEquipment = ex.equipmentRequired.some((req) => owned.has(req));
    if (!hasEquipment) {
      excludedReasons[ex.id] = `Requires equipment not in user profile (${ex.equipmentRequired.join(', ')})`;
      continue;
    }

    // Check movement limitations / contraindications
    const hitLimit = ex.contraindicationTags.find((tag) => limitations.has(tag));
    if (hitLimit) {
      excludedReasons[ex.id] = `Excluded due to reported movement limitation (${hitLimit})`;
      continue;
    }

    // Beginners & returning lifters do not get non-beginner complex lifts
    if (isNoviceOrReturning && !ex.beginnerSuitable) {
      excludedReasons[ex.id] = 'Deferred until foundational experience is established';
      continue;
    }

    // Clinician restriction / pregnancy / minor -> strictly low-impact locomotion & mobility only
    if (lowRiskOnly && ex.muscleGroupCategory !== 'cardio_mobility') {
      excludedReasons[ex.id] = 'Restricted to gentle mobility/walking pending clinician clearance';
      continue;
    }

    eligible.push(ex);
  }

  return { eligible, excludedReasons };
}
