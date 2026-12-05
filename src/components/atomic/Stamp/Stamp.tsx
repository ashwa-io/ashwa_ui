// Adapted from devl.dev Ink Stamp (MIT, see ./LICENSE): CSS keyframes instead of motion, DS tones.
import { useId, useMemo } from 'react';

import type { Tone } from '@/lib/types';
import { cn } from '@/lib/utils';

export interface StampProps {
  /** The big word, e.g. "Paid"; shown in capitals. */
  label: string;
  /** The small line under it, e.g. the invoice number. */
  caption?: string;
  tone?: Tone;
  /**
   * Lands with a slam when it mounts, for the moment the status changes. Leave it off where the
   * page simply opens with the stamp on it.
   */
  animate?: boolean;
  id?: string;
  'data-testid'?: string;
}

const TONE_CLASS: Record<Tone, string> = {
  neutral: 'text-muted-foreground',
  brand: 'text-brand-text',
  success: 'text-ink-success',
  warning: 'text-ink-warning',
  danger: 'text-ink-danger',
  info: 'text-ink-info',
};

const BASE_TILT = -8;
const SPECKS = 5;

const hash = (value: string) => {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return h >>> 0;
};

const seeded = (seed: number) => {
  let s = seed || 1;
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909);
    return ((s ^= s >>> 16) >>> 0) / 4294967296;
  };
};

// The same words always land the same way, so a stamp looks identical on screen and on paper.
const inkShape = (key: string) => {
  const rand = seeded(hash(key));
  return {
    tilt: BASE_TILT + (rand() - 0.5) * 4,
    dx: (rand() - 0.5) * 6,
    dy: (rand() - 0.5) * 4,
    specks: Array.from({ length: SPECKS }, () => ({
      left: `${rand() * 100}%`,
      top: `${rand() < 0.5 ? -10 - rand() * 14 : 110 + rand() * 14}%`,
      size: 1.5 + rand() * 2.5,
    })),
    warp: Math.floor(rand() * 900),
    grain: Math.floor(rand() * 900),
  };
};

const InkFilter: React.FC<{ id: string; warp: number; grain: number }> = props => {
  const { id, warp, grain } = props;

  return (
    <svg aria-hidden className="absolute size-0">
      <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.045"
          numOctaves={2}
          seed={warp}
          result="warp"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="warp"
          scale={3.5}
          xChannelSelector="R"
          yChannelSelector="G"
          result="rough"
        />
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.85"
          numOctaves={1}
          seed={grain}
          result="grain"
        />
        <feColorMatrix
          in="grain"
          type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -9 0 0 0 6.5"
          result="holes"
        />
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.06"
          numOctaves={1}
          seed={warp + 7}
          result="blots"
        />
        <feColorMatrix
          in="blots"
          type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.9 0 0 0 0.05"
          result="density"
        />
        <feComposite in="rough" in2="holes" operator="in" result="inked" />
        <feComposite in="inked" in2="density" operator="in" />
      </filter>
    </svg>
  );
};

// The rubber block that winds up, slams and lifts away. Never printed, never under reduced motion.
const StampBlock: React.FC = () => (
  <div
    aria-hidden
    className="animate-stamp-block absolute -inset-1.5 motion-reduce:hidden print:hidden"
  >
    <span className="animate-stamp-block-shadow absolute inset-0 rounded-xl bg-black" />
    <span className="absolute inset-0 rounded-xl bg-current" />
    <span className="absolute inset-0 rounded-xl bg-black/45 shadow-inner" />
    <span className="absolute inset-x-1.5 -bottom-1 h-1 rounded-b-lg bg-current" />
    <span className="absolute top-1/2 left-1/2 aspect-square h-1/2 -translate-1/2 rounded-full bg-black/25 shadow-md" />
    <span className="absolute top-1/2 left-1/2 aspect-square h-1/4 -translate-1/2 rounded-full bg-white/10" />
  </div>
);

/** A rubber-stamp impression in rough ink, e.g. PAID on an invoice. */
export const Stamp: React.FC<StampProps> = props => {
  const { label, caption, tone = 'success', animate = false, id, 'data-testid': testId } = props;
  const filterId = `stamp-ink-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const shape = useMemo(() => inkShape(`${label}${caption ?? ''}`), [label, caption]);

  const face = (
    <div className="relative rounded-lg border-3 border-current px-4 pt-2 pb-1.5 text-center">
      <span className="absolute inset-0.75 rounded-sm border border-current" />
      <span className="block text-2xl leading-none font-extrabold tracking-widest uppercase">
        {label}
      </span>
      {caption && (
        <span className="mt-1 block font-mono text-[10px] font-semibold tracking-widest uppercase">
          {caption}
        </span>
      )}
    </div>
  );

  return (
    <div
      id={id}
      data-testid={testId}
      role="img"
      aria-label={caption ? `${label}, ${caption}` : label}
      className={cn('pointer-events-none relative inline-grid select-none', TONE_CLASS[tone])}
      style={{ transform: `translate(${shape.dx}px, ${shape.dy}px) rotate(${shape.tilt}deg)` }}
    >
      <InkFilter id={filterId} warp={shape.warp} grain={shape.grain} />
      {/* A faint blurred copy under the ink, where it soaked into the paper. */}
      <div
        aria-hidden
        className={cn(
          'col-start-1 row-start-1 scale-101 opacity-35 mix-blend-multiply blur-[1.4px] dark:mix-blend-screen',
          animate && 'motion-safe:animate-stamp-bleed'
        )}
      >
        {face}
      </div>
      <div
        aria-hidden
        className={cn(
          'relative col-start-1 row-start-1 opacity-90 mix-blend-multiply dark:mix-blend-screen',
          animate && 'motion-safe:animate-stamp-ink'
        )}
        style={{ filter: `url(#${filterId})` }}
      >
        {face}
        {shape.specks.map(speck => (
          <span
            key={`${speck.left}${speck.top}`}
            className="absolute rounded-full bg-current"
            style={{ left: speck.left, top: speck.top, width: speck.size, height: speck.size }}
          />
        ))}
      </div>
      {animate && <StampBlock />}
    </div>
  );
};
