import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { VibraLogo } from './VibraLogo';

interface AppSplashIntroProps {
  forceTriggerCount?: number;
}

const BRAND_LETTERS = ['V', 'I', 'B', 'R', 'A'];
const EQ_BARS = [0.42, 0.75, 1.0, 0.64, 0.88, 0.52, 0.95, 0.68, 0.45];

const SPLASH_SESSION_KEY = 'vibra_splash_seen_v1';

const GPU_LAYER_STYLE: React.CSSProperties = {
  transform: 'translateZ(0)',
  backfaceVisibility: 'hidden',
  willChange: 'transform, opacity',
};

export function AppSplashIntro({ forceTriggerCount = 0 }: AppSplashIntroProps) {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [isStandalonePWA, setIsStandalonePWA] = useState<boolean>(false);
  const installedTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const checkStandalone = () => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.matchMedia('(display-mode: minimal-ui)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;
      setIsStandalonePWA(standalone);
    };

    checkStandalone();

    let timer: number | undefined;
    if (visible) {
      try {
        sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
      } catch {
        // ignore
      }
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const durationMs = prefersReducedMotion ? 400 : 1550;
      timer = window.setTimeout(() => {
        setVisible(false);
      }, durationMs);
    }

    const handleAppInstalled = () => {
      setIsStandalonePWA(true);
      setVisible(true);
      if (installedTimerRef.current !== undefined) {
        window.clearTimeout(installedTimerRef.current);
      }
      installedTimerRef.current = window.setTimeout(() => {
        setVisible(false);
      }, 1750);
    };

    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      if (installedTimerRef.current !== undefined) window.clearTimeout(installedTimerRef.current);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    if (forceTriggerCount <= 0) return;
    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 1750);
    return () => window.clearTimeout(timer);
  }, [forceTriggerCount]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="vibra-app-splash"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
          }}
          style={{
            transform: 'translateZ(0)',
            backfaceVisibility: 'hidden',
            willChange: 'opacity',
            contain: 'layout paint style',
          }}
          onClick={() => setVisible(false)}
          role="dialog"
          aria-label="VIBRA App Opening Screen"
          className="fixed inset-0 z-[100] bg-[#090A0F] flex flex-col items-center justify-between px-6 py-10 select-none overflow-hidden cursor-pointer"
        >
          {/* Ambient radial studio soundstage lighting (pure feathered gradients — zero blur filter lag on phones) */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1.08 }}
              transition={{ duration: 1.45, ease: [0.22, 1, 0.36, 1] }}
              style={{
                ...GPU_LAYER_STYLE,
                background:
                  'radial-gradient(circle, rgba(79,107,255,0.24) 0%, rgba(139,92,246,0.12) 38%, rgba(9,10,15,0) 72%)',
              }}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] sm:w-[600px] sm:h-[600px] rounded-full"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.72 }}
              animate={{ opacity: 0.9, scale: 1.12 }}
              transition={{ duration: 1.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              style={{
                ...GPU_LAYER_STYLE,
                background:
                  'radial-gradient(circle, rgba(236,72,153,0.15) 0%, rgba(79,107,255,0.10) 40%, rgba(9,10,15,0) 70%)',
              }}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] sm:w-[420px] sm:h-[420px] rounded-full"
            />
          </div>

          {/* Top layout balance spacer */}
          <div className="h-4" aria-hidden="true" />

          {/* Centerpiece: Acoustic Ripple Rings + Animated VIBRA Emblem + Wordmark */}
          <div className="relative z-10 flex flex-col items-center text-center my-auto">
            {/* Acoustic Ripple Rings */}
            <div className="relative flex items-center justify-center mb-7">
              <motion.span
                initial={{ opacity: 0.55, scale: 0.8 }}
                animate={{ opacity: 0, scale: 1.9 }}
                transition={{
                  duration: 1.65,
                  repeat: Infinity,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={GPU_LAYER_STYLE}
                className="pointer-events-none absolute w-24 h-24 sm:w-28 sm:h-28 rounded-[30px] border border-[#4F6BFF]/35"
              />
              <motion.span
                initial={{ opacity: 0.42, scale: 0.84 }}
                animate={{ opacity: 0, scale: 2.25 }}
                transition={{
                  duration: 1.65,
                  delay: 0.38,
                  repeat: Infinity,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={GPU_LAYER_STYLE}
                className="pointer-events-none absolute w-24 h-24 sm:w-28 sm:h-28 rounded-[32px] border border-[#8B5CF6]/25"
              />

              {/* Logo Emblem Container */}
              <motion.div
                initial={{ opacity: 0, scale: 0.72, rotate: -5 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{
                  duration: 0.65,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={GPU_LAYER_STYLE}
                className="relative rounded-[28px] overflow-hidden"
              >
                <VibraLogo size="xl" animated />
                {/* Diagonal specular light sweep across logo badge */}
                <motion.div
                  initial={{ x: '-140%', opacity: 0 }}
                  animate={{ x: '220%', opacity: [0, 0.75, 0] }}
                  transition={{ duration: 1.05, delay: 0.3, ease: [0.4, 0, 0.2, 1] }}
                  style={GPU_LAYER_STYLE}
                  className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent -skew-x-12"
                />
              </motion.div>
            </div>

            {/* Staggered VIBRA Display Wordmark */}
            <div className="flex items-center justify-center gap-1.5 sm:gap-2 overflow-hidden py-1">
              {BRAND_LETTERS.map((letter, idx) => (
                <motion.span
                  key={letter}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.48,
                    delay: 0.14 + idx * 0.05,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={GPU_LAYER_STYLE}
                  className="inline-block font-display text-3xl sm:text-4xl font-extrabold tracking-[0.18em] bg-gradient-to-b from-white via-[#E2E8FF] to-[#8C9EFF] bg-clip-text text-transparent"
                >
                  {letter}
                </motion.span>
              ))}
            </div>

            {/* Unboxed Editorial Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.44, ease: [0.22, 1, 0.36, 1] }}
              style={GPU_LAYER_STYLE}
              className="mt-2.5 text-xs sm:text-sm font-medium text-slate-400 tracking-wide"
            >
              <span>High-Res Audio</span>
              <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
              <span>Music Video</span>
              <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
              <span>Infinite Radio</span>
            </motion.p>

            {/* Animated Harmonic Equalizer Bars */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.36 }}
              style={GPU_LAYER_STYLE}
              className="mt-7 h-7 flex items-center justify-center gap-1.5"
              aria-hidden="true"
            >
              {EQ_BARS.map((peak, i) => (
                <motion.span
                  key={i}
                  initial={{ scaleY: 0.25 }}
                  animate={{
                    scaleY: [0.25, peak, 0.35, Math.min(1, peak + 0.14), 0.28],
                  }}
                  transition={{
                    duration: 1.0,
                    delay: i * 0.065,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  style={GPU_LAYER_STYLE}
                  className="w-1 h-6 rounded-full origin-center bg-gradient-to-t from-[#4F6BFF] via-[#8B5CF6] to-[#EC4899]"
                />
              ))}
            </motion.div>
          </div>

          {/* Bottom Progress Sweep & Installed App Signature */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
            style={GPU_LAYER_STYLE}
            className="w-full max-w-[220px] flex flex-col items-center gap-2.5 relative z-10"
          >
            <div className="w-full h-1 rounded-full bg-white/[0.08] overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.48, ease: [0.22, 1, 0.36, 1] }}
                style={GPU_LAYER_STYLE}
                className="w-full h-full origin-left rounded-full bg-gradient-to-r from-[#4F6BFF] via-[#8B5CF6] to-[#EC4899]"
              />
            </div>
            <span className="text-[11px] font-medium text-slate-500 tracking-wide">
              {isStandalonePWA ? 'Installed App Ready' : 'Launching Soundstage'}
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
