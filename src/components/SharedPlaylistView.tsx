import React, { useState } from 'react';
import {
  ArrowLeft,
  BookmarkPlus,
  Check,
  Download,
  ListMusic,
  Loader2,
  Play,
  Share2,
  Shuffle,
} from 'lucide-react';
import { TrackRow } from './TrackCard';
import { resolvePlaylistCover } from '../constants/playlistCovers';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { useOfflineMusic } from '../context/OfflineMusicContext';
import { usePlayer } from '../context/PlayerContext';
import type { SharedPlaylistData } from '../services/sharedPlaylists';
import type { Playlist, Track } from '../types/music';
import { requestOneTimeSignInPrompt } from '../utils/signInPrompt';

interface SharedPlaylistViewProps {
  data: SharedPlaylistData | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onAddToPlaylist: (track: Track) => void;
  onShare: (playlist: Playlist) => void;
}

export function SharedPlaylistView({
  data,
  loading,
  error,
  onClose,
  onAddToPlaylist,
  onShare,
}: SharedPlaylistViewProps) {
  const { user } = useAuth();
  const { createPlaylistWithTracks } = useLibrary();
  const { playTrack } = usePlayer();
  const { batchDownloadTracks, isBatchDownloading, batchDownloadState } = useOfflineMusic();
  const [savedPlaylistId, setSavedPlaylistId] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="space-y-5 py-6">
        <button
          type="button"
          onClick={onClose}
          className="h-9 px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-medium text-[#D8D0EB] hover:text-white inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to VIBRA</span>
        </button>
        <div className="rounded-2xl bg-[#0F0B19] border border-white/[0.08] p-10 text-center space-y-3">
          <Loader2 className="w-7 h-7 text-[#C4B5FD] animate-spin mx-auto" />
          <p className="text-sm font-medium text-white">Opening shared playlist...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-5 py-6">
        <button
          type="button"
          onClick={onClose}
          className="h-9 px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-medium text-[#D8D0EB] hover:text-white inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to VIBRA</span>
        </button>
        <div className="rounded-2xl bg-[#0F0B19] border border-white/[0.08] p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-300 flex items-center justify-center mx-auto">
            <ListMusic className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-white">Playlist link not available</h2>
          <p className="text-xs text-[#9E93BA] max-w-sm mx-auto">
            {error || 'This shared playlist link may be invalid or removed.'}
          </p>
        </div>
      </div>
    );
  }

  const coverSrc = resolvePlaylistCover({ coverUrl: data.coverUrl, tracks: data.tracks });
  const downloadableTracks = data.tracks.filter((t) => !t.isOffline);
  const isDownloadingThis =
    isBatchDownloading && batchDownloadState?.label === data.name;

  const asPlaylistObject: Playlist = {
    id: data.shareId || `shared_${Date.now()}`,
    name: data.name,
    description: data.description,
    ...(data.coverUrl ? { coverUrl: data.coverUrl } : {}),
    tracks: data.tracks,
    createdAt: data.updatedAt || Date.now(),
    updatedAt: data.updatedAt || Date.now(),
  };

  const handleShuffle = () => {
    if (data.tracks.length === 0) return;
    const shuffled = [...data.tracks].sort(() => Math.random() - 0.5);
    playTrack(shuffled[0], shuffled);
  };

  const handleSaveToDevice = () => {
    const saved = createPlaylistWithTracks(
      data.name,
      data.tracks,
      data.description,
      data.coverUrl
    );
    setSavedPlaylistId(saved.id);
    if (!user) {
      requestOneTimeSignInPrompt('your saved playlist');
    }
  };

  const handleDownloadWholePlaylist = () => {
    if (downloadableTracks.length === 0) return;
    void batchDownloadTracks(downloadableTracks, data.name, true);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onClose}
          className="h-9 px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-medium text-[#D8D0EB] hover:text-white inline-flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </button>

        <button
          type="button"
          onClick={() => onShare(asPlaylistObject)}
          className="h-9 px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-medium text-[#D8D0EB] hover:text-white inline-flex items-center gap-1.5 transition-colors"
        >
          <Share2 className="w-3.5 h-3.5 text-[#C4B5FD]" />
          <span>Share</span>
        </button>
      </div>

      <div className="rounded-2xl bg-[#0F0B19] border border-white/[0.08] overflow-hidden shadow-[0_20px_50px_-30px_rgba(0,0,0,0.9)]">
        {/* Banner */}
        <div className="p-5 sm:p-6 border-b border-white/[0.06] bg-gradient-to-br from-[#23143F] via-[#130C24] to-[#0D0916]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5">
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl overflow-hidden shrink-0 bg-[#1B132E] border border-[#A78BFA]/30 shadow-[0_14px_34px_-12px_rgba(157,122,255,0.65)] flex items-center justify-center text-[#C4B5FD]">
              {coverSrc ? (
                <img
                  src={coverSrc}
                  alt={data.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ListMusic className="w-10 h-10" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="space-y-1">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#C4B5FD]">
                  Shared Playlist · {data.tracks.length}{' '}
                  {data.tracks.length === 1 ? 'song' : 'songs'}
                  {data.ownerName ? ` · by ${data.ownerName}` : ''}
                </p>
                <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-white tracking-tight break-words">
                  {data.name}
                </h1>
                {data.description && (
                  <p className="text-xs sm:text-sm text-[#B5AACD] line-clamp-2">
                    {data.description}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {data.tracks.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => playTrack(data.tracks[0], data.tracks)}
                      className="h-9 px-4 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#B794F4] hover:brightness-110 shadow-[0_0_20px_-6px_rgba(157,122,255,0.85)] text-xs font-semibold text-white inline-flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Play All</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleShuffle}
                      className="h-9 px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-xs font-medium text-white inline-flex items-center gap-1.5"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>Shuffle</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={handleSaveToDevice}
                  disabled={Boolean(savedPlaylistId)}
                  className={`h-9 px-3.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    savedPlaylistId
                      ? 'bg-[#9D7AFF]/20 border-[#C4B5FD]/40 text-[#E6DCFF]'
                      : 'bg-white/[0.07] hover:bg-white/[0.14] border-white/[0.12] text-white'
                  }`}
                >
                  {savedPlaylistId ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Saved to Device</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-3.5 h-3.5 text-[#C4B5FD]" />
                      <span>Save to Device</span>
                    </>
                  )}
                </button>

                {downloadableTracks.length > 0 && (
                  <button
                    type="button"
                    disabled={isBatchDownloading}
                    onClick={handleDownloadWholePlaylist}
                    className="h-9 px-3.5 rounded-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    {isDownloadingThis && batchDownloadState ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span className="font-mono-tabular">
                          {batchDownloadState.completed}/{batchDownloadState.total}
                        </span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        <span>Download All ({downloadableTracks.length})</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Song List */}
        <div className="p-3.5 sm:p-5">
          {data.tracks.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#9E93BA]">
              This shared playlist has no songs yet.
            </p>
          ) : (
            <div className="space-y-2">
              {data.tracks.map((track, idx) => (
                <TrackRow
                  key={`${track.id}_${idx}`}
                  track={track}
                  index={idx}
                  queueContext={data.tracks}
                  onAddToPlaylist={onAddToPlaylist}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
