import React, { useId } from 'react';

interface VibraLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
}

export function VibraLogo({ size = 'md', animated = false }: VibraLogoProps) {
  const uid = useId().replace(/:/g, '');
  const dims =
    size === 'sm'
      ? 'w-8 h-8 rounded-xl'
      : size === 'lg'
        ? 'w-11 h-11 rounded-2xl'
        : size === 'xl'
          ? 'w-24 h-24 sm:w-28 sm:h-28 rounded-[28px]'
          : 'w-9 h-9 rounded-xl';

  return (
    <div
      className={`${dims} relative shrink-0 flex items-center justify-center bg-gradient-to-br from-[#23173B] via-[#130D24] to-[#0A0714] border border-[#A78BFA]/35 shadow-[0_0_24px_-6px_rgba(157,122,255,0.58),inset_0_1px_0_rgba(255,255,255,0.12)] overflow-hidden`}
      aria-hidden="true"
    >
      <div
        className={`absolute inset-0 bg-radial from-[#9D7AFF]/28 via-[#F2B8A2]/10 to-transparent ${
          animated ? 'vibra-logo-glow' : ''
        }`}
      />
      <div className="absolute inset-x-2 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#E9D5FF]/70 to-transparent" />

      <svg
        viewBox="0 0 64 64"
        fill="none"
        className="w-[80%] h-[80%] relative z-10"
        style={{ transform: 'translateZ(0)' }}
      >
        <defs>
          <linearGradient id={`vi_${uid}`} x1="16" y1="16" x2="48" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#DDD6FE" />
            <stop offset="100%" stopColor="#A78BFA" />
          </linearGradient>
          <linearGradient id={`vo_${uid}`} x1="14" y1="22" x2="50" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="55%" stopColor="#C084FC" />
            <stop offset="100%" stopColor="#F2B8A2" />
          </linearGradient>
          <linearGradient id={`va_${uid}`} x1="20" y1="32" x2="44" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F2B8A2" />
            <stop offset="100%" stopColor="#9D7AFF" />
          </linearGradient>
        </defs>
        <path
          pathLength={100}
          d="M12 18C17.4 18 20.4 21.4 24.4 29.8L30.1 41.6C30.9 43.2 33.1 43.2 33.9 41.6L39.6 29.8C43.6 21.4 46.6 18 52 18"
          stroke={`url(#vi_${uid})`}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={animated ? 'vibra-logo-path-1' : undefined}
        />
        <path
          pathLength={100}
          d="M15 25.5C19 26.3 21.6 30 25 37.2L29.8 46.8C30.7 48.6 33.3 48.6 34.2 46.8L39 37.2C42.4 30 45 26.3 49 25.5"
          stroke={`url(#vo_${uid})`}
          strokeWidth="2.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.9"
          className={animated ? 'vibra-logo-path-2' : undefined}
        />
        <path
          pathLength={100}
          d="M19.5 34C22.4 35.6 24.6 39 27 44L29.7 49.4C30.7 51.2 33.3 51.2 34.3 49.4L37 44C39.4 39 41.6 35.6 44.5 34"
          stroke={`url(#va_${uid})`}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.82"
          className={animated ? 'vibra-logo-path-3' : undefined}
        />
      </svg>
    </div>
  );
}
