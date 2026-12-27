import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { NOCTURNE_HERO_IMAGE } from '../constants/categories';
import { VibraLogo } from './VibraLogo';

interface AppSplashIntroProps {
  forceTriggerCount?: number;
}

const BRAND_LETTERS = ['V', 'I', 'B', 'R', 'A'];
const WAVE_BARS = [0.3, 0.55, 0.85, 0.52, 1.0, 0.64, 0.88, 0.44, 0.76, 0.36, 0.62];

const SPLASH_SESSION_KEY = 'vibra_splash_seen_v2';

const GPU_LAYER_STYLE: React.CSSProperties = {
  backfaceVisibility: 'hidden',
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
      const isNarrowPhone = window.innerWidth < 768;
      const durationMs = prefersReducedMotion ? 400 : isNarrowPhone ? 1650 : 2050;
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
      }, 2000);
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
    }, 2200);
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
            scale: 1.02,
            transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
          }}
          style={{
            transform: 'translateZ(0)',
            backfaceVisibility: 'hidden',
            willChange: 'opacity, transform',
            contain: 'layout paint style',
          }}
          onClick={() => setVisible(false)}
          role="dialog"
          aria-label="VIBRA Introduction"
          className="fixed inset-0 z-[100] bg-[#07050C] flex flex-col items-center justify-between px-6 py-10 sm:py-12 select-none overflow-hidden cursor-pointer"
        >
          {/* Original Sculpted Acoustic Wave Backdrop (whisper opacity + slow cinematic drift) */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <motion.img
              src={NOCTURNE_HERO_IMAGE}
              alt=""
              initial={{ opacity: 0, scale: 1.12 }}
              animate={{ opacity: 0.38, scale: 1.02 }}
              transition={{ duration: 1.9, ease: [0.22, 1, 0.36, 1] }}
              style={GPU_LAYER_STYLE}
              className="absolute inset-0 w-full h-full object-cover object-right sm:object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#07050C]/75 via-[#07050C]/45 to-[#07050C]/90" />

            {/* Feathered Iris & Champagne Ambient Blooms (zero blur filter lag on phones) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.78 }}
              animate={{ opacity: 1, scale: 1.08 }}
              transition={{ duration: 1.7, ease: [0.22, 1, 0.36, 1] }}
              style={{
                ...GPU_LAYER_STYLE,
                background:
                  'radial-gradient(circle, rgba(157,122,255,0.22) 0%, rgba(124,92,224,0.08) 42%, rgba(7,5,12,0) 72%)',
              }}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[620px] sm:h-[620px] rounded-full"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 0.85, scale: 1.12 }}
              transition={{ duration: 1.9, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              style={{
                ...GPU_LAYER_STYLE,
                background:
                  'radial-gradient(circle, rgba(242,184,162,0.12) 0%, rgba(157,122,255,0.06) 40%, rgba(7,5,12,0) 70%)',
              }}
              className="absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] sm:w-[420px] sm:h-[420px] rounded-full"
            />
          </div>

          {/* Quiet Top Eyebrow */}
          <motion.p
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            style={GPU_LAYER_STYLE}
            className="relative z-10 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.34em] text-[#C4B5FD]/75"
          >
            Studio · Soundstage
          </motion.p>

          {/* Centerpiece: Acoustic Ripple Rings + Emblem + Editorial Display */}
          <div className="relative z-10 flex flex-col items-center text-center my-auto max-w-lg px-2">
            <div className="relative flex items-center justify-center mb-7 sm:mb-8">
              {/* Outer concentric ripples */}
              <motion.span
                initial={{ opacity: 0.45, scale: 0.85 }}
                animate={{ opacity: 0, scale: 2.05 }}
                transition={{
                  duration: 2.1,
                  repeat: Infinity,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={GPU_LAYER_STYLE}
                className="pointer-events-none absolute w-24 h-24 sm:w-28 sm:h-28 rounded-full border border-[#A78BFA]/35"
              />
              <motion.span
                initial={{ opacity: 0.3, scale: 0.9 }}
                animate={{ opacity: 0, scale: 2.5 }}
                transition={{
                  duration: 2.1,
                  delay: 0.55,
                  repeat: Infinity,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={GPU_LAYER_STYLE}
                className="pointer-events-none absolute w-24 h-24 sm:w-28 sm:h-28 rounded-full border border-[#F2B8A2]/25"
              />

              {/* Emblem */}
              <motion.div
                initial={{ opacity: 0, scale: 0.72 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                style={GPU_LAYER_STYLE}
                className="relative rounded-[28px] overflow-hidden shadow-[0_0_48px_-10px_rgba(157,122,255,0.65)]"
              >
                <VibraLogo size="xl" animated />
                <motion.div
                  initial={{ x: '-140%', opacity: 0 }}
                  animate={{ x: '230%', opacity: [0, 0.55, 0] }}
                  transition={{ duration: 1.2, delay: 0.32, ease: [0.4, 0, 0.2, 1] }}
                  style={GPU_LAYER_STYLE}
                  className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent -skew-x-12"
                />
              </motion.div>
            </div>

            {/* Tracked Brand Wordmark */}
            <div className="flex items-center justify-center gap-2 sm:gap-2.5 overflow-hidden">
              {BRAND_LETTERS.map((letter, idx) => (
                <motion.span
                  key={letter}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.52,
                    delay: 0.16 + idx * 0.055,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={GPU_LAYER_STYLE}
                  className="inline-block font-display text-xs sm:text-sm font-semibold tracking-[0.42em] text-[#DDD6FE]/90"
                >
                  {letter}
                </motion.span>
              ))}
            </div>

            {/* Editorial Headline: Crisp Serif + Glowing Italic Accent */}
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.68, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
              style={GPU_LAYER_STYLE}
              className="mt-3 sm:mt-4 font-editorial text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-[1.08] text-white"
            >
              Feel Every{' '}
              <span className="italic font-semibold text-gradient-iris pr-1">
                Frequency.
              </span>
            </motion.h1>

            {/* Unboxed Minimal Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.56, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
              style={GPU_LAYER_STYLE}
              className="mt-3 sm:mt-4 text-xs sm:text-sm text-[#CFC8DE]/80 tracking-wide"
            >
              <span>Curated Sound</span>
              <span className="mx-2.5 text-[#A78BFA]/60" aria-hidden="true">·</span>
              <span>Synced Lyrics</span>
              <span className="mx-2.5 text-[#A78BFA]/60" aria-hidden="true">·</span>
              <span>Cloud Library</span>
            </motion.p>

            {/* Minimal Harmonic Waveform */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              style={GPU_LAYER_STYLE}
              className="mt-8 h-6 flex items-center justify-center gap-1.5"
              aria-hidden="true"
            >
              {WAVE_BARS.map((peak, i) => (
                <motion.span
                  key={i}
                  initial={{ scaleY: 0.2 }}
                  animate={{
                    scaleY: [0.22, peak, 0.3, Math.min(1, peak + 0.1), 0.22],
                  }}
                  transition={{
                    duration: 1.25,
                    delay: i * 0.06,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  style={GPU_LAYER_STYLE}
                  className="w-[2.5px] h-5 rounded-full origin-center bg-gradient-to-t from-[#7C5CE0] via-[#C4B5FD] to-[#F2B8A2]"
                />
              ))}
            </motion.div>
          </div>

          {/* Ultra-Thin Bottom Progress Hairline & Enter Hint */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.36, ease: [0.22, 1, 0.36, 1] }}
            style={GPU_LAYER_STYLE}
            className="w-full max-w-[210px] flex flex-col items-center gap-3 relative z-10"
          >
            <div className="w-full h-[2px] rounded-full bg-white/[0.08] overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.98, ease: [0.22, 1, 0.36, 1] }}
                style={GPU_LAYER_STYLE}
                className="w-full h-full origin-left rounded-full bg-gradient-to-r from-[#7C5CE0] via-[#C4B5FD] to-[#F2B8A2]"
              />
            </div>
            <span className="text-[11px] font-medium text-[#A69DB8]/80 tracking-wide">
              {isStandalonePWA ? 'Ready · Tap to enter' : 'Tap anywhere to enter'}
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
