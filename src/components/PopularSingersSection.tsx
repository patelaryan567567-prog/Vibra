import React, { useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Mic2, Music2, Sparkles } from 'lucide-react';
import { FEATURED_ARTISTS, type FeaturedArtistInfo } from '../constants/featuredArtists';
import { useArtistNavigation } from '../context/ArtistNavigationContext';

interface PopularSingersSectionProps {
  title?: string;
  subtitle?: string;
  defaultShowAll?: boolean;
  activeArtistName?: string;
  layout?: 'horizontal' | 'grid';
}

type SingerGroupFilter = 'all' | 'top12' | 'romantic' | 'punjabi' | 'evergreen';

const GROUP_TABS: Array<{ id: SingerGroupFilter; label: string }> = [
  { id: 'all', label: `All (${FEATURED_ARTISTS.length})` },
  { id: 'top12', label: 'Top 12' },
  { id: 'romantic', label: 'Romantic & Soul' },
  { id: 'punjabi', label: 'Punjabi & Hip-Hop' },
  { id: 'evergreen', label: 'Evergreen' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

export function PopularSingersSection({
  title = 'Popular Singers',
  subtitle = 'Explore full discographies sorted by Romantic, Sad, Chill, Party, and Classics',
  defaultShowAll = false,
  activeArtistName,
  layout = 'grid',
}: PopularSingersSectionProps) {
  const { openArtistPage } = useArtistNavigation();
  const [groupFilter, setGroupFilter] = useState<SingerGroupFilter>('all');
  const [showAll, setShowAll] = useState<boolean>(defaultShowAll);
  const [searchText, setSearchText] = useState<string>('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const scrollRowRef = useRef<HTMLDivElement | null>(null);

  const filteredArtists = useMemo<FeaturedArtistInfo[]>(() => {
    const q = searchText.trim().toLowerCase();
    return FEATURED_ARTISTS.filter((artist) => {
      if (q) {
        const hay = `${artist.name} ${artist.tagline} ${artist.primaryLanguage} ${artist.signatureSongs.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (groupFilter === 'top12') return artist.rank <= 12;
      if (groupFilter === 'romantic') {
        return artist.defaultMoods.includes('romantic') || artist.defaultMoods.includes('sad');
      }
      if (groupFilter === 'punjabi') {
        return artist.primaryLanguage === 'Punjabi' || artist.defaultMoods.includes('energetic');
      }
      if (groupFilter === 'evergreen') {
        return artist.defaultMoods.includes('classics');
      }
      return true;
    });
  }, [groupFilter, searchText]);

  const isHorizontal = layout === 'horizontal';

  const visibleArtists = useMemo(() => {
    if (isHorizontal || showAll || searchText.trim() || groupFilter !== 'all') {
      return filteredArtists;
    }
    return filteredArtists.slice(0, 12);
  }, [filteredArtists, isHorizontal, showAll, searchText, groupFilter]);

  const scrollByAmount = (direction: 'left' | 'right') => {
    const node = scrollRowRef.current;
    if (!node) return;
    const offset = Math.max(260, Math.round(node.clientWidth * 0.78));
    node.scrollBy({
      left: direction === 'left' ? -offset : offset,
      behavior: 'smooth',
    });
  };

  const activeNorm = (activeArtistName || '').trim().toLowerCase();

  return (
    <section className="w-full max-w-full min-w-0 space-y-4 overflow-x-clip">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <Mic2 className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
            <p className="text-[10.5px] sm:text-[11px] font-medium text-[#C4B5FD]/80 tracking-[0.2em] uppercase">
              Artist Hub · Mood Catalogs
            </p>
          </div>
          <h2 className="font-editorial text-xl sm:text-2xl font-semibold tracking-tight mt-0.5 leading-snug text-white">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-[13px] text-[#9E94B8] mt-0.5 leading-snug">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto max-w-full min-w-0">
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Filter singer..."
            aria-label="Filter popular singers"
            className="h-9 flex-1 sm:flex-none min-w-0 sm:w-44 px-3.5 rounded-full bg-[#120D1F] border border-white/[0.09] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#A78BFA]/55 focus:ring-2 focus:ring-[#9D7AFF]/20 transition-all"
          />

          {isHorizontal && (
            <div className="hidden sm:flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => scrollByAmount('left')}
                aria-label="Scroll singers left"
                className="h-9 w-9 rounded-full bg-[#120D1F] hover:bg-[#1B1430] border border-white/[0.08] text-[#CFC8DE] hover:text-white inline-flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollByAmount('right')}
                aria-label="Scroll singers right"
                className="h-9 w-9 rounded-full bg-[#120D1F] hover:bg-[#1B1430] border border-white/[0.08] text-[#CFC8DE] hover:text-white inline-flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {!isHorizontal && groupFilter === 'all' && !searchText.trim() && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="h-9 px-3.5 rounded-full bg-[#120D1F] hover:bg-[#1B1430] border border-white/[0.09] text-xs font-medium text-[#CFC8DE] hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <span>{showAll ? 'Show Top 12' : `View All (${FEATURED_ARTISTS.length})`}</span>
              {showAll ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Cohesive Filter Tabs */}
      <div
        className="flex items-center gap-1.5 w-full max-w-full min-w-0 overflow-x-auto no-scrollbar pb-0.5"
        role="tablist"
        aria-label="Singer style categories"
      >
        {GROUP_TABS.map((tab) => {
          const active = groupFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setGroupFilter(tab.id)}
              className={`h-8 sm:h-9 px-3.5 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 transition-all ${
                active
                  ? 'bg-[#9D7AFF]/20 border-[#A78BFA]/60 text-white shadow-[0_0_18px_-8px_rgba(157,122,255,0.8)]'
                  : 'bg-[#100C1A] border-white/[0.08] text-[#B8B0CC] hover:text-white hover:border-white/20'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Refined Singer Cards */}
      <div
        ref={scrollRowRef}
        className={
          isHorizontal
            ? 'flex gap-2.5 sm:gap-3.5 w-full max-w-full min-w-0 overflow-x-auto pb-3 pt-1 snap-x snap-mandatory no-scrollbar'
            : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3.5 w-full max-w-full min-w-0'
        }
      >
        {visibleArtists.map((artist) => {
          const isCurrent = Boolean(
            activeNorm &&
              (artist.name.toLowerCase() === activeNorm ||
                activeNorm.includes(artist.name.toLowerCase()) ||
                artist.name.toLowerCase().includes(activeNorm))
          );
          const hasImgError = Boolean(failedImages[artist.name]);

          return (
            <button
              key={artist.name}
              type="button"
              onClick={() => openArtistPage(artist.name)}
              className={`group relative overflow-hidden rounded-2xl p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] flex flex-col justify-between min-w-0 bg-gradient-to-b from-[#151024]/92 to-[#0C0915]/96 border ${
                isHorizontal
                  ? 'w-[146px] sm:w-[164px] md:w-[176px] lg:w-[186px] shrink-0 snap-start'
                  : 'w-full'
              } ${
                isCurrent
                  ? 'border-[#C4B5FD]/70 shadow-[0_14px_30px_-14px_rgba(157,122,255,0.6)]'
                  : 'border-white/[0.075] hover:border-[#A78BFA]/45 hover:shadow-[0_14px_28px_-16px_rgba(157,122,255,0.42)]'
              }`}
            >
              <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#181228] ring-1 ring-white/[0.08] mb-2.5">
                {artist.posterUrl && !hasImgError ? (
                  <img
                    src={artist.posterUrl}
                    alt={artist.name}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [artist.name]: true }))
                    }
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#DDD6FE] font-editorial font-semibold text-2xl">
                    {getInitials(artist.name)}
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <span className="absolute top-1.5 right-1.5 font-mono-tabular text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-black/70 border border-white/[0.14] text-[#DDD6FE]">
                  #{artist.rank}
                </span>
              </div>

              <div className="relative z-10 w-full min-w-0 overflow-hidden space-y-0.5 px-0.5">
                <h3 className="font-display text-[13px] sm:text-sm font-semibold text-white group-hover:text-[#DDD6FE] transition-colors line-clamp-1">
                  {artist.name}
                </h3>
                <p className="text-[10.5px] sm:text-[11px] text-[#9E94B8] line-clamp-1">
                  {artist.tagline}
                </p>
                <p className="text-[10px] text-[#8E84A8] pt-0.5 flex items-center gap-1 min-w-0">
                  <Music2 className="w-2.5 h-2.5 shrink-0 text-[#A78BFA]/75" />
                  <span className="truncate min-w-0">
                    {artist.signatureSongs.slice(0, 2).join(' · ')}
                  </span>
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {!isHorizontal && groupFilter === 'all' && !searchText.trim() && !showAll && (
        <div className="pt-1 flex justify-center">
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="h-10 max-w-full px-5 rounded-full bg-[#130E22] hover:bg-[#1C1532] border border-white/[0.1] hover:border-[#A78BFA]/45 text-xs font-medium text-white inline-flex items-center gap-2 whitespace-nowrap transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
            <span className="truncate">Show All {FEATURED_ARTISTS.length} Singers</span>
          </button>
        </div>
      )}
    </section>
  );
}
