export type OceanOrbState = 'idle' | 'listening' | 'thinking' | 'speaking';

/**
 * 3D layered ocean-wave sphere in 3 shades of light-to-dark blue and green.
 */
export function GinniOceanOrb({
  state,
  onClick,
  ariaLabel,
  size = 'lg',
  label,
}: {
  state: OceanOrbState;
  onClick?: () => void;
  ariaLabel: string;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}) {
  const sizeClass =
    size === 'sm' ? 'h-16 w-16 text-[10px]' : size === 'md' ? 'h-24 w-24 text-xs' : 'h-36 w-36 text-sm';

  const stateClass =
    state === 'listening'
      ? 'ginni-orb-listening'
      : state === 'speaking'
        ? 'ginni-orb-speaking'
        : state === 'thinking'
          ? 'ginni-orb-speaking opacity-90'
          : 'ginni-orb-idle';

  const displayLabel =
    label ??
    (state === 'listening'
      ? 'Listening'
      : state === 'thinking'
        ? 'Thinking'
        : state === 'speaking'
          ? 'Speaking'
          : 'GINNI');

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`relative flex ${sizeClass} items-center justify-center overflow-hidden rounded-full text-white transition-transform cursor-pointer select-none ${stateClass}`}
      style={{
        background:
          'radial-gradient(circle at 30% 22%, #7dd3fc 0%, #0284c7 34%, #0f766e 68%, #042f2e 100%)',
      }}
    >
      {/* Wave 1: Light sunlit aqua & mint green swell */}
      <span
        aria-hidden="true"
        className="ginni-wave-1 pointer-events-none absolute left-1/2 top-[34%] h-[195%] w-[195%] rounded-[42%]"
        style={{
          background:
            'linear-gradient(145deg, rgba(125, 211, 252, 0.52) 0%, rgba(52, 211, 153, 0.42) 60%, rgba(14, 165, 233, 0.15) 100%)',
        }}
      />
      {/* Wave 2: Mid ocean teal & cobalt swell */}
      <span
        aria-hidden="true"
        className="ginni-wave-2 pointer-events-none absolute left-1/2 top-[44%] h-[200%] w-[200%] rounded-[39%]"
        style={{
          background:
            'linear-gradient(160deg, rgba(13, 148, 136, 0.72) 0%, rgba(3, 105, 161, 0.76) 65%, rgba(6, 95, 70, 0.62) 100%)',
        }}
      />
      {/* Wave 3: Deep abyss dark navy-emerald wave */}
      <span
        aria-hidden="true"
        className="ginni-wave-3 pointer-events-none absolute left-1/2 top-[56%] h-[210%] w-[210%] rounded-[36%]"
        style={{
          background:
            'linear-gradient(180deg, rgba(7, 89, 133, 0.85) 0%, rgba(6, 78, 59, 0.92) 70%, rgba(2, 44, 34, 0.95) 100%)',
        }}
      />
      {/* 3D Specular Glass Highlight & Rim */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{
          background:
            'radial-gradient(circle at 30% 24%, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.08) 32%, transparent 62%)',
        }}
      />
      <span className="relative z-10 font-bold tracking-widest uppercase drop-shadow-sm">
        {displayLabel}
      </span>
    </button>
  );
}
