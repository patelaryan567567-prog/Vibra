import React from 'react';

interface AudioBeatsProps {
  isPlaying: boolean;
  isBuffering?: boolean;
  variant?: 'stage' | 'mini' | 'inline';
  accentGradient?: string;
  accentColor?: string;
  barCount?: number;
  className?: string;
}

// Deterministic symmetric heights & phase offsets so the visualizer feels like real bass/mid/high frequencies
function getBarProfile(index: number, total: number) {
  const center = (total - 1) / 2;
  const distFromCenter = Math.abs(index - center) / Math.max(1, center); // 0 center, 1 edge
  const envelope = Math.max(0.32, 1 - distFromCenter * 0.58);
  const maxHeightPct = Math.round((envelope * 82 + ((index * 17) % 18)) * 10) / 10;
  const duration = 0.56 + ((index * 37) % 11) * 0.055; // 0.56s - 1.11s
  const delay = -((index * 0.13) % 0.9);
  const useAlt = index % 2 === 1;
  return { maxHeightPct, duration, delay, useAlt };
}

export function AudioBeats({
  isPlaying,
  isBuffering = false,
  variant = 'stage',
  accentGradient = 'linear-gradient(to top, #4F6BFF, #38BDF8)',
  accentColor = '#7A90FF',
  barCount,
  className = '',
}: AudioBeatsProps) {
  const active = isPlaying && !isBuffering;

  if (variant === 'mini') {
    const count = barCount ?? 4;
    return (
      <div
        aria-hidden="true"
        className={`flex items-end justify-center gap-[2px] h-3.5 px-1 py-0.5 rounded bg-black/60 backdrop-blur-sm ${className}`}
      >
        {Array.from({ length: count }).map((_, idx) => {
          const { duration, delay, useAlt } = getBarProfile(idx, count);
          return (
            <span
              key={idx}
              style={{
                background: accentGradient,
                animationDuration: `${duration}s`,
                animationDelay: `${delay}s`,
                height: '100%',
              }}
              className={`w-[2.5px] rounded-full transition-opacity duration-300 ${
                active
                  ? useAlt
                    ? 'vibra-beat-bar-alt opacity-100'
                    : 'vibra-beat-bar opacity-100'
                  : 'vibra-beat-paused opacity-55'
              }`}
            />
          );
        })}
      </div>
    );
  }

  if (variant === 'inline') {
    const count = barCount ?? 5;
    return (
      <div
        aria-hidden="true"
        className={`inline-flex items-end gap-[2px] h-3 shrink-0 ${className}`}
      >
        {Array.from({ length: count }).map((_, idx) => {
          const { duration, delay, useAlt } = getBarProfile(idx, count);
          return (
            <span
              key={idx}
              style={{
                backgroundColor: accentColor,
                animationDuration: `${duration}s`,
                animationDelay: `${delay}s`,
                height: '100%',
              }}
              className={`w-[2px] rounded-full transition-opacity duration-300 ${
                active
                  ? useAlt
                    ? 'vibra-beat-bar-alt opacity-95'
                    : 'vibra-beat-bar opacity-95'
                  : 'vibra-beat-paused opacity-45'
              }`}
            />
          );
        })}
      </div>
    );
  }

  // Full expanded player stage spectrum visualizer
  const count = barCount ?? 26;
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex items-end justify-center gap-[3px] sm:gap-1 h-12 sm:h-16 w-full px-3 sm:px-6 ${className}`}
    >
      {Array.from({ length: count }).map((_, idx) => {
        const { maxHeightPct, duration, delay, useAlt } = getBarProfile(idx, count);
        return (
          <span
            key={idx}
            style={{
              height: `${maxHeightPct}%`,
              background: accentGradient,
              boxShadow: active ? `0 0 10px ${accentColor}55` : 'none',
              animationDuration: `${duration}s`,
              animationDelay: `${delay}s`,
            }}
            className={`flex-1 max-w-[7px] min-w-[3px] rounded-full transition-opacity duration-300 ${
              active
                ? useAlt
                  ? 'vibra-beat-bar-alt opacity-95'
                  : 'vibra-beat-bar opacity-95'
                : 'vibra-beat-paused opacity-35'
            }`}
          />
        );
      })}
    </div>
  );
}
