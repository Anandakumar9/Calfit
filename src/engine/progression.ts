export interface LoggedSet {
  reps: number;
  weightKg: number;
  completed: boolean;
}

export interface ProgressionSuggestion {
  exerciseId: string;
  action: 'suggest_load_increase' | 'maintain_and_build_reps' | 'check_recovery';
  message: string;
  suggestedNextWeightKg: number | null;
  requiresUserConfirmation: true;
}

/**
 * Double progression rule (PRD Section 55):
 * - Target rep range e.g. "8-12".
 * - When all completed sets reach top of range (>= 12), suggest a small load increase (+2.5 kg),
 *   always requiring explicit user confirmation.
 */
export function evaluateDoubleProgression(params: {
  exerciseId: string;
  repRange: string;
  recentSessionsSets: LoggedSet[][]; // most recent first
}): ProgressionSuggestion {
  const parts = params.repRange.split(/[–-]/).map((n) => parseInt(n.trim(), 10));
  const topReps = parts.length === 2 && !Number.isNaN(parts[1]) ? parts[1] : 12;

  const latestSets = (params.recentSessionsSets[0] ?? []).filter((s) => s.completed);
  if (latestSets.length === 0) {
    return {
      exerciseId: params.exerciseId,
      action: 'maintain_and_build_reps',
      message: `Aim for smooth reps within ${params.repRange} with steady technique.`,
      suggestedNextWeightKg: null,
      requiresUserConfirmation: true,
    };
  }

  const allReachedTop = latestSets.every((s) => s.reps >= topReps);
  const currentMaxWeight = Math.max(...latestSets.map((s) => s.weightKg));

  if (allReachedTop) {
    const increment = currentMaxWeight === 0 ? 2.5 : currentMaxWeight < 20 ? 1.25 : 2.5;
    const nextWeight = Math.round((currentMaxWeight + increment) * 100) / 100;
    return {
      exerciseId: params.exerciseId,
      action: 'suggest_load_increase',
      message: `All completed sets reached ${topReps}+ reps! Confirm if you'd like to try ${nextWeight} kg next session.`,
      suggestedNextWeightKg: nextWeight,
      requiresUserConfirmation: true,
    };
  }

  // Check repeated performance drop across last 2 sessions
  const prevSets = (params.recentSessionsSets[1] ?? []).filter((s) => s.completed);
  if (prevSets.length > 0) {
    const latestAvgReps = latestSets.reduce((a, b) => a + b.reps, 0) / latestSets.length;
    const prevAvgReps = prevSets.reduce((a, b) => a + b.reps, 0) / prevSets.length;
    const latestAvgWt = latestSets.reduce((a, b) => a + b.weightKg, 0) / latestSets.length;
    const prevAvgWt = prevSets.reduce((a, b) => a + b.weightKg, 0) / prevSets.length;

    if (latestAvgWt <= prevAvgWt && latestAvgReps < prevAvgReps - 1.5) {
      return {
        exerciseId: params.exerciseId,
        action: 'check_recovery',
        message: 'Reps dipped slightly vs last session. Consider reviewing sleep, food intake, or taking a lighter week.',
        suggestedNextWeightKg: null,
        requiresUserConfirmation: true,
      };
    }
  }

  return {
    exerciseId: params.exerciseId,
    action: 'maintain_and_build_reps',
    message: `Stay at ${currentMaxWeight} kg and aim to add 1 clean rep per set toward ${topReps}.`,
    suggestedNextWeightKg: currentMaxWeight,
    requiresUserConfirmation: true,
  };
}
