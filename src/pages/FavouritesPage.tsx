import React, { useMemo, useState } from 'react';
import { Check, Download, Heart, Loader2, Play, Search, Shuffle } from 'lucide-react';
import { TrackRow } from '../components/TrackCard';
import { useLibrary } from '../context/LibraryContext';
import { useOfflineMusic } from '../context/OfflineMusicContext';
import { usePlayer } from '../context/PlayerContext';
import type { NavTab, Track } from '../types/music';

interface FavouritesPageProps {
  onAddToPlaylist: (track: Track) => void;
  onNavigate: (tab: NavTab) => void;
}

export function FavouritesPage({ onAddToPlaylist, onNavigate }: FavouritesPageProps) {
  const { favourites } = useLibrary();
  const { playTrack } = usePlayer();
  const {
    offlineTracks,
    batchDownloadTracks,
    isBatchDownloading,
    batchDownloadState,
  } = useOfflineMusic();
  const [filterText, setFilterText] = useState('');

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return favourites;
    return favourites.filter(
      (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
    );
  }, [favourites, filterText]);

  const downloadableTracks = useMemo(
    () => filtered.filter((t) => !t.isOffline),
    [filtered]
  );

  const allDownloaded =
    downloadableTracks.length > 0 &&
    downloadableTracks.every((t) =>
      offlineTracks.some((o) => o.id === t.id || o.sourceVideoId === t.id)
    );

  const handleShuffle = () => {
    if (filtered.length === 0) return;
    const shuffled = [...filtered].sort(() => Math.random() - 0.5);
    playTrack(shuffled[0], shuffled);
  };

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Favourites
          </h1>
          <p className="text-sm text-[#C4B5FD]/80 mt-1 font-mono-tabular">
            {favourites.length} saved {favourites.length === 1 ? 'track' : 'tracks'}
          </p>
        </div>

        {filtered.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => playTrack(filtered[0], filtered)}
              className="h-10 px-5 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#B084FC] hover:brightness-110 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shadow-[0_0_24px_-6px_rgba(157,122,255,0.65)] transition-all active:scale-95"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play All</span>
            </button>
            <button
              type="button"
              onClick={handleShuffle}
              className="h-10 px-4 rounded-full bg-[#120D1F] hover:bg-[#1A122E] border border-[#C4B5FD]/25 text-slate-100 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <Shuffle className="w-4 h-4 text-[#C4B5FD]" />
              <span>Shuffle</span>
            </button>
            {downloadableTracks.length > 0 && (
              <button
                type="button"
                disabled={isBatchDownloading || allDownloaded}
                onClick={() => void batchDownloadTracks(downloadableTracks, 'Favourites', false)}
                className={`h-10 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors ${
                  allDownloaded
                    ? 'bg-emerald-500/12 text-emerald-300 border border-emerald-500/25'
                    : 'bg-[#120D1F] hover:bg-[#1A122E] border border-emerald-500/30 disabled:opacity-60 text-emerald-200'
                }`}
              >
                {isBatchDownloading && batchDownloadState?.label === 'Favourites' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="font-mono-tabular">
                      Downloading {batchDownloadState.completed}/{batchDownloadState.total}
                    </span>
                  </>
                ) : allDownloaded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>All Saved</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Download All ({downloadableTracks.length})</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {favourites.length > 0 && (
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#C4B5FD]/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter your favourites..."
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#0F0B19] border border-white/[0.09] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9D7AFF]/60 focus:ring-2 focus:ring-[#9D7AFF]/20 transition-all"
          />
        </div>
      )}

      {favourites.length === 0 ? (
        <div className="rounded-2xl bg-[#0F0B19]/90 border border-white/[0.07] p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F2B8A2]/12 text-[#F2B8A2] border border-[#F2B8A2]/20 flex items-center justify-center mx-auto">
            <Heart className="w-6 h-6" />
          </div>
          <h3 className="font-editorial text-lg font-bold text-white">No favourite tracks yet</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Tap the heart icon on any song or music video to build your personal collection.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="mt-2 h-10 px-5 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#B084FC] hover:brightness-110 text-xs font-semibold text-white inline-flex items-center justify-center shadow-[0_0_22px_-6px_rgba(157,122,255,0.65)] transition-all"
          >
            Explore Music
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-slate-400 py-8 text-center">
          No favourites match &ldquo;{filterText}&rdquo;.
        </p>
      ) : (
        <div className="space-y-2">
          {filtered.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              queueContext={filtered}
              onAddToPlaylist={onAddToPlaylist}
            />
          ))}
        </div>
      )}
    </div>
  );
}
