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
import { DISCOVERY_CATEGORIES, NOCTURNE_HERO_IMAGE } from '../constants/categories';
import { FEATURED_ARTISTS } from '../constants/featuredArtists';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { ApiError, fetchCategoryTracks } from '../services/api';
import type { CategoryId, Track } from '../types/music';

interface ExplorePageProps {
  onAddToPlaylist: (track: Track) => void;
  onRunSearchQuery: (query: string) => void;
}

const MOOD_STYLES: Record<CategoryId, { icon: React.ReactNode; label: string }> = {
  trending: {
    icon: <Flame className="w-4 h-4 text-[#F2B8A2]" />,
    label: 'Viral Hits',
  },
  energetic: {
    icon: <Zap className="w-4 h-4 text-[#C4B5FD]" />,
    label: 'Gym & Party',
  },
  sad: {
    icon: <Heart className="w-4 h-4 text-[#D8B4FE]" />,
    label: 'Late Night',
  },
  discover: {
    icon: <Compass className="w-4 h-4 text-[#C7D2FE]" />,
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
    <div className="space-y-8 sm:space-y-11 pb-8 w-full max-w-full min-w-0 overflow-x-clip">
      {/* Cohesive Nocturne Velvet Explore Hero */}
      <section className="relative rounded-[26px] overflow-hidden bg-[#0B0714] border border-white/[0.09] shadow-[0_24px_56px_-22px_rgba(124,92,224,0.42)] w-full max-w-full min-w-0">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-[1px] z-20 bg-gradient-to-r from-transparent via-[#DDD6FE]/45 to-transparent"
        />
        <img
          src={NOCTURNE_HERO_IMAGE}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-85 vibra-hero-kenburns"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#07050C]/92 via-[#0A0714]/68 to-[#07050C]/25"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07050C]/82 via-transparent to-transparent"
        />

        <div className="relative z-10 p-5 sm:p-8 lg:p-9 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2.5 max-w-2xl min-w-0">
              <div className="inline-flex items-center gap-2 text-[10.5px] sm:text-[11px] font-medium uppercase tracking-[0.22em] text-[#DDD6FE]/85">
                <AudioBeats isPlaying variant="inline" barCount={3} accentColor="#C4B5FD" />
                <span>Explore &amp; AI Studio</span>
              </div>
              <h1 className="font-editorial text-2xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight leading-[1.1] text-white">
                Discover your next <span className="italic text-gradient-iris">obsession.</span>
              </h1>
              <p className="text-xs sm:text-sm text-[#CFC8DE]/85 leading-relaxed max-w-xl">
                Describe any vibe for instant playlists, stream India&apos;s live top chart, or browse {FEATURED_ARTISTS.length} iconic singers by mood.
              </p>
            </div>

            {topIndiaChart[0] && (
              <button
                type="button"
                onClick={() => playTrack(topIndiaChart[0], topIndiaChart)}
                className="self-start sm:self-auto h-10 sm:h-11 px-5 rounded-full bg-gradient-to-r from-[#7C5CE0] via-[#9D7AFF] to-[#B794F6] hover:brightness-110 border border-white/20 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 shadow-[0_0_26px_-6px_rgba(157,122,255,0.85)] transition-all active:scale-95"
              >
                <Play className="w-4 h-4 fill-white text-white" />
                <span>Play India #1</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
            {[
              { id: 'explore-ai-studio', icon: Sparkles, label: 'AI Studio' },
              { id: 'explore-india-chart', icon: TrendingUp, label: 'Top in India' },
              { id: 'explore-mood-worlds', icon: Compass, label: 'Mood Worlds' },
              { id: 'explore-singers', icon: Mic2, label: `${FEATURED_ARTISTS.length} Singers` },
            ].map((pill) => {
              const Icon = pill.icon;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => scrollToSection(pill.id)}
                  className="px-3.5 py-1.5 rounded-full bg-[#130E22]/78 hover:bg-[#1E1634]/95 border border-white/[0.12] hover:border-[#A78BFA]/45 text-xs font-medium text-[#E9E4F5] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all"
                >
                  <Icon className="w-3.5 h-3.5 text-[#C4B5FD]" />
                  <span>{pill.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* AI Discovery Panel */}
      <div id="explore-ai-studio" className="scroll-mt-20 w-full max-w-full min-w-0">
        <AiDiscoveryPanel
          onAddToPlaylist={onAddToPlaylist}
          onRunSearchQuery={onRunSearchQuery}
        />
      </div>

      {/* Live Top in India Ranked List (Clean Hairline Rows) */}
      <section
        id="explore-india-chart"
        className="space-y-3.5 sm:space-y-4 w-full max-w-full min-w-0 overflow-x-clip scroll-mt-20 mobile-section-cv"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold tracking-tight truncate text-white">
              Top Played in <span className="italic text-[#C4B5FD]">India</span>
            </h2>
            <p className="text-xs text-[#9E94B8] mt-0.5">
              Live ranking sorted by most plays on YouTube Music India
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {topIndiaChart.length > 0 && (
              <button
                type="button"
                onClick={() => playTrack(topIndiaChart[0], topIndiaChart)}
                className="h-9 px-4 rounded-full bg-[#9D7AFF]/18 hover:bg-[#9D7AFF]/30 border border-[#A78BFA]/45 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-all active:scale-95"
              >
                <Play className="w-3.5 h-3.5 fill-current text-[#DDD6FE]" />
                <span>Play All</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void loadIndiaChart(true)}
              disabled={loadingChart}
              aria-label="Refresh India top chart"
              className="h-9 w-9 sm:w-auto sm:px-3.5 rounded-full bg-[#120D1F] hover:bg-[#1B1430] border border-white/[0.09] text-xs font-medium text-[#CFC8DE] hover:text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all active:scale-95 disabled:opacity-50"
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
                className="h-[72px] rounded-2xl bg-[#0F0B19] border border-white/[0.06] animate-pulse"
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
              return (
                <div
                  key={track.id}
                  className={`group flex items-center gap-3 p-2.5 sm:p-3 rounded-2xl border transition-all min-w-0 ${
                    isTop
                      ? 'bg-[#171128]/92 border-[#A78BFA]/45 shadow-[0_12px_30px_-16px_rgba(157,122,255,0.5)]'
                      : 'bg-[#0F0B19]/82 hover:bg-[#161026]/92 border-white/[0.07] hover:border-[#A78BFA]/35'
                  }`}
                >
                  <span
                    className={`w-6 text-center font-mono-tabular text-xs font-medium shrink-0 ${
                      isTop ? 'text-[#F2B8A2]' : 'text-[#8F86A8]'
                    }`}
                  >
                    {idx + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() => playTrack(track, topIndiaChart)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left"
                  >
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-[#181228] ring-1 ring-white/[0.08] shrink-0">
                      <img
                        src={track.thumbnail}
                        alt={track.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Play className="w-4 h-4 text-white fill-white" />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-semibold text-white leading-snug line-clamp-1 group-hover:text-[#DDD6FE] transition-colors">
                        {track.title}
                      </p>
                      <p className="text-[11px] sm:text-xs text-[#9E94B8] truncate mt-0.5">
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
                        fav ? 'text-rose-400 bg-rose-500/12' : 'text-[#9E94B8] hover:text-white hover:bg-white/[0.07]'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${fav ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => playTrack(track, topIndiaChart)}
                      aria-label={`Play ${track.title}`}
                      className="w-8 h-8 rounded-full bg-[#9D7AFF]/18 group-hover:bg-[#9D7AFF] text-[#DDD6FE] group-hover:text-white border border-[#A78BFA]/30 flex items-center justify-center transition-all active:scale-95"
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

      {/* Four Curated Mood Worlds */}
      <section
        id="explore-mood-worlds"
        className="space-y-3.5 sm:space-y-4 w-full max-w-full min-w-0 overflow-x-clip scroll-mt-20 mobile-section-cv"
      >
        <div>
          <h2 className="font-editorial text-xl sm:text-2xl font-semibold tracking-tight text-white">
            Curated Mood <span className="italic text-[#C4B5FD]">Worlds</span>
          </h2>
          <p className="text-xs text-[#9E94B8] mt-0.5">
            Tap a world to load live tracks tailored to that feeling
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full max-w-full min-w-0">
          {DISCOVERY_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const style = MOOD_STYLES[cat.id];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => void openMoodWorld(cat.id, isSelected)}
                className={`group relative h-32 sm:h-40 rounded-2xl overflow-hidden border text-left p-3.5 sm:p-4 flex flex-col justify-between transition-all hover:-translate-y-0.5 active:scale-[0.98] bg-[#0F0B19] ${
                  isSelected
                    ? 'border-[#C4B5FD]/70 shadow-[0_14px_34px_-12px_rgba(157,122,255,0.55)]'
                    : 'border-white/[0.08] hover:border-[#A78BFA]/45 hover:shadow-[0_14px_30px_-16px_rgba(157,122,255,0.4)]'
                }`}
              >
                <img
                  src={cat.coverImage}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover md:blur-[1.5px] scale-105 opacity-75 transition-transform duration-500 group-hover:scale-110"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080510]/90 via-[#120C24]/52 to-transparent"
                />

                <div className="relative z-10 flex items-center justify-between w-full">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-black/45 backdrop-blur-md border border-white/[0.12]">
                    {style.icon}
                  </span>
                  <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#DDD6FE]/85">
                    {style.label}
                  </span>
                </div>

                <div className="relative z-10 min-w-0">
                  <h3 className="font-editorial text-sm sm:text-base font-semibold text-white leading-tight truncate">
                    {cat.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[#CFC8DE]/85 line-clamp-1 mt-0.5">
                    {isSelected ? 'Loaded below' : 'Tap to explore mix'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Mood Results */}
      {selectedCategory && activeMeta && (
        <section
          id="explore-mood-results"
          className="space-y-3.5 sm:space-y-4 w-full max-w-full min-w-0 overflow-x-clip scroll-mt-20"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-editorial text-lg sm:text-xl font-semibold text-white">
                {activeMeta.title}
              </h3>
              <p className="text-xs text-[#9E94B8]">{activeMeta.subtitle}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {catTracks.length > 0 && (
                <button
                  type="button"
                  onClick={() => playTrack(catTracks[0], catTracks)}
                  className="h-9 px-4 rounded-full bg-gradient-to-r from-[#7C5CE0] to-[#A78BFA] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg active:scale-95"
                >
                  <Play className="w-3.5 h-3.5 fill-white text-white" />
                  <span>Play Mix</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void openMoodWorld(selectedCategory, true)}
                disabled={loadingCat}
                className="h-9 px-3.5 rounded-full bg-[#120D1F] hover:bg-[#1B1430] border border-white/[0.1] text-xs font-medium text-[#CFC8DE] hover:text-white inline-flex items-center gap-1.5 active:scale-95"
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

      {/* Popular Singers Directory */}
      <div id="explore-singers" className="scroll-mt-20 w-full max-w-full min-w-0 overflow-x-clip mobile-section-cv">
        <PopularSingersSection layout="horizontal" />
      </div>
    </div>
  );
}
