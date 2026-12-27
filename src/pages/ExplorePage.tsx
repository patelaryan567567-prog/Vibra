import React, { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Flame,
  Heart,
  Mic2,
  Play,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { AiDiscoveryPanel } from '../components/AiDiscoveryPanel';
import { ApiNoticeBanner } from '../components/ApiNoticeBanner';
import { AudioBeats } from '../components/AudioBeats';
import { PopularSingersSection } from '../components/PopularSingersSection';
import { TrackCard, TrackCardSkeleton } from '../components/TrackCard';
import { DISCOVERY_CATEGORIES, EXPLORE_VIBE_IMAGE } from '../constants/categories';
import { FEATURED_ARTISTS } from '../constants/featuredArtists';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { ApiError, fetchCategoryTracks } from '../services/api';
import type { CategoryId, Track } from '../types/music';
import { NEON_CARD_THEMES } from '../utils/neonThemes';

interface ExplorePageProps {
  onAddToPlaylist: (track: Track) => void;
  onRunSearchQuery: (query: string) => void;
}

const MOOD_STYLES: Record<
  CategoryId,
  { border: string; icon: React.ReactNode; label: string }
> = {
  trending: {
    border: 'border-white/15 hover:border-amber-400/50',
    icon: <Flame className="w-4 h-4 text-amber-300" />,
    label: 'Viral Hits',
  },
  energetic: {
    border: 'border-white/15 hover:border-[#8CA2FF]/50',
    icon: <Zap className="w-4 h-4 text-[#98ACFF]" />,
    label: 'Gym & Party',
  },
  sad: {
    border: 'border-white/15 hover:border-sky-300/50',
    icon: <Heart className="w-4 h-4 text-sky-300" />,
    label: 'Late Night',
  },
  discover: {
    border: 'border-white/15 hover:border-emerald-300/50',
    icon: <Compass className="w-4 h-4 text-emerald-300" />,
    label: 'Fresh Vibes',
  },
};

export function ExplorePage({ onAddToPlaylist, onRunSearchQuery }: ExplorePageProps) {
  const { playTrack } = usePlayer();
  const { isFavourite, toggleFavourite } = useLibrary();

  const [selectedCategory, setSelectedCategory] = useState<CategoryId | null>(null);
  const [catTracks, setCatTracks] = useState<Track[]>([]);
  const [loadingCat, setLoadingCat] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  const [chartTracks, setChartTracks] = useState<Track[]>([]);
  const [loadingChart, setLoadingChart] = useState(true);
  const [chartError, setChartError] = useState<string | null>(null);

  const loadIndiaChart = async (refresh = false) => {
    setLoadingChart(true);
    setChartError(null);
    try {
      const tracks = await fetchCategoryTracks({
        category: 'trending',
        region: 'IN',
        lang: 'all',
        refresh,
      });
      setChartTracks(tracks);
    } catch (err) {
      setChartTracks([]);
      setChartError(
        err instanceof ApiError ? err.message : 'Unable to load India top chart right now.'
      );
    } finally {
      setLoadingChart(false);
    }
  };

  useEffect(() => {
    void loadIndiaChart(false);
  }, []);

  const topIndiaChart = useMemo(() => {
    if (chartTracks.length === 0) return [];
    return [...chartTracks]
      .sort((a, b) => (b.viewCountRaw ?? 0) - (a.viewCountRaw ?? 0))
      .slice(0, 6);
  }, [chartTracks]);

  const openMoodWorld = async (id: CategoryId, refresh = false) => {
    setSelectedCategory(id);
    setLoadingCat(true);
    setCatError(null);
    try {
      const tracks = await fetchCategoryTracks({
        category: id,
        region: 'IN',
        lang: 'all',
        refresh,
        ai: id === 'energetic' || id === 'sad',
      });
      setCatTracks(tracks);
      window.setTimeout(() => {
        const el = document.getElementById('explore-mood-results');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch (err) {
      setCatTracks([]);
      setCatError(
        err instanceof ApiError ? err.message : 'Unable to fetch mood tracks right now.'
      );
    } finally {
      setLoadingCat(false);
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeMeta = DISCOVERY_CATEGORIES.find((c) => c.id === selectedCategory);

  return (
    <div className="space-y-7 sm:space-y-10 pb-8 w-full max-w-full min-w-0 overflow-x-clip">
      {/* Animated Neon Vinyl & Soundwave Explore Hero Banner */}
      <div className="relative rounded-[26px] p-[2px] overflow-hidden shadow-[0_0_36px_-10px_rgba(0,245,255,0.55),0_0_30px_-10px_rgba(255,46,151,0.5)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[55%] vibra-spin-border"
          style={{
            background:
              'conic-gradient(from 0deg, #00F5FF, #00F5A0, #FFBE0B, #FF2E97, #A855F7, #00F5FF)',
          }}
        />
        <section className="relative rounded-[24px] overflow-hidden bg-[#0E071D] w-full max-w-full min-w-0">
          <img
            src={EXPLORE_VIBE_IMAGE}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-90 vibra-hero-kenburns"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-transparent via-[#00F5FF]/30 to-transparent vibra-laser-sweep mix-blend-screen"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0518]/88 via-[#120726]/58 to-[#0B0518]/25"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0518]/82 via-transparent to-[#1B0933]/30"
          />

          <div className="relative z-10 p-5 sm:p-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl min-w-0">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/50 border border-[#00F5FF]/55 backdrop-blur-sm shadow-[0_0_16px_-4px_rgba(0,245,255,0.65)]">
                  <AudioBeats isPlaying variant="inline" barCount={4} accentColor="#00F5FF" />
                  <span className="font-retro-neon text-[10.5px] uppercase tracking-wider text-[#7EF9FF] text-neon-cyan whitespace-nowrap">
                    Explore &amp; AI Studio
                  </span>
                </div>
                <h1 className="font-festival text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-gradient-vibe">
                  Discover your next obsession
                </h1>
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                  Describe any vibe for instant AI playlists, spin India&apos;s live top chart, or browse {FEATURED_ARTISTS.length} iconic singers by mood.
                </p>
              </div>

              {topIndiaChart[0] && (
                <button
                  type="button"
                  onClick={() => playTrack(topIndiaChart[0], topIndiaChart)}
                  className="self-start sm:self-auto h-10 sm:h-11 px-5 rounded-full bg-gradient-to-r from-[#FF2E97] via-[#FF5400] to-[#FFBE0B] hover:brightness-110 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 whitespace-nowrap shrink-0 shadow-[0_0_24px_-4px_rgba(255,46,151,0.85)] transition-all active:scale-95"
                >
                  <Play className="w-4 h-4 fill-white text-white" />
                  <span>Play India #1</span>
                </button>
              )}
            </div>

          {/* Quick Section Jump Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
            <button
              type="button"
              onClick={() => scrollToSection('explore-ai-studio')}
              className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>AI Studio</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('explore-india-chart')}
              className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <TrendingUp className="w-3.5 h-3.5 text-rose-300" />
              <span>Top in India</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('explore-mood-worlds')}
              className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Compass className="w-3.5 h-3.5 text-cyan-300" />
              <span>Mood Worlds</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('explore-singers')}
              className="px-3.5 py-1.5 rounded-full bg-black/45 hover:bg-black/65 border border-[#00F5A0]/55 text-xs font-bold text-[#6EE7B7] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Mic2 className="w-3.5 h-3.5 text-[#00F5A0]" />
              <span>{FEATURED_ARTISTS.length} Singers</span>
            </button>
          </div>
        </div>
      </section>
      </div>

      {/* AI Discovery Panel */}
      <div id="explore-ai-studio" className="scroll-mt-20 w-full max-w-full min-w-0">
        <AiDiscoveryPanel
          onAddToPlaylist={onAddToPlaylist}
          onRunSearchQuery={onRunSearchQuery}
        />
      </div>

      {/* Live Top in India Ranked Chart */}
      <section
        id="explore-india-chart"
        className="space-y-3.5 sm:space-y-4 w-full max-w-full min-w-0 overflow-x-clip scroll-mt-20"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#FF85C0] shrink-0 drop-shadow-[0_0_8px_rgba(255,46,151,0.85)]" />
              <h2 className="font-festival text-lg sm:text-2xl font-extrabold tracking-tight truncate text-gradient-fire">
                Top Played in India
              </h2>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Live ranking sorted by most plays on YouTube Music India
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {topIndiaChart.length > 0 && (
              <button
                type="button"
                onClick={() => playTrack(topIndiaChart[0], topIndiaChart)}
                className="h-9 px-3.5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-400 hover:to-rose-400 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shadow-lg transition-all active:scale-95"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play All</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void loadIndiaChart(true)}
              disabled={loadingChart}
              aria-label="Refresh India top chart"
              className="h-9 w-9 sm:w-auto sm:px-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all active:scale-95 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingChart ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {loadingChart ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-[72px] rounded-2xl bg-white/5 border border-white/10 animate-pulse"
              />
            ))}
          </div>
        ) : chartError ? (
          <ApiNoticeBanner message={chartError} onRetry={() => void loadIndiaChart(true)} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
            {topIndiaChart.map((track, idx) => {
              const fav = isFavourite(track.id);
              const isTop = idx === 0;
              const neon = NEON_CARD_THEMES[idx % NEON_CARD_THEMES.length];
              return (
                <div
                  key={track.id}
                  style={{
                    boxShadow: isTop
                      ? `0 0 26px -6px ${neon.hex}B5`
                      : neon.glowShadow,
                  }}
                  className={`group relative overflow-hidden flex items-center gap-3 p-2.5 pl-4 sm:p-3 sm:pl-4 rounded-2xl border transition-all min-w-0 ${neon.surfaceTint} ${
                    isTop ? 'border-[#FFBE0B]/80' : neon.borderClass
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-2 left-0 w-[4px] rounded-r-full"
                    style={{
                      background: neon.sideBarGradient,
                      boxShadow: `0 0 12px 1px ${neon.hex}`,
                    }}
                  />
                  <span
                    className="w-7 text-center font-retro-neon text-sm font-extrabold shrink-0"
                    style={{
                      color: isTop ? '#FFE066' : neon.hexSecondary,
                      textShadow: `0 0 10px ${neon.hex}`,
                    }}
                  >
                    #{idx + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() => playTrack(track, topIndiaChart)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left"
                  >
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-[#1D0F32] ring-1 ring-white/20 shrink-0">
                      <img
                        src={track.thumbnail}
                        alt={track.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Play className="w-4 h-4 text-white fill-white" />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className={`text-xs sm:text-sm font-bold text-white leading-snug line-clamp-1 ${neon.titleHoverClass} transition-colors`}>
                        {track.title}
                      </p>
                      <p className="text-[11px] sm:text-xs text-slate-200 truncate mt-0.5">
                        {track.artist}
                        {track.viewCount ? ` · ${track.viewCount}` : ''}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleFavourite(track)}
                      aria-label={fav ? 'Remove from favourites' : 'Save to favourites'}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                        fav ? 'text-[#FF55B8] bg-[#FF2E97]/20' : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${fav ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => playTrack(track, topIndiaChart)}
                      aria-label={`Play ${track.title}`}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform active:scale-95 ${neon.playBtnClass}`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Four Curated Mood Worlds (Clean 2x2 Grid on Mobile, 4-col on Desktop) */}
      <section
        id="explore-mood-worlds"
        className="space-y-3.5 sm:space-y-4 w-full max-w-full min-w-0 overflow-x-clip scroll-mt-20"
      >
        <div>
          <h2 className="font-festival text-lg sm:text-2xl font-extrabold tracking-tight text-gradient-aurora">
            Curated Mood Worlds
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Tap a world to load live tracks tailored to that feeling
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full max-w-full min-w-0">
          {DISCOVERY_CATEGORIES.map((cat, idx) => {
            const isSelected = selectedCategory === cat.id;
            const style = MOOD_STYLES[cat.id];
            const neon = NEON_CARD_THEMES[idx % NEON_CARD_THEMES.length];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => void openMoodWorld(cat.id, isSelected)}
                style={{
                  boxShadow: isSelected
                    ? `0 0 28px -4px ${neon.hex}`
                    : neon.glowShadow,
                }}
                className={`group relative h-32 sm:h-40 rounded-2xl overflow-hidden border text-left p-3.5 pl-4 sm:p-4 sm:pl-4 flex flex-col justify-between transition-all hover:-translate-y-0.5 active:scale-95 bg-[#120824] ${
                  isSelected
                    ? 'border-white ring-2 ring-white/50'
                    : neon.borderClass
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-2.5 left-0 w-[3.5px] rounded-r-full z-20"
                  style={{
                    background: neon.sideBarGradient,
                    boxShadow: `0 0 12px 1px ${neon.hex}`,
                  }}
                />
                <img
                  src={cat.coverImage}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover blur-[1.5px] scale-105 opacity-95 transition-transform duration-300 group-hover:scale-112"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0518]/86 via-[#0B0518]/38 to-transparent"
                />

                <div className="relative z-10 flex items-center justify-between w-full">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-black/50 backdrop-blur-md border border-white/25">
                    {style.icon}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-[10px] font-bold uppercase tracking-wide"
                    style={{ color: neon.hexSecondary }}
                  >
                    {style.label}
                  </span>
                </div>

                <div className="relative z-10 min-w-0">
                  <h3
                    className="font-festival text-sm sm:text-base font-extrabold text-white leading-tight truncate"
                    style={{ textShadow: `0 0 12px ${neon.hex}B0` }}
                  >
                    {cat.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-white/90 line-clamp-1 mt-0.5">
                    {isSelected ? 'Loaded below' : 'Tap to explore mix'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Mood Results — Horizontal Scroll Carousel */}
      {selectedCategory && activeMeta && (
        <section
          id="explore-mood-results"
          className="space-y-3.5 sm:space-y-4 w-full max-w-full min-w-0 overflow-x-clip scroll-mt-20"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-bold text-white">{activeMeta.title}</h3>
              <p className="text-xs text-slate-400">{activeMeta.subtitle}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {catTracks.length > 0 && (
                <button
                  type="button"
                  onClick={() => playTrack(catTracks[0], catTracks)}
                  className="h-9 px-4 rounded-full bg-white text-slate-950 hover:bg-amber-50 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-lg active:scale-95"
                >
                  <Play className="w-3.5 h-3.5 fill-slate-950 text-slate-950" />
                  <span>Play Mix</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void openMoodWorld(selectedCategory, true)}
                disabled={loadingCat}
                className="h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 active:scale-95"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingCat ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {loadingCat ? (
            <div className="flex gap-3 sm:gap-4 w-full max-w-full overflow-x-auto pb-2 no-scrollbar">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="w-[68vw] max-w-[258px] sm:w-[248px] md:w-[258px] lg:w-[270px] shrink-0"
                >
                  <TrackCardSkeleton />
                </div>
              ))}
            </div>
          ) : catError ? (
            <ApiNoticeBanner
              message={catError}
              onRetry={() => void openMoodWorld(selectedCategory, true)}
            />
          ) : (
            <div className="flex gap-3 sm:gap-4 w-full max-w-full overflow-x-auto pb-3 pt-1 snap-x snap-mandatory no-scrollbar">
              {catTracks.map((track, idx) => (
                <div
                  key={track.id}
                  className="w-[68vw] max-w-[258px] sm:w-[248px] md:w-[258px] lg:w-[270px] shrink-0 snap-start"
                >
                  <TrackCard
                    track={track}
                    accentIndex={idx}
                    queueContext={catTracks}
                    onAddToPlaylist={onAddToPlaylist}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Popular Singers Directory — Horizontal Scroll */}
      <div id="explore-singers" className="scroll-mt-20 w-full max-w-full min-w-0 overflow-x-clip">
        <PopularSingersSection layout="horizontal" />
      </div>
    </div>
  );
}
