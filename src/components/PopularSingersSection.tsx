import React, { useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Mic2, Music2, Sparkles } from 'lucide-react';
import { FEATURED_ARTISTS, type FeaturedArtistInfo } from '../constants/featuredArtists';
import { useArtistNavigation } from '../context/ArtistNavigationContext';
import { NEON_CARD_THEMES } from '../utils/neonThemes';

interface PopularSingersSectionProps {
  title?: string;
  subtitle?: string;
  defaultShowAll?: boolean;
  activeArtistName?: string;
  layout?: 'horizontal' | 'grid';
}

type SingerGroupFilter = 'all' | 'top12' | 'romantic' | 'punjabi' | 'evergreen';

const GROUP_TABS: Array<{ id: SingerGroupFilter; label: string }> = [
  { id: 'all', label: `All Popular Singers (${FEATURED_ARTISTS.length})` },
  { id: 'top12', label: 'Top 12 Spotlight' },
  { id: 'romantic', label: 'Romantic & Soul' },
  { id: 'punjabi', label: 'Punjabi & Hip-Hop' },
  { id: 'evergreen', label: '90s & Evergreen' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

export function PopularSingersSection({
  title = 'Popular Singers & Categorized Catalogs',
  subtitle = 'Open any singer to explore all their songs divided into Romantic, Sad, Chill, Party, and Classics',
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
        return (
          artist.defaultMoods.includes('romantic') ||
          artist.defaultMoods.includes('sad')
        );
      }
      if (groupFilter === 'punjabi') {
        return (
          artist.primaryLanguage === 'Punjabi' ||
          artist.defaultMoods.includes('energetic')
        );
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
            <Mic2 className="w-3.5 h-3.5 text-[#00F5A0] shrink-0 drop-shadow-[0_0_8px_rgba(0,245,160,0.85)]" />
            <p className="font-retro-neon text-[11px] sm:text-xs text-[#6EE7B7] text-neon-emerald tracking-wider uppercase">
              Artist Hub · Mood Discographies
            </p>
          </div>
          <h2 className="font-festival text-lg sm:text-2xl font-extrabold tracking-tight mt-0.5 leading-snug text-gradient-vibe">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5 leading-snug">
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
            className="h-9 flex-1 sm:flex-none min-w-0 sm:w-48 px-3 rounded-full bg-[#160B2B] border border-[#C084FC]/40 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00F5FF] focus:ring-2 focus:ring-[#00F5FF]/25 transition-all"
          />

          {isHorizontal && (
            <div className="hidden sm:flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => scrollByAmount('left')}
                aria-label="Scroll singers left"
                className="h-9 w-9 rounded-xl bg-[#0F121B] hover:bg-[#171B27] border border-white/[0.08] text-slate-300 hover:text-white inline-flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollByAmount('right')}
                aria-label="Scroll singers right"
                className="h-9 w-9 rounded-xl bg-[#0F121B] hover:bg-[#171B27] border border-white/[0.08] text-slate-300 hover:text-white inline-flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {!isHorizontal && groupFilter === 'all' && !searchText.trim() && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="h-9 px-3 rounded-xl bg-[#0F121B] hover:bg-[#171B27] border border-white/[0.08] text-xs font-semibold text-slate-200 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <span>{showAll ? 'Show Top 12' : `View All (${FEATURED_ARTISTS.length})`}</span>
              {showAll ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Interactive Colorful Filter Tabs */}
      <div
        className="flex items-center gap-1.5 w-full max-w-full min-w-0 overflow-x-auto no-scrollbar pb-1"
        role="tablist"
        aria-label="Singer style categories"
      >
        {GROUP_TABS.map((tab, tIdx) => {
          const active = groupFilter === tab.id;
          const tabNeon = NEON_CARD_THEMES[tIdx % NEON_CARD_THEMES.length];
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setGroupFilter(tab.id)}
              style={
                active
                  ? { boxShadow: `0 0 18px -4px ${tabNeon.hex}` }
                  : undefined
              }
              className={`h-8 sm:h-9 px-3 sm:px-3.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                active
                  ? `${tabNeon.playBtnClass} border border-white/40`
                  : `bg-[#150A2A]/90 text-slate-200 hover:text-white border ${tabNeon.borderClass}`
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Singer Poster Cards — Colorful Neon Side Glows */}
      <div
        ref={scrollRowRef}
        className={
          isHorizontal
            ? 'flex gap-2.5 sm:gap-3 w-full max-w-full min-w-0 overflow-x-auto pb-3 pt-1 snap-x snap-mandatory no-scrollbar'
            : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3 w-full max-w-full min-w-0'
        }
      >
        {visibleArtists.map((artist, aIdx) => {
          const neon = NEON_CARD_THEMES[aIdx % NEON_CARD_THEMES.length];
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
              style={{
                boxShadow: isCurrent
                  ? `0 0 24px -4px ${neon.hex}`
                  : neon.glowShadow,
              }}
              className={`group relative overflow-hidden rounded-2xl p-2 pl-3 sm:p-2.5 sm:pl-3 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] flex flex-col justify-between min-w-0 ${neon.surfaceTint} border ${
                isHorizontal
                  ? 'w-[146px] sm:w-[164px] md:w-[176px] lg:w-[186px] shrink-0 snap-start'
                  : 'w-full'
              } ${
                isCurrent
                  ? 'border-white/75 ring-1 ring-white/40'
                  : neon.borderClass
              }`}
            >
              {/* Neon Glowing Left Side Accent Bar */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2.5 left-0 w-[3.5px] rounded-r-full z-20"
                style={{
                  background: neon.sideBarGradient,
                  boxShadow: `0 0 12px 1px ${neon.hex}`,
                }}
              />
              {/* Neon Glowing Right Edge Accent */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-4 right-0 w-[2px] rounded-l-full z-20 opacity-75"
                style={{
                  background: neon.sideBarGradient,
                  boxShadow: `0 0 8px 1px ${neon.hex}`,
                }}
              />

              {/* Artist Poster Artwork */}
              <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#1D0F32] ring-1 ring-white/15 mb-2">
                {artist.posterUrl && !hasImgError ? (
                  <img
                    src={artist.posterUrl}
                    alt={artist.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [artist.name]: true }))
                    }
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-106"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white font-festival font-extrabold text-2xl">
                    {getInitials(artist.name)}
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <span
                  className="absolute top-1.5 right-1.5 font-retro-neon text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-black/65 border border-white/20"
                  style={{ color: neon.hexSecondary, textShadow: `0 0 8px ${neon.hex}` }}
                >
                  #{artist.rank}
                </span>
              </div>

              <div className="relative z-10 w-full min-w-0 overflow-hidden space-y-0.5 px-0.5">
                <h3
                  className={`font-display text-[13px] sm:text-sm font-extrabold text-white transition-colors line-clamp-1 ${neon.titleHoverClass}`}
                >
                  {artist.name}
                </h3>
                <p className="text-[10.5px] sm:text-[11px] text-slate-200/90 line-clamp-1">
                  {artist.tagline}
                </p>
                <p className="text-[10px] text-slate-300 pt-0.5 flex items-center gap-1 min-w-0">
                  <Music2 className="w-2.5 h-2.5 shrink-0" style={{ color: neon.hexSecondary }} />
                  <span className="truncate min-w-0">{artist.signatureSongs.slice(0, 2).join(' · ')}</span>
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Expand/Collapse Footer Button for Grid Mode */}
      {!isHorizontal && groupFilter === 'all' && !searchText.trim() && !showAll && (
        <div className="pt-1 flex justify-center">
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="h-10 max-w-full px-5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs font-semibold text-white inline-flex items-center gap-2 whitespace-nowrap transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#7A90FF] shrink-0" />
            <span className="truncate">Show All {FEATURED_ARTISTS.length} Popular Singers</span>
          </button>
        </div>
      )}
    </section>
  );
}
