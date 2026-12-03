import { Link } from 'react-router-dom';
import { Dumbbell, Sparkles } from 'lucide-react';
import { EXERCISE_CATALOG } from '../../data/exercises';
import { BEGINNER_CALISTHENICS_STARTER } from '../../data/exerciseDemos';
import { ExerciseDemoButton } from '../workout/ExerciseMotionDemo';
import { Badge, Card } from '../ui/Card';
import { Button } from '../ui/Button';

export function CalisthenicsStarterSection() {
  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge tone="primary">Zero Equipment · Beginner Friendly</Badge>
          </div>
          <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[var(--primary)] shrink-0" aria-hidden="true" />
            <span>Calisthenics Starter — Build Body Control</span>
          </h2>
          <p className="text-sm text-[var(--muted)] max-w-2xl">
            New to training or working out at home? Master these 6 bodyweight foundations first—tap{' '}
            <strong>Watch form</strong> for real step-by-step posture demos and spoken coaching cues.
          </p>
        </div>

        <Link to="/plan">
          <Button size="sm" variant="secondary">
            <Dumbbell className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Open full workout plan</span>
          </Button>
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {BEGINNER_CALISTHENICS_STARTER.map((starter) => {
          const ex = EXERCISE_CATALOG.find((e) => e.id === starter.exerciseId);
          if (!ex) return null;
          return (
            <div
              key={starter.exerciseId}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/55 p-4 space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <h3 className="font-semibold text-sm text-[var(--text)]">{ex.name}</h3>
                  <span className="rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--primary)] whitespace-nowrap">
                    {starter.starterDose}
                  </span>
                </div>
                <p className="text-xs text-[var(--text)] leading-relaxed">{starter.focusBenefit}</p>
                <p className="text-[11px] text-[var(--muted)] leading-relaxed">
                  <strong>Next step:</strong> {starter.progressionTip}
                </p>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-2">
                <ExerciseDemoButton exercise={ex} />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
