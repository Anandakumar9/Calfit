import * as React from 'react';
import { PlayCircle } from 'lucide-react';
import type { ExerciseCatalogItem, ExerciseMotionKey } from '../../data/exercises';
import { NativeDialog } from '../ui/Dialog';
import { Badge } from '../ui/Card';

/**
 * Crisp looping biomechanical movement reference built with inline SVG + SMIL/CSS motion.
 * Works 100% offline, matches light/dark theme tokens, and complies with strict CSP ('self').
 */
export function ExerciseMotionGraphic({
  motionKey,
  size = 'sm',
}: {
  motionKey?: ExerciseMotionKey;
  size?: 'sm' | 'lg';
}) {
  const key = motionKey ?? 'squat';
  const dim = size === 'lg' ? 'h-48 w-full max-w-xs' : 'h-14 w-14 shrink-0';

  // Choose looping biomechanical figure based on movement plane
  const isPullDown = key === 'lat_pulldown' || key === 'pullup';
  const isRow = key === 'seated_row' || key === 'db_row' || key === 'band_row' || key === 'face_pull';
  const isPress = key === 'bench_press' || key === 'incline_press' || key === 'cable_fly';
  const isOverhead = key === 'overhead_press' || key === 'lateral_raise';
  const isPushup = key === 'pushup' || key === 'plank';
  const isArm = key === 'bicep_curl' || key === 'triceps_pushdown';
  const isHinge = key === 'hinge' || key === 'leg_curl';

  return (
    <div
      className={`${dim} rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] flex items-center justify-center overflow-hidden p-1.5`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 96" className="h-full w-full text-[var(--primary)]">
        {/* Floor / Bench reference */}
        <line x1="12" y1="84" x2="108" y2="84" stroke="currentColor" strokeOpacity="0.22" strokeWidth="2" strokeLinecap="round" />

        {isPullDown ? (
          <>
            {/* Cable tower */}
            <line x1="60" y1="8" x2="60" y2="30" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" strokeDasharray="3 2" />
            {/* Athlete seated torso & head */}
            <circle cx="60" cy="40" r="6" fill="currentColor" opacity="0.9" />
            <line x1="60" y1="47" x2="60" y2="74" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
            {/* Animated lat pulldown bar & elbows */}
            <g>
              <animateTransform attributeName="transform" type="translate" values="0,-10; 0,14; 0,-10" dur="2.6s" repeatCount="indefinite" />
              <line x1="34" y1="24" x2="86" y2="24" stroke="var(--amber)" strokeWidth="3.5" strokeLinecap="round" />
              <polyline points="60,50 42,36 38,24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="60,50 78,36 82,24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </>
        ) : isRow ? (
          <>
            {/* Athlete seated/hinged torso */}
            <circle cx="38" cy="36" r="6" fill="currentColor" opacity="0.9" />
            <line x1="38" y1="42" x2="36" y2="74" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="36" y1="74" x2="86" y2="74" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            {/* Animated cable/DB pulling elbow back */}
            <g>
              <animateTransform attributeName="transform" type="translate" values="18,0; -4,0; 18,0" dur="2.4s" repeatCount="indefinite" />
              <polyline points="40,48 56,52 72,48" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="70" y="42" width="10" height="12" rx="2.5" fill="var(--amber)" />
            </g>
          </>
        ) : isPress ? (
          <>
            {/* Bench + supine torso */}
            <rect x="26" y="64" width="66" height="6" rx="2" fill="currentColor" opacity="0.3" />
            <circle cx="34" cy="54" r="5.5" fill="currentColor" opacity="0.9" />
            <line x1="40" y1="58" x2="86" y2="58" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            {/* Animated dumbbell/bar press path */}
            <g>
              <animateTransform attributeName="transform" type="translate" values="0,12; 0,-12; 0,12" dur="2.4s" repeatCount="indefinite" />
              <line x1="56" y1="44" x2="56" y2="56" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
              <rect x="46" y="34" width="20" height="7" rx="3" fill="var(--amber)" />
            </g>
          </>
        ) : isOverhead ? (
          <>
            {/* Standing torso */}
            <circle cx="60" cy="38" r="6" fill="currentColor" opacity="0.9" />
            <line x1="60" y1="45" x2="60" y2="82" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values={key === 'lateral_raise' ? '0,12; 0,-8; 0,12' : '0,8; 0,-16; 0,8'}
                dur="2.5s"
                repeatCount="indefinite"
              />
              <polyline points="60,50 40,42 36,30" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
              <polyline points="60,50 80,42 84,30" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
              <circle cx="36" cy="28" r="4.5" fill="var(--amber)" />
              <circle cx="84" cy="28" r="4.5" fill="var(--amber)" />
            </g>
          </>
        ) : isPushup ? (
          <>
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values={key === 'plank' ? '0,0; 0,-2; 0,0' : '0,0; 0,12; 0,0'}
                dur="2.6s"
                repeatCount="indefinite"
              />
              <circle cx="32" cy="48" r="5.5" fill="currentColor" opacity="0.9" />
              <line x1="38" y1="52" x2="90" y2="70" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
              <line x1="42" y1="54" x2="36" y2="82" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
            </g>
          </>
        ) : isArm ? (
          <>
            <circle cx="56" cy="26" r="6" fill="currentColor" opacity="0.9" />
            <line x1="56" y1="33" x2="56" y2="82" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="56" y1="40" x2="56" y2="56" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values={key === 'bicep_curl' ? '60 56 56; -40 56 56; 60 56 56' : '-45 56 56; 55 56 56; -45 56 56'}
                dur="2.2s"
                repeatCount="indefinite"
              />
              <line x1="56" y1="56" x2="78" y2="56" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
              <circle cx="80" cy="56" r="4.5" fill="var(--amber)" />
            </g>
          </>
        ) : isHinge ? (
          <>
            {/* Hip hinge motion */}
            <line x1="54" y1="58" x2="50" y2="82" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <g>
              <animateTransform attributeName="transform" type="rotate" values="0 54 58; 45 54 58; 0 54 58" dur="2.6s" repeatCount="indefinite" />
              <line x1="54" y1="58" x2="54" y2="30" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
              <circle cx="54" cy="22" r="5.5" fill="currentColor" opacity="0.9" />
              <line x1="54" y1="36" x2="66" y2="58" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <rect x="62" y="56" width="9" height="9" rx="2" fill="var(--amber)" />
            </g>
          </>
        ) : (
          <>
            {/* Default Squat / Lower / Core / Mobility pulse */}
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values={key === 'walk' ? '-8,0; 8,0; -8,0' : '0,-4; 0,14; 0,-4'}
                dur="2.5s"
                repeatCount="indefinite"
              />
              <circle cx="60" cy="26" r="6" fill="currentColor" opacity="0.9" />
              <line x1="60" y1="33" x2="60" y2="58" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
              <polyline points="60,58 46,70 48,82" fill="none" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="60,58 74,70 72,82" fill="none" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="60" cy="40" r="4" fill="var(--amber)" />
            </g>
          </>
        )}
      </svg>
    </div>
  );
}

export function ExerciseDemoButton({
  exercise,
}: {
  exercise: Pick<
    ExerciseCatalogItem,
    'name' | 'motionKey' | 'primaryMuscles' | 'instructions' | 'commonErrors' | 'difficulty'
  >;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Watch form demo for ${exercise.name}`}
        className="group flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 pr-2.5 text-left hover:border-[var(--primary)] cursor-pointer"
      >
        <ExerciseMotionGraphic motionKey={exercise.motionKey} size="sm" />
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--primary)] group-hover:underline">
          <PlayCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Demo
        </span>
      </button>

      <NativeDialog open={open} onClose={() => setOpen(false)} title={`${exercise.name} — Form Demo`}>
        <div className="space-y-4 text-sm">
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-[var(--surface-subtle)] p-4">
            <ExerciseMotionGraphic motionKey={exercise.motionKey} size="lg" />
            <div className="flex flex-wrap justify-center gap-1.5">
              <Badge tone="primary">{exercise.primaryMuscles.join(', ')}</Badge>
              <Badge tone="neutral">{exercise.difficulty}</Badge>
              <Badge tone="amber">Tempo: 2s lower · controlled press/pull</Badge>
            </div>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-semibold text-xs uppercase tracking-wide text-[var(--muted)]">
              How to perform cleanly
            </h4>
            <p className="text-sm leading-relaxed">{exercise.instructions}</p>
          </div>

          <div className="rounded-xl bg-[var(--amber-soft)] p-3 text-xs text-[var(--amber)]">
            <strong>Common mistake to avoid:</strong> {exercise.commonErrors}
          </div>
        </div>
      </NativeDialog>
    </>
  );
}
