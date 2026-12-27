import React, { useState } from 'react';
import { Check, ListMusic, Plus, X } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { resolvePlaylistCover } from '../constants/playlistCovers';
import { PlaylistCoverPicker } from './PlaylistCoverPicker';
import type { Track } from '../types/music';

interface PlaylistModalProps {
  track: Track | null;
  onClose: () => void;
}

export function PlaylistModal({ track, onClose }: PlaylistModalProps) {
  const { playlists, createPlaylist, addTrackToPlaylist, removeTrackFromPlaylist } = useLibrary();
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCover, setNewCover] = useState('preset:velvet');

  if (!track) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    createPlaylist(newName, newDesc, track, newCover);
    setNewName('');
    setNewDesc('');
    setNewCover('preset:velvet');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#040208]/80 md:backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Add to playlist"
    >
      <div
        className="w-full sm:max-w-md bg-[#0F0B19] border border-white/[0.09] rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.75)] pb-safe sm:pb-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
          <div className="min-w-0 pr-3">
            <h3 className="text-base font-semibold text-white truncate">Save to Playlist</h3>
            <p className="text-xs text-[#9E93BA] truncate mt-0.5">{track.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] min-w-[42px] -mr-2 flex items-center justify-center rounded-xl text-[#9E93BA] hover:text-white hover:bg-white/[0.06] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {playlists.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9E93BA]">
                Your playlists
              </p>
              <div className="space-y-1.5">
                {playlists.map((pl) => {
                  const hasTrack = pl.tracks.some((t) => t.id === track.id);
                  const coverSrc = resolvePlaylistCover(pl);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() =>
                        hasTrack ? removeTrackFromPlaylist(pl.id, track.id) : addTrackToPlaylist(pl.id, track)
                      }
                      className="w-full min-h-[52px] px-3 py-2 flex items-center justify-between rounded-xl bg-[#161026] hover:bg-[#1E1633] border border-white/[0.06] hover:border-[#A78BFA]/30 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-[#9D7AFF]/14 text-[#C4B5FD] overflow-hidden flex items-center justify-center shrink-0">
                          {coverSrc ? (
                            <img
                              src={coverSrc}
                              alt={pl.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ListMusic className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{pl.name}</p>
                          <p className="text-xs text-[#9E93BA] font-mono-tabular">
                            {pl.tracks.length} {pl.tracks.length === 1 ? 'track' : 'tracks'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                          hasTrack
                            ? 'bg-gradient-to-br from-[#8B5CF6] to-[#C084FC] text-white shadow-[0_0_12px_-3px_rgba(157,122,255,0.8)]'
                            : 'border border-white/15 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <form onSubmit={handleCreate} className="space-y-3 pt-3 border-t border-white/[0.06]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9E93BA]">
              Create new playlist
            </p>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Playlist name (e.g. Late Night Focus)"
              className="w-full h-11 px-3.5 rounded-xl bg-[#090612] border border-white/[0.09] text-sm text-white placeholder:text-[#6E6488] focus:outline-none focus:border-[#A78BFA]/60"
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Optional description"
              className="w-full h-11 px-3.5 rounded-xl bg-[#090612] border border-white/[0.09] text-sm text-white placeholder:text-[#6E6488] focus:outline-none focus:border-[#A78BFA]/60"
            />
            <PlaylistCoverPicker value={newCover} onChange={setNewCover} compact />
            <button
              type="submit"
              disabled={!newName.trim()}
              className="w-full h-11 px-4 rounded-xl bg-gradient-to-r from-[#7C5CE0] to-[#A78BFA] hover:brightness-110 disabled:opacity-40 disabled:pointer-events-none text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-[0_0_24px_-8px_rgba(157,122,255,0.75)]"
            >
              <Plus className="w-4 h-4" />
              <span>Create &amp; Add Track</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
