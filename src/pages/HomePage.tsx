import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Globe, Heart, Mic2, Play, RefreshCw, Sparkles, Zap } from 'lucide-react';
import { ApiNoticeBanner } from '../components/ApiNoticeBanner';
import { AudioBeats } from '../components/AudioBeats';
import { PopularSingersSection } from '../components/PopularSingersSection';
import { TrackCard, TrackCardSkeleton } from '../components/TrackCard';
import {
  DISCOVERY_CATEGORIES,
  HERO_BANNER_IMAGE,
  INDIA_HERO_VIBE_IMAGE,
  INDIA_LANGUAGE_OPTIONS,
  REGION_OPTIONS,
} from '../constants/categories';
import { FEATURED_ARTISTS } from '../constants/featuredArtists';
import { useArtistNavigation } from '../context/ArtistNavigationContext';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { ApiError, fetchCategoryTracks, prewarmTrackBatch } from '../services/api';
import type { CategoryId, IndiaLanguageFilter, NavTab, Track } from '../types/music';
import { formatRelativeTime, getTimeGreeting } from '../utils/format';
import { NEON_CARD_THEMES } from '../utils/neonThemes';

interface HomePageProps {
  onAddToPlaylist: (track: Track) => void;
  onNavigate: (tab: NavTab) => void;
}

type CategoryState = {
  tracks: Track[];
  loading: boolean;
  error: string | null;
  errorCode?: string;
};

const INITIAL_CAT_STATE: Record<CategoryId, CategoryState> = {
  trending: { tracks: [], loading: true, error: null },
  energetic: { tracks: [], loading: true, error: null },
  sad: { tracks: [], loading: true, error: null },
  discover: { tracks: [], loading: true, error: null },
};

const HERO_PARTICLES = [
  { left: '8%', bottom: '12%', size: 6, color: '#FF2E97', duration: '4.6s', delay: '0s' },
  { left: '19%', bottom: '20%', size: 4, color: '#00F5FF', duration: '5.4s', delay: '1.1s' },
  { left: '34%', bottom: '8%', size: 7, color: '#FFBE0B', duration: '4.2s', delay: '0.6s' },
  { left: '48%', bottom: '16%', size: 5, color: '#00F5A0', duration: '5.8s', delay: '2s' },
  { left: '61%', bottom: '10%', size: 6, color: '#C084FC', duration: '4.9s', delay: '0.3s' },
  { left: '74%', bottom: '18%', size: 5, color: '#FF5400', duration: '5.2s', delay: '1.6s' },
  { left: '86%', bottom: '14%', size: 7, color: '#00F5FF', duration: '4.4s', delay: '0.9s' },
  { left: '93%', bottom: '24%', size: 4, color: '#FF2E97', duration: '6.1s', delay: '2.4s' },
];

const HERO_EQ_BARS = [
  { color: '#FF2E97', dur: '0.78s', delay: '-0.1s', h: 68 },
  { color: '#FF5400', dur: '0.92s', delay: '-0.4s', h: 90 },
  { color: '#FFBE0B', dur: '0.68s', delay: '-0.25s', h: 74 },
  { color: '#00F5A0', dur: '0.86s', delay: '-0.55s', h: 100 },
  { color: '#00F5FF', dur: '0.72s', delay: '-0.15s', h: 82 },
  { color: '#C084FC', dur: '0.95s', delay: '-0.65s', h: 60 },
  { color: '#FF2E97', dur: '0.74s', delay: '-0.3s', h: 92 },
  { color: '#FFBE0B', dur: '0.88s', delay: '-0.7s', h: 70 },
  { color: '#00F5FF', dur: '0.65s', delay: '-0.2s', h: 96 },
  { color: '#00F5A0', dur: '0.9s', delay: '-0.45s', h: 64 },
  { color: '#C084FC', dur: '0.76s', delay: '-0.05s', h: 88 },
  { color: '#FF5400', dur: '0.84s', delay: '-0.5s', h: 78 },
  { color: '#FF2E97', dur: '0.7s', delay: '-0.35s', h: 98 },
  { color: '#00F5FF', dur: '0.94s', delay: '-0.6s', h: 72 },
  { color: '#FFBE0B', dur: '0.8s', delay: '-0.18s', h: 86 },
  { color: '#00F5A0', dur: '0.66s', delay: '-0.42s', h: 94 },
  { color: '#C084FC', dur: '0.85s', delay: '-0.28s', h: 66 },
  { color: '#FF2E97', dur: '0.75s', delay: '-0.52s', h: 84 },
];

const CATEGORY_HEADING_STYLES: Record<
  CategoryId,
  {
    textClass: string;
    fontClass: string;
    btnClass: string;
    barClass: string;
    tagline: string;
  }
> = {
  trending: {
    textClass: 'text-gradient-fire',
    fontClass: 'font-festival',
    btnClass:
      'bg-gradient-to-r from-[#FF5400] to-[#FF2E97] hover:from-[#FF7A18] hover:to-[#FF55B8] text-white shadow-[0_0_16px_-4px_rgba(255,46,151,0.75)]',
    barClass: 'from-[#FFBE0B] via-[#FF5400] to-[#FF2E97]',
    tagline: 'Red-hot viral chartbusters',
  },
  energetic: {
    textClass: 'text-gradient-aurora',
    fontClass: 'font-retro-neon',
    btnClass:
      'bg-gradient-to-r from-[#00D4FF] to-[#00F5A0] hover:from-[#38EFFF] hover:to-[#34FBB8] text-[#05121A] shadow-[0_0_16px_-4px_rgba(0,245,255,0.75)]',
    barClass: 'from-[#00F5FF] via-[#00F5A0] to-[#A855F7]',
    tagline: 'High-voltage beats & gym bangers',
  },
  sad: {
    textClass: 'text-[#E879F9] text-neon-violet',
    fontClass: 'font-script-vibe',
    btnClass:
      'bg-gradient-to-r from-[#A855F7] to-[#EC4899] hover:from-[#B975FA] hover:to-[#F472B6] text-white shadow-[0_0_16px_-4px_rgba(192,132,252,0.75)]',
    barClass: 'from-[#C084FC] via-[#E879F9] to-[#67E8F9]',
    tagline: 'Midnight feels & soulful melodies',
  },
  discover: {
    textClass: 'text-gradient-vibe',
    fontClass: 'font-festival',
    btnClass:
      'bg-gradient-to-r from-[#FFBE0B] via-[#FF2E97] to-[#A855F7] text-white shadow-[0_0_16px_-4px_rgba(255,190,11,0.7)]',
    barClass: 'from-[#00F5A0] via-[#FFBE0B] to-[#FF2E97]',
    tagline: 'Fresh vibes handpicked for your mood',
  },
};

export function HomePage({ onAddToPlaylist, onNavigate }: HomePageProps) {
  const { recentlyPlayed } = useLibrary();
  const { playTrack } = usePlayer();
  const { openArtistPage } = useArtistNavigation();

  const [region, setRegion] = useState<string>('IN');
  const [indiaLang, setIndiaLang] = useState<IndiaLanguageFilter>('all');
  const [discoverSubFilter, setDiscoverSubFilter] = useState<string>('All');
  const [categories, setCategories] = useState<Record<CategoryId, CategoryState>>(INITIAL_CAT_STATE);
  const abortControllersRef = useRef<Partial<Record<CategoryId, AbortController>>>({});

  const loadCategory = useCallback(
    async (
      id: CategoryId,
      opts?: {
        refresh?: boolean;
        ai?: boolean;
        subFilter?: string;
        targetRegion?: string;
        targetLang?: IndiaLanguageFilter;
      }
    ) => {
      abortControllersRef.current[id]?.abort();
      const controller = new AbortController();
      abortControllersRef.current[id] = controller;

      setCategories((prev) => ({
        ...prev,
        [id]: { ...prev[id], loading: true, error: null },
      }));

      try {
        const tracks = await fetchCategoryTracks({
          category: id,
          region: opts?.targetRegion ?? region,
          lang: opts?.targetLang ?? indiaLang,
          refresh: opts?.refresh,
          ai: opts?.ai,
          subFilter: opts?.subFilter ?? (id === 'discover' ? discoverSubFilter : undefined),
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setCategories((prev) => ({
          ...prev,
          [id]: { tracks, loading: false, error: null },
        }));
        if (id === 'trending' && tracks.length > 0) {
          prewarmTrackBatch(tracks.slice(0, 6));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message = err instanceof Error ? err.message : 'Unable to load tracks.';
        const errorCode = err instanceof ApiError ? err.code : undefined;
        setCategories((prev) => ({
          ...prev,
          [id]: { tracks: [], loading: false, error: message, errorCode },
        }));
      }
    },
    [region, indiaLang, discoverSubFilter]
  );

  useEffect(() => {
    DISCOVERY_CATEGORIES.forEach((cat) => {
      loadCategory(cat.id, { targetRegion: region, targetLang: indiaLang });
    });
    return () => {
      Object.values(abortControllersRef.current).forEach((ctrl) => ctrl?.abort());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [region, indiaLang]);

  const handleDiscoverFilterChange = (sub: string) => {
    setDiscoverSubFilter(sub);
    loadCategory('discover', { subFilter: sub, refresh: true });
  };

  const anyMissingYoutubeKey = Object.values(categories).some(
    (c) => c.errorCode === 'YOUTUBE_API_KEY_MISSING'
  );

  const greeting = getTimeGreeting();

  const shortRegionLabels: Record<string, string> = {
    IN: 'India',
    US: 'US / Global',
    GB: 'UK',
    JP: 'Japan',
    KR: 'Korea',
    BR: 'Brazil',
  };

  const langActiveStyles: Record<IndiaLanguageFilter, string> = {
    all: 'bg-gradient-to-r from-[#FF2E97] via-[#A855F7] to-[#00F5FF] text-white shadow-[0_0_18px_-4px_rgba(255,46,151,0.9)] border-white/30',
    hindi: 'bg-gradient-to-r from-[#FFBE0B] via-[#FF5400] to-[#FF2E97] text-white shadow-[0_0_18px_-4px_rgba(255,84,0,0.9)] border-white/30',
    punjabi: 'bg-gradient-to-r from-[#00F5A0] via-[#00D4FF] to-[#0EA5E9] text-[#051018] shadow-[0_0_18px_-4px_rgba(0,245,160,0.9)] border-white/40',
    mix: 'bg-gradient-to-r from-[#E879F9] via-[#A855F7] to-[#FF2E97] text-white shadow-[0_0_18px_-4px_rgba(232,121,249,0.9)] border-white/30',
    english: 'bg-gradient-to-r from-[#00F5FF] via-[#6366F1] to-[#FF2E97] text-white shadow-[0_0_18px_-4px_rgba(0,245,255,0.9)] border-white/30',
  };

  const trendingTracks = categories.trending.tracks;
  const heroPrimaryTrack = React.useMemo(() => {
    if (trendingTracks.length === 0) return undefined;
    return trendingTracks.reduce((best, item) =>
      (item.viewCountRaw ?? 0) > (best.viewCountRaw ?? 0) ? item : best
    , trendingTracks[0]);
  }, [trendingTracks]);
  const heroArtUrl =
    heroPrimaryTrack?.thumbnailHigh ||
    heroPrimaryTrack?.thumbnail ||
    FEATURED_ARTISTS[0]?.posterUrl ||
    HERO_BANNER_IMAGE;

  const trendingCover = DISCOVERY_CATEGORIES.find((c) => c.id === 'trending')?.coverImage || HERO_BANNER_IMAGE;
  const energeticCover = DISCOVERY_CATEGORIES.find((c) => c.id === 'energetic')?.coverImage || HERO_BANNER_IMAGE;
  const sadCover = DISCOVERY_CATEGORIES.find((c) => c.id === 'sad')?.coverImage || HERO_BANNER_IMAGE;
  const singersCover = FEATURED_ARTISTS[0]?.posterUrl || HERO_BANNER_IMAGE;

  const handleQuickCategoryPlay = (id: CategoryId) => {
    const list = categories[id].tracks;
    if (list.length > 0) {
      if (id === 'trending' && heroPrimaryTrack) {
        const ordered = [
          heroPrimaryTrack,
          ...list.filter((t) => t.id !== heroPrimaryTrack.id),
        ];
        playTrack(heroPrimaryTrack, ordered);
        return;
      }
      playTrack(list[0], list);
      return;
    }
    const target = document.getElementById(`home-category-${id}`);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else onNavigate('explore');
  };

  const quickMoodTiles: Array<{
    key: string;
    title: string;
    subtitle: string;
    fontClass: string;
    neonHex: string;
    sideBar: string;
    glowShadow: string;
    borderClass: string;
    tintOverlay: string;
    icon: React.ReactNode;
    cover: string;
    onClick: () => void;
  }> = [
    {
      key: 'trending',
      title: 'Trending',
      subtitle: 'Viral Hits',
      fontClass: 'font-festival',
      neonHex: '#FF5400',
      sideBar: 'linear-gradient(180deg, #FFE066 0%, #FF5400 50%, #FF2E97 100%)',
      glowShadow: '0 0 22px -6px rgba(255,84,0,0.68)',
      borderClass: 'border-[#FF5400]/55 hover:border-[#FFBE0B]',
      tintOverlay: 'from-[#2A0904]/86 via-[#FF5400]/22 to-[#FF2E97]/20',
      icon: <Flame className="w-4 h-4 text-[#FFE066] drop-shadow-[0_0_8px_rgba(255,190,11,0.9)]" />,
      cover: trendingCover,
      onClick: () => handleQuickCategoryPlay('trending'),
    },
    {
      key: 'energetic',
      title: 'Energetic',
      subtitle: 'Gym & Party',
      fontClass: 'font-retro-neon',
      neonHex: '#00F5FF',
      sideBar: 'linear-gradient(180deg, #00F5FF 0%, #00F5A0 100%)',
      glowShadow: '0 0 22px -6px rgba(0,245,255,0.68)',
      borderClass: 'border-[#00F5FF]/55 hover:border-[#7EF9FF]',
      tintOverlay: 'from-[#041B29]/86 via-[#00D4FF]/22 to-[#A855F7]/24',
      icon: <Zap className="w-4 h-4 text-[#7EF9FF] drop-shadow-[0_0_8px_rgba(0,245,255,0.9)]" />,
      cover: energeticCover,
      onClick: () => handleQuickCategoryPlay('energetic'),
    },
    {
      key: 'emotional',
      title: 'Emotional',
      subtitle: 'Late Night',
      fontClass: 'font-script-vibe',
      neonHex: '#E879F9',
      sideBar: 'linear-gradient(180deg, #E879F9 0%, #A855F7 55%, #FF2E97 100%)',
      glowShadow: '0 0 22px -6px rgba(232,121,249,0.68)',
      borderClass: 'border-[#E879F9]/55 hover:border-[#FF85C0]',
      tintOverlay: 'from-[#22072E]/86 via-[#A855F7]/26 to-[#FF2E97]/22',
      icon: <Heart className="w-4 h-4 text-[#FF85C0] drop-shadow-[0_0_8px_rgba(255,46,151,0.9)]" />,
      cover: sadCover,
      onClick: () => handleQuickCategoryPlay('sad'),
    },
    {
      key: 'singers',
      title: 'Singers',
      subtitle: `${FEATURED_ARTISTS.length} Artists`,
      fontClass: 'font-festival',
      neonHex: '#00F5A0',
      sideBar: 'linear-gradient(180deg, #00F5A0 0%, #FFBE0B 100%)',
      glowShadow: '0 0 22px -6px rgba(0,245,160,0.68)',
      borderClass: 'border-[#00F5A0]/55 hover:border-[#6EE7B7]',
      tintOverlay: 'from-[#04231A]/86 via-[#00F5A0]/20 to-[#00D4FF]/22',
      icon: <Mic2 className="w-4 h-4 text-[#6EE7B7] drop-shadow-[0_0_8px_rgba(0,245,160,0.9)]" />,
      cover: singersCover,
      onClick: () => openArtistPage(FEATURED_ARTISTS[0]?.name || 'Arijit Singh'),
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-9 pb-8 w-full max-w-full min-w-0 overflow-x-clip">
      {/* First View: Khatarnak Animated India #1 Music Vibe Hero */}
      <section className="space-y-3 sm:space-y-4 w-full max-w-full min-w-0 overflow-x-clip">
        {/* Compact Greeting & Region Row */}
        <div className="flex items-center justify-between gap-2.5 min-w-0">
          <div className="min-w-0">
            <p className="font-script-vibe text-xs sm:text-sm font-bold tracking-wide text-[#FFE066] text-neon-gold">
              {greeting}
            </p>
            <h1 className="font-festival text-[21px] sm:text-3xl font-extrabold tracking-tight leading-tight truncate text-gradient-vibe">
              Feel the Live Vibe
            </h1>
          </div>

          <label className="relative flex items-center gap-1.5 h-8 sm:h-9 pl-2.5 pr-2 rounded-full bg-gradient-to-r from-[#FF2E97]/20 to-[#00F5FF]/20 hover:from-[#FF2E97]/30 hover:to-[#00F5FF]/30 border border-[#00F5FF]/45 shadow-[0_0_16px_-6px_rgba(0,245,255,0.65)] shrink-0 transition-all">
            <Globe className="w-3.5 h-3.5 text-[#7EF9FF] shrink-0" />
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              aria-label="Select music region"
              className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer pr-1"
            >
              {REGION_OPTIONS.map((r) => (
                <option key={r.code} value={r.code} className="bg-[#120926] text-white">
                  {shortRegionLabels[r.code] || r.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Animated Neon Rotating Border Wrapper around the India Most Played Hero Container */}
        <div className="relative rounded-[26px] p-[2px] overflow-hidden shadow-[0_0_40px_-10px_rgba(255,46,151,0.58),0_0_32px_-12px_rgba(0,245,255,0.52)]">
          {/* Rotating Conic Neon Rainbow Halo Border */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[55%] vibra-spin-border"
            style={{
              background:
                'conic-gradient(from 0deg, #FF2E97, #FFBE0B, #00F5A0, #00F5FF, #A855F7, #FF5400, #FF2E97)',
            }}
          />

          <div className="relative rounded-[24px] overflow-hidden bg-[#0E071D]">
            {/* Khatarnak Animated Festival Concert Image Backdrop (Ken Burns Pan & Zoom) */}
            <img
              src={INDIA_HERO_VIBE_IMAGE}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-90 vibra-hero-kenburns"
            />

            {/* Swirling Multi-Color Neon Aura Orbs */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -left-16 w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-radial from-[#FF2E97]/55 via-[#FF5400]/22 to-transparent blur-2xl vibra-hero-aura-a mix-blend-screen"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 -right-12 w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-radial from-[#00F5FF]/55 via-[#00F5A0]/22 to-transparent blur-2xl vibra-hero-aura-b mix-blend-screen"
            />

            {/* Diagonal Neon Laser Light Sweep Beams */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-24 sm:w-36 bg-gradient-to-r from-transparent via-[#00F5FF]/32 to-transparent vibra-laser-sweep mix-blend-screen"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-20 sm:w-28 bg-gradient-to-r from-transparent via-[#FF2E97]/32 to-transparent vibra-laser-sweep-delayed mix-blend-screen"
            />

            {/* Floating Glowing Music Energy Particles */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {HERO_PARTICLES.map((pt, i) => (
                <span
                  key={i}
                  className="absolute rounded-full vibra-float-particle"
                  style={{
                    left: pt.left,
                    bottom: pt.bottom,
                    width: `${pt.size}px`,
                    height: `${pt.size}px`,
                    backgroundColor: pt.color,
                    boxShadow: `0 0 12px 2px ${pt.color}`,
                    animationDuration: pt.duration,
                    animationDelay: pt.delay,
                  }}
                />
              ))}
            </div>

            {/* Contrast Scrim (keeps vibrant concert lasers alive while text stays crisp & bold) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0518]/88 via-[#120726]/58 to-[#0B0518]/24"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0518]/82 via-transparent to-[#1B0933]/30"
            />

            {/* Live Sweeping Bottom Neon Equalizer Spectrum */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 sm:h-20 flex items-end justify-between gap-[3px] px-2 opacity-40"
            >
              {HERO_EQ_BARS.map((bar, i) => (
                <span
                  key={i}
                  className="flex-1 rounded-t-full vibra-hero-eq-bar"
                  style={{
                    height: `${bar.h}%`,
                    background: `linear-gradient(to top, ${bar.color}, transparent)`,
                    animationDuration: bar.dur,
                    animationDelay: bar.delay,
                  }}
                />
              ))}
            </div>

            {/* Main Hero Content */}
            <div className="relative z-10 flex items-center justify-between gap-3 sm:gap-6 p-4 sm:p-7">
              {/* Left Copy & Single-Row CTA Pair */}
              <div className="flex-1 min-w-0 space-y-2 sm:space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/55 border border-[#FFBE0B]/60 backdrop-blur-md shadow-[0_0_16px_-4px_rgba(255,190,11,0.75)]">
                  <AudioBeats
                    isPlaying
                    variant="inline"
                    barCount={4}
                    accentColor="#FFBE0B"
                  />
                  <span className="font-retro-neon text-[10px] sm:text-[11px] uppercase tracking-wider text-[#FFE066] text-neon-gold whitespace-nowrap">
                    #1 Most Played · {shortRegionLabels[region] || 'India'}
                  </span>
                </div>

                <h2 className="font-festival text-[18px] sm:text-3xl lg:text-[34px] font-extrabold text-white tracking-tight leading-[1.15] line-clamp-2 drop-shadow-[0_2px_16px_rgba(255,46,151,0.55)]">
                  {heroPrimaryTrack ? heroPrimaryTrack.title : 'Feel every beat, live & loud'}
                </h2>

                <p className="text-xs sm:text-sm font-semibold text-[#7EF9FF] text-neon-cyan truncate">
                  {heroPrimaryTrack
                    ? `${heroPrimaryTrack.artist}${heroPrimaryTrack.viewCount ? ` · ${heroPrimaryTrack.viewCount}` : ''}`
                    : 'Hindi, Punjabi & global hits curated live.'}
                </p>

                <div className="flex items-center gap-2 pt-1 flex-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      if (heroPrimaryTrack) {
                        const ordered = [
                          heroPrimaryTrack,
                          ...trendingTracks.filter((t) => t.id !== heroPrimaryTrack.id),
                        ];
                        playTrack(heroPrimaryTrack, ordered);
                      } else onNavigate('search');
                    }}
                    className="h-9 sm:h-11 px-4 sm:px-6 rounded-full bg-gradient-to-r from-[#FF2E97] via-[#FF5400] to-[#FFBE0B] hover:brightness-110 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-[0_0_24px_-4px_rgba(255,46,151,0.85)] transition-all active:scale-95"
                  >
                    <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-white text-white" />
                    <span>Play Now</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('explore')}
                    className="h-9 sm:h-11 px-3 sm:px-5 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-md border border-[#00F5FF]/60 shadow-[0_0_18px_-6px_rgba(0,245,255,0.75)] text-[#E0FDFF] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-95"
                  >
                    <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#00F5FF]" />
                    <span>AI Moods</span>
                  </button>
                </div>
              </div>

              {/* Right Pulsing Shockwave Framed Cover Card */}
              <div className="relative shrink-0">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1.5 rounded-2xl border-2 border-[#FF2E97]/80 vibra-shockwave"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1.5 rounded-2xl border-2 border-[#00F5FF]/80 vibra-shockwave-delayed"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (heroPrimaryTrack) {
                      const ordered = [
                        heroPrimaryTrack,
                        ...trendingTracks.filter((t) => t.id !== heroPrimaryTrack.id),
                      ];
                      playTrack(heroPrimaryTrack, ordered);
                    } else openArtistPage(FEATURED_ARTISTS[0]?.name || 'Arijit Singh');
                  }}
                  aria-label="Play top trending track"
                  className="relative w-22 h-22 sm:w-36 sm:h-36 rounded-2xl overflow-hidden border-2 border-white/60 shadow-[0_0_28px_rgba(255,46,151,0.55),0_0_20px_rgba(0,245,255,0.45)] shrink-0 group focus:outline-none bg-[#17092B]"
                >
                  <img
                    src={heroArtUrl}
                    alt={heroPrimaryTrack ? heroPrimaryTrack.title : 'Top trending mix'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-108"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end justify-end p-1.5 sm:p-2">
                    <span className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-gradient-to-tr from-[#FF2E97] to-[#FFBE0B] text-white flex items-center justify-center shadow-[0_0_16px_rgba(255,46,151,0.85)]">
                      <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-white text-white ml-0.5" />
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 2x2 Quick Mood Tiles — Colorful Neon Side-Glow Borders + Music Photos */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 w-full max-w-full min-w-0">
          {quickMoodTiles.map((tile) => (
            <button
              key={tile.key}
              type="button"
              onClick={tile.onClick}
              style={{ boxShadow: tile.glowShadow }}
              className={`group relative h-24 sm:h-28 rounded-2xl overflow-hidden border ${tile.borderClass} p-3.5 pl-4 text-left flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 active:scale-95 bg-[#120824]`}
            >
              {/* Neon Glowing Left & Right Side Edge Bars */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2 left-0 w-[3.5px] rounded-r-full z-20"
                style={{
                  background: tile.sideBar,
                  boxShadow: `0 0 12px 1px ${tile.neonHex}`,
                }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-3 right-0 w-[2.5px] rounded-l-full z-20 opacity-80"
                style={{
                  background: tile.sideBar,
                  boxShadow: `0 0 10px 1px ${tile.neonHex}`,
                }}
              />

              {/* Gently Blurred Music / Mood Backdrop Photo */}
              <img
                src={tile.cover}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover blur-[1.5px] scale-105 opacity-90 transition-transform duration-300 group-hover:scale-112"
              />
              {/* Vibrant Tinted Atmospheric Scrim */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${tile.tintOverlay}`}
              />

              <div className="relative z-10 flex items-center justify-between w-full">
                <span
                  className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-black/50 backdrop-blur-md border border-white/25"
                  style={{ boxShadow: `0 0 12px -2px ${tile.neonHex}` }}
                >
                  {tile.icon}
                </span>
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-black/50 backdrop-blur-md border border-white/25 text-white">
                  <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                </span>
              </div>

              <div className="relative z-10 min-w-0">
                <p
                  className={`${tile.fontClass} text-sm sm:text-base font-extrabold text-white leading-tight truncate`}
                  style={{ textShadow: `0 0 12px ${tile.neonHex}AA` }}
                >
                  {tile.title}
                </p>
                <p className="text-[11px] sm:text-xs font-semibold text-white/90 truncate leading-tight mt-0.5">
                  {tile.subtitle}
                </p>
              </div>
            </button>
          ))}
        </div>

        {/* Compact Colorful Neon Language Selector Chips */}
        <div
          className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar w-full max-w-full min-w-0 pb-0.5"
          role="tablist"
          aria-label="India music language categories"
        >
          {INDIA_LANGUAGE_OPTIONS.map((opt, idx) => {
            const active = indiaLang === opt.id;
            const chipNeon = NEON_CARD_THEMES[idx % NEON_CARD_THEMES.length];
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setIndiaLang(opt.id)}
                className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs font-bold border whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                  active
                    ? langActiveStyles[opt.id]
                    : `bg-[#150A2A]/85 ${chipNeon.borderClass} text-slate-100 hover:text-white`
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Singers & Categorized Artist Catalogs — Horizontal Scroll Row */}
      <PopularSingersSection layout="horizontal" />

      {/* Missing API Key Honest Banner */}
      {anyMissingYoutubeKey && (
        <ApiNoticeBanner
          message={
            categories.trending.error ||
            'YouTube Data API v3 key is not configured. Add YOUTUBE_API_KEY in your server environment secrets to load live YouTube music tracks.'
          }
          onRetry={() => {
            DISCOVERY_CATEGORIES.forEach((cat) => loadCategory(cat.id, { refresh: true }));
          }}
        />
      )}

      {/* Recently Played Section — Horizontal Scroll Carousel */}
      {recentlyPlayed.length > 0 && (
        <section className="space-y-3 sm:space-y-4 w-full max-w-full min-w-0 overflow-x-clip">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-festival text-[19px] sm:text-2xl font-extrabold tracking-tight leading-tight text-gradient-aurora">
                Recently Played
              </h2>
              <p className="text-[11.5px] sm:text-xs text-slate-300 mt-0.5">
                Pick up right where the vibe paused
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="text-xs font-bold text-[#7EF9FF] hover:text-white text-neon-cyan transition-colors whitespace-nowrap shrink-0"
            >
              View History
            </button>
          </div>

          <div className="flex gap-3 sm:gap-4 w-full max-w-full overflow-x-auto pb-3 pt-1 snap-x snap-mandatory no-scrollbar">
            {recentlyPlayed.slice(0, 10).map((item, idx) => (
              <div
                key={`${item.track.id}_${item.playedAt}`}
                className="w-[68vw] max-w-[258px] sm:w-[248px] md:w-[258px] lg:w-[270px] shrink-0 snap-start"
              >
                <TrackCard
                  track={item.track}
                  accentIndex={idx}
                  queueContext={recentlyPlayed.map((r) => r.track)}
                  onAddToPlaylist={onAddToPlaylist}
                  timestampLabel={formatRelativeTime(item.playedAt)}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Four Primary Discovery Categories — Colorful Neon Headers & Side-Glowing Cards */}
      {DISCOVERY_CATEGORIES.map((cat) => {
        const state = categories[cat.id];
        const headingStyle = CATEGORY_HEADING_STYLES[cat.id];
        return (
          <section
            key={cat.id}
            id={`home-category-${cat.id}`}
            className="space-y-3 sm:space-y-4 w-full max-w-full min-w-0 overflow-x-clip scroll-mt-20"
          >
            <div className="flex items-center justify-between gap-2 sm:gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`w-2 h-6 rounded-full bg-gradient-to-b ${headingStyle.barClass} shrink-0 shadow-[0_0_12px_rgba(255,46,151,0.65)]`}
                  />
                  <h2
                    className={`${headingStyle.fontClass} ${headingStyle.textClass} text-[19px] sm:text-2xl font-extrabold tracking-tight leading-tight truncate`}
                  >
                    {cat.title}
                  </h2>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-300/90 mt-0.5 pl-4 truncate">
                  {headingStyle.tagline}
                </p>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {state.tracks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => playTrack(state.tracks[0], state.tracks)}
                    className={`h-8 sm:h-9 px-3 sm:px-3.5 rounded-full ${headingStyle.btnClass} text-[11.5px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition-all active:scale-95`}
                  >
                    <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
                    <span>Play All</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    loadCategory(cat.id, {
                      refresh: true,
                      ai: cat.id === 'energetic' || cat.id === 'sad',
                    })
                  }
                  disabled={state.loading}
                  aria-label={cat.id === 'energetic' ? `AI Refresh ${cat.title}` : `Refresh ${cat.title}`}
                  title={cat.id === 'energetic' ? 'AI Refresh' : 'Refresh'}
                  className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3.5 rounded-full bg-[#180C30] hover:bg-[#231245] border border-white/15 hover:border-[#00F5FF]/60 text-xs font-semibold text-slate-200 hover:text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all active:scale-95 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${state.loading ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">
                    {cat.id === 'energetic' ? 'AI Refresh' : 'Refresh'}
                  </span>
                </button>
              </div>
            </div>

            {/* Discover More Genre Sub-Filters */}
            {cat.subFilters && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 max-w-full">
                {cat.subFilters.map((sub, sIdx) => {
                  const sTheme = NEON_CARD_THEMES[sIdx % NEON_CARD_THEMES.length];
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => handleDiscoverFilterChange(sub)}
                      className={`px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                        discoverSubFilter === sub
                          ? 'bg-gradient-to-r from-[#FF2E97] via-[#A855F7] to-[#00F5FF] text-white shadow-[0_0_16px_-4px_rgba(255,46,151,0.85)]'
                          : `bg-[#140A28] text-slate-200 hover:text-white border ${sTheme.borderClass}`
                      }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Category Content: Horizontal Scroll Carousel Across All Devices */}
            {state.loading ? (
              <div className="flex gap-3 sm:gap-4 w-full max-w-full overflow-x-auto pb-2 no-scrollbar">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="w-[68vw] max-w-[258px] sm:w-[248px] md:w-[258px] lg:w-[270px] shrink-0"
                  >
                    <TrackCardSkeleton />
                  </div>
                ))}
              </div>
            ) : state.error ? (
              state.errorCode !== 'YOUTUBE_API_KEY_MISSING' ? (
                <ApiNoticeBanner
                  title={`Could not load ${cat.title}`}
                  message={state.error}
                  onRetry={() => loadCategory(cat.id, { refresh: true })}
                />
              ) : (
                <div className="rounded-xl bg-[#0F121B] border border-white/[0.06] px-4 py-6 text-xs text-slate-400">
                  Live tracks for <span className="text-white font-medium">{cat.title}</span> will appear here once{' '}
                  <code className="font-mono text-amber-300">YOUTUBE_API_KEY</code> is active.
                </div>
              )
            ) : state.tracks.length === 0 ? (
              <div className="rounded-xl bg-[#0F121B] border border-white/[0.06] px-4 py-8 text-center text-sm text-slate-400">
                No tracks found for this category right now. Try refreshing.
              </div>
            ) : (
              <div className="flex gap-3 sm:gap-4 w-full max-w-full overflow-x-auto pb-3 pt-1 snap-x snap-mandatory no-scrollbar">
                {state.tracks.map((track, idx) => (
                  <div
                    key={track.id}
                    className="w-[68vw] max-w-[258px] sm:w-[248px] md:w-[258px] lg:w-[270px] shrink-0 snap-start"
                  >
                    <TrackCard
                      track={track}
                      accentIndex={idx}
                      queueContext={state.tracks}
                      onAddToPlaylist={onAddToPlaylist}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
