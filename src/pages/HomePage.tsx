import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Globe, Heart, Mic2, Play, RefreshCw, Sparkles, Zap } from 'lucide-react';
import { ApiNoticeBanner } from '../components/ApiNoticeBanner';
import { AudioBeats } from '../components/AudioBeats';
import { PopularSingersSection } from '../components/PopularSingersSection';
import { TrackCard, TrackCardSkeleton } from '../components/TrackCard';
import {
  DISCOVERY_CATEGORIES,
  HERO_BANNER_IMAGE,
  INDIA_LANGUAGE_OPTIONS,
  NOCTURNE_HERO_IMAGE,
  REGION_OPTIONS,
} from '../constants/categories';
import { FEATURED_ARTISTS } from '../constants/featuredArtists';
import { useArtistNavigation } from '../context/ArtistNavigationContext';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { ApiError, fetchCategoryTracks, prewarmTrackBatch } from '../services/api';
import type { CategoryId, IndiaLanguageFilter, NavTab, Track } from '../types/music';
import { formatRelativeTime, getTimeGreeting } from '../utils/format';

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

const AMBIENT_DUST = [
  { left: '14%', bottom: '18%', size: 3.5, color: '#C4B5FD', duration: '6.8s', delay: '0s' },
  { left: '38%', bottom: '12%', size: 3, color: '#F2B8A2', duration: '7.6s', delay: '1.4s' },
  { left: '62%', bottom: '22%', size: 4, color: '#A78BFA', duration: '6.2s', delay: '0.7s' },
  { left: '78%', bottom: '14%', size: 3, color: '#DDD6FE', duration: '7.2s', delay: '2.1s' },
  { left: '89%', bottom: '26%', size: 3.5, color: '#F2B8A2', duration: '6.6s', delay: '1.1s' },
];

const CATEGORY_TAGLINES: Record<CategoryId, string> = {
  trending: 'Most streamed chartbusters right now',
  energetic: 'High-energy beats, hip-hop & gym mixes',
  sad: 'Late-night melodies & acoustic ballads',
  discover: 'Handpicked moods and fresh soundscapes',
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

  const trendingTracks = categories.trending.tracks;
  const heroPrimaryTrack = React.useMemo(() => {
    if (trendingTracks.length === 0) return undefined;
    return trendingTracks.reduce(
      (best, item) => ((item.viewCountRaw ?? 0) > (best.viewCountRaw ?? 0) ? item : best),
      trendingTracks[0]
    );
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
    icon: React.ReactNode;
    cover: string;
    tintOverlay: string;
    onClick: () => void;
  }> = [
    {
      key: 'trending',
      title: 'Trending',
      subtitle: 'Viral Hits',
      icon: <Flame className="w-4 h-4 text-[#F2B8A2]" />,
      cover: trendingCover,
      tintOverlay: 'from-[#0A0614]/92 via-[#1A1030]/62 to-[#2B1642]/38',
      onClick: () => handleQuickCategoryPlay('trending'),
    },
    {
      key: 'energetic',
      title: 'Energetic',
      subtitle: 'Gym & Party',
      icon: <Zap className="w-4 h-4 text-[#C4B5FD]" />,
      cover: energeticCover,
      tintOverlay: 'from-[#090614]/92 via-[#151133]/65 to-[#1F1844]/40',
      onClick: () => handleQuickCategoryPlay('energetic'),
    },
    {
      key: 'emotional',
      title: 'Emotional',
      subtitle: 'Late Night',
      icon: <Heart className="w-4 h-4 text-[#D8B4FE]" />,
      cover: sadCover,
      tintOverlay: 'from-[#0B0615]/92 via-[#1D1030]/68 to-[#2D183C]/42',
      onClick: () => handleQuickCategoryPlay('sad'),
    },
    {
      key: 'singers',
      title: 'Singers',
      subtitle: `${FEATURED_ARTISTS.length} Artists`,
      icon: <Mic2 className="w-4 h-4 text-[#C7D2FE]" />,
      cover: singersCover,
      tintOverlay: 'from-[#090614]/92 via-[#17122E]/65 to-[#251A3E]/40',
      onClick: () => openArtistPage(FEATURED_ARTISTS[0]?.name || 'Arijit Singh'),
    },
  ];

  return (
    <div className="space-y-7 sm:space-y-10 pb-8 w-full max-w-full min-w-0 overflow-x-clip">
      {/* First View: Cohesive Nocturne Velvet Hero */}
      <section className="space-y-3.5 sm:space-y-4 w-full max-w-full min-w-0 overflow-x-clip">
        {/* Compact Greeting & Region Selector */}
        <div className="flex items-center justify-between gap-2.5 min-w-0">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.2em] text-[#C4B5FD]/80">
              {greeting}
            </p>
            <h1 className="font-editorial text-[18px] min-[390px]:text-[20px] sm:text-3xl font-semibold tracking-tight leading-snug text-white">
              Your Nightly <span className="italic text-gradient-iris pr-0.5">Soundstage</span>
            </h1>
          </div>

          <label className="relative flex items-center gap-1.5 h-8 sm:h-9 pl-2.5 pr-2 rounded-full bg-[#130E22]/90 hover:bg-[#1B1430] border border-white/[0.1] hover:border-[#A78BFA]/45 shrink-0 transition-all">
            <Globe className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              aria-label="Select music region"
              className="bg-transparent text-xs font-medium text-[#F4F1FA] focus:outline-none cursor-pointer pr-1"
            >
              {REGION_OPTIONS.map((r) => (
                <option key={r.code} value={r.code} className="bg-[#120D1F] text-white">
                  {shortRegionLabels[r.code] || r.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Original Nocturne Sculpted Soundwave Hero Container */}
        <div className="relative rounded-[26px] overflow-hidden bg-[#0B0714] border border-white/[0.09] shadow-[0_24px_60px_-22px_rgba(124,92,224,0.45)]">
          {/* Subtle top specular edge highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-[1px] z-20 bg-gradient-to-r from-transparent via-[#DDD6FE]/45 to-transparent"
          />

          {/* Original Sculpted Iris-Champagne Glass Wave Backdrop */}
          <img
            src={NOCTURNE_HERO_IMAGE}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-right opacity-95 vibra-hero-kenburns"
          />

          {/* Gentle Ambient Light Drift */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-12 w-72 h-72 sm:w-96 sm:h-96 rounded-full vibra-hero-aura-a"
            style={{
              background:
                'radial-gradient(circle, rgba(157,122,255,0.24) 0%, rgba(124,92,224,0.06) 45%, transparent 72%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-10 w-64 h-64 sm:w-80 sm:h-80 rounded-full vibra-hero-aura-b"
            style={{
              background:
                'radial-gradient(circle, rgba(242,184,162,0.14) 0%, rgba(157,122,255,0.04) 48%, transparent 72%)',
            }}
          />

          {/* Whisper Specular Light Sweep */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-36 bg-gradient-to-r from-transparent via-[#E9D5FF]/20 to-transparent vibra-laser-sweep"
          />

          {/* Subtle Floating Luminous Stardust */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {AMBIENT_DUST.map((pt, i) => (
              <span
                key={i}
                className="absolute rounded-full vibra-float-particle"
                style={{
                  left: pt.left,
                  bottom: pt.bottom,
                  width: `${pt.size}px`,
                  height: `${pt.size}px`,
                  backgroundColor: pt.color,
                  boxShadow: `0 0 10px 1px ${pt.color}`,
                  animationDuration: pt.duration,
                  animationDelay: pt.delay,
                }}
              />
            ))}
          </div>

          {/* Editorial Left-to-Right Contrast Scrim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#07050C]/92 via-[#0A0714]/65 to-[#07050C]/20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07050C]/80 via-transparent to-transparent"
          />

          {/* Hero Content */}
          <div className="relative z-10 flex items-center justify-between gap-3.5 sm:gap-7 p-4 sm:p-8 lg:p-9">
            {/* Left Copy & Refined CTA Pair */}
            <div className="flex-1 min-w-0 space-y-2.5 sm:space-y-3.5">
              <div className="inline-flex items-center gap-2 text-[10.5px] sm:text-[11px] font-medium uppercase tracking-[0.22em] text-[#DDD6FE]/85">
                <AudioBeats isPlaying variant="inline" barCount={3} accentColor="#C4B5FD" />
                <span className="whitespace-nowrap">
                  #1 Most Played · {shortRegionLabels[region] || 'India'}
                </span>
              </div>

              <h2 className="font-editorial text-[20px] sm:text-3xl lg:text-[38px] font-semibold text-white tracking-tight leading-[1.12] line-clamp-2 drop-shadow-[0_2px_18px_rgba(0,0,0,0.65)]">
                {heroPrimaryTrack ? heroPrimaryTrack.title : (
                  <>
                    Feel Every <span className="italic text-gradient-iris">Beat.</span>
                  </>
                )}
              </h2>

              <p className="text-xs sm:text-sm text-[#CFC8DE]/90 truncate">
                {heroPrimaryTrack
                  ? `${heroPrimaryTrack.artist}${heroPrimaryTrack.viewCount ? ` · ${heroPrimaryTrack.viewCount}` : ''}`
                  : 'Curated soundscapes, synced lyrics, and seamless cloud playlists.'}
              </p>

              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-1">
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
                  className="h-9 sm:h-11 px-4 sm:px-6 rounded-full bg-gradient-to-r from-[#7C5CE0] via-[#9D7AFF] to-[#B794F6] hover:brightness-110 border border-white/20 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-[0_0_28px_-6px_rgba(157,122,255,0.85)] transition-all active:scale-95"
                >
                  <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-white text-white" />
                  <span>Play Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="h-9 sm:h-11 px-3.5 sm:px-5 rounded-full bg-[#130E22]/75 hover:bg-[#1E1634]/90 backdrop-blur-md border border-white/[0.14] hover:border-[#A78BFA]/50 text-[#F4F1FA] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-95"
                >
                  <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#F2B8A2]" />
                  <span>Explore</span>
                </button>
              </div>
            </div>

            {/* Right Clean Luminous-Framed Artwork */}
            <div className="relative shrink-0">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1.5 rounded-[20px] border border-[#A78BFA]/35 vibra-shockwave"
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
                className="relative w-[74px] h-[74px] min-[390px]:w-[88px] min-[390px]:h-[88px] sm:w-36 sm:h-36 lg:w-40 lg:h-40 rounded-2xl overflow-hidden border border-[#C4B5FD]/45 shadow-[0_0_24px_-8px_rgba(157,122,255,0.6)] shrink-0 group focus:outline-none bg-[#140E22]"
              >
                <img
                  src={heroArtUrl}
                  alt={heroPrimaryTrack ? heroPrimaryTrack.title : 'Top trending mix'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent flex items-end justify-end p-1.5 sm:p-2.5">
                  <span className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white/95 text-[#120A24] flex items-center justify-center shadow-[0_4px_16px_rgba(157,122,255,0.6)] transition-transform group-hover:scale-105">
                    <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current ml-0.5" />
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* 2x2 Quick Mood Tiles — Calm Harmonious Glass + Soft Blurred Music Imagery */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 w-full max-w-full min-w-0">
          {quickMoodTiles.map((tile) => (
            <button
              key={tile.key}
              type="button"
              onClick={tile.onClick}
              className="group relative h-24 sm:h-28 rounded-2xl overflow-hidden border border-white/[0.08] hover:border-[#A78BFA]/45 p-3.5 text-left flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-14px_rgba(157,122,255,0.45)] active:scale-[0.98] bg-[#0F0B19]"
            >
              <img
                src={tile.cover}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover md:blur-[2px] scale-105 opacity-70 transition-transform duration-500 group-hover:scale-110"
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${tile.tintOverlay}`}
              />

              <div className="relative z-10 flex items-center justify-between w-full">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-black/40 backdrop-blur-md border border-white/[0.12]">
                  {tile.icon}
                </span>
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/10 group-hover:bg-[#9D7AFF]/85 backdrop-blur-md border border-white/[0.14] text-white transition-colors">
                  <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                </span>
              </div>

              <div className="relative z-10 min-w-0">
                <p className="font-editorial text-sm sm:text-base font-semibold text-white leading-tight truncate">
                  {tile.title}
                </p>
                <p className="text-[11px] sm:text-xs text-[#CFC8DE]/85 truncate leading-tight mt-0.5">
                  {tile.subtitle}
                </p>
              </div>
            </button>
          ))}
        </div>

        {/* Restrained Language Selector Chips */}
        <div
          className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar w-full max-w-full min-w-0 pb-0.5"
          role="tablist"
          aria-label="India music language categories"
        >
          {INDIA_LANGUAGE_OPTIONS.map((opt) => {
            const active = indiaLang === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setIndiaLang(opt.id)}
                className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                  active
                    ? 'bg-[#9D7AFF]/20 border-[#A78BFA]/60 text-white shadow-[0_0_20px_-8px_rgba(157,122,255,0.85)]'
                    : 'bg-[#100C1A]/85 border-white/[0.08] text-[#B8B0CC] hover:text-white hover:border-white/20'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Singers — Horizontal Scroll Row */}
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

      {/* Recently Played */}
      {recentlyPlayed.length > 0 && (
        <section className="space-y-3 sm:space-y-4 w-full max-w-full min-w-0 overflow-x-clip mobile-section-cv">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-editorial text-[20px] sm:text-2xl font-semibold tracking-tight leading-tight text-white">
                Recently <span className="italic text-[#C4B5FD]">Played</span>
              </h2>
              <p className="text-[11.5px] sm:text-xs text-[#9E94B8] mt-0.5">
                Pick up right where you left off
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="text-xs font-medium text-[#C4B5FD] hover:text-white transition-colors whitespace-nowrap shrink-0"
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

      {/* Four Primary Discovery Categories */}
      {DISCOVERY_CATEGORIES.map((cat) => {
        const state = categories[cat.id];
        return (
          <section
            key={cat.id}
            id={`home-category-${cat.id}`}
            className="space-y-3 sm:space-y-4 w-full max-w-full min-w-0 overflow-x-clip scroll-mt-20 mobile-section-cv"
          >
            <div className="flex items-center justify-between gap-2 sm:gap-3">
              <div className="min-w-0">
                <h2 className="font-editorial text-[20px] sm:text-2xl font-semibold tracking-tight leading-tight text-white truncate">
                  {cat.title}
                </h2>
                <p className="text-[11.5px] sm:text-xs text-[#9E94B8] mt-0.5 truncate">
                  {CATEGORY_TAGLINES[cat.id]}
                </p>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {state.tracks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => playTrack(state.tracks[0], state.tracks)}
                    className="h-8 sm:h-9 px-3 sm:px-4 rounded-full bg-[#9D7AFF]/18 hover:bg-[#9D7AFF]/30 border border-[#A78BFA]/45 text-white text-[11.5px] sm:text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-all active:scale-95"
                  >
                    <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current text-[#DDD6FE]" />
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
                  className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3.5 rounded-full bg-[#120D1F] hover:bg-[#1B1430] border border-white/[0.09] hover:border-[#A78BFA]/40 text-xs font-medium text-[#CFC8DE] hover:text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all active:scale-95 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${state.loading ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">
                    {cat.id === 'energetic' ? 'AI Refresh' : 'Refresh'}
                  </span>
                </button>
              </div>
            </div>

            {cat.subFilters && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 max-w-full">
                {cat.subFilters.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => handleDiscoverFilterChange(sub)}
                    className={`px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border transition-all ${
                      discoverSubFilter === sub
                        ? 'bg-[#9D7AFF]/20 border-[#A78BFA]/60 text-white'
                        : 'bg-[#100C1A] border-white/[0.08] text-[#B8B0CC] hover:text-white hover:border-white/20'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}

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
                <div className="rounded-xl bg-[#0F0B19] border border-white/[0.07] px-4 py-6 text-xs text-slate-400">
                  Live tracks for <span className="text-white font-medium">{cat.title}</span> will appear here once{' '}
                  <code className="font-mono text-[#F2B8A2]">YOUTUBE_API_KEY</code> is active.
                </div>
              )
            ) : state.tracks.length === 0 ? (
              <div className="rounded-xl bg-[#0F0B19] border border-white/[0.07] px-4 py-8 text-center text-sm text-slate-400">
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
