import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Link2,
  ListMusic,
  Loader2,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import { resolvePlaylistCover } from '../constants/playlistCovers';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import {
  encodePlaylistToShareLink,
  exportPlaylistCardPng,
  formatPlaylistShareText,
  publishSharedPlaylist,
  type GeneratedShareLink,
} from '../services/sharedPlaylists';
import type { Playlist } from '../types/music';

interface SharePlaylistModalProps {
  playlist: Playlist;
  onClose: () => void;
}

export function SharePlaylistModal({ playlist, onClose }: SharePlaylistModalProps) {
  const { user } = useAuth();
  const { showToast } = useLibrary();

  const [shareInfo, setShareInfo] = useState<GeneratedShareLink | null>(null);
  const [loadingLink, setLoadingLink] = useState(true);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [exportingCard, setExportingCard] = useState(false);

  const coverSrc = resolvePlaylistCover(playlist);
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    let cancelled = false;
    setLoadingLink(true);
    setLinkError(null);

    (async () => {
      if (user && user.emailVerified) {
        try {
          const published = await publishSharedPlaylist(user, playlist);
          if (!cancelled) {
            setShareInfo(published);
            setLoadingLink(false);
          }
          return;
        } catch (err) {
          console.warn('Cloud share link failed, falling back to direct link:', err);
        }
      }

      try {
        const direct = encodePlaylistToShareLink(playlist, user?.displayName || undefined);
        if (!cancelled) {
          setShareInfo(direct);
          setLoadingLink(false);
        }
      } catch (err) {
        if (!cancelled) {
          setLinkError(err instanceof Error ? err.message : 'Could not build share link.');
          setLoadingLink(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [playlist, user]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const shareText = shareInfo ? formatPlaylistShareText(playlist, shareInfo.url) : '';
  const whatsappHref = shareText
    ? `https://wa.me/?text=${encodeURIComponent(shareText)}`
    : undefined;

  const copyToClipboard = async (text: string, kind: 'link' | 'text') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    if (kind === 'link') {
      setCopiedLink(true);
      showToast('Playlist link copied!');
      window.setTimeout(() => setCopiedLink(false), 2200);
    } else {
      setCopiedText(true);
      showToast('Song list & link copied!');
      window.setTimeout(() => setCopiedText(false), 2200);
    }
  };

  const handleNativeShare = async () => {
    if (!shareInfo || !canNativeShare) return;
    try {
      await navigator.share({
        title: `${playlist.name} · VIBRA Playlist`,
        text: formatPlaylistShareText(playlist, shareInfo.url),
        url: shareInfo.url,
      });
    } catch {
      // User cancelled share sheet
    }
  };

  const handleExportCard = async (preferNative: boolean) => {
    if (exportingCard) return;
    setExportingCard(true);
    try {
      const result = await exportPlaylistCardPng(
        playlist,
        user?.displayName || undefined,
        preferNative
      );
      showToast(
        result === 'shared'
          ? 'Playlist card ready to share!'
          : 'Downloaded playlist card PNG!'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not export playlist card.');
    } finally {
      setExportingCard(false);
    }
  };

  const offlineOnlyCount = (playlist.tracks || []).filter((t) => t.isOffline).length;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-3.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Share ${playlist.name}`}
    >
      <div
        className="absolute inset-0 bg-[#040208]/80 vibra-backdrop-in"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl bg-[#110C1E] border border-[#A78BFA]/28 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)] max-h-[90vh] overflow-y-auto vibra-backdrop-in">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#1B132E] border border-white/10 overflow-hidden shrink-0 flex items-center justify-center text-[#C4B5FD]">
              {coverSrc ? (
                <img
                  src={coverSrc}
                  alt={playlist.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ListMusic className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#C4B5FD]">
                Share Playlist
              </p>
              <h2 className="text-base font-bold text-white truncate">{playlist.name}</h2>
              <p className="text-xs text-[#9E93BA] font-mono-tabular">
                {playlist.tracks.length} {playlist.tracks.length === 1 ? 'song' : 'songs'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9E93BA] hover:text-white hover:bg-white/[0.08] shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Share Link Box */}
        <div className="rounded-xl bg-[#080510] border border-white/[0.09] p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1.5 text-[#C4B5FD]">
              <Link2 className="w-3.5 h-3.5" />
              <span>
                {loadingLink
                  ? 'Creating shareable link...'
                  : shareInfo?.mode === 'cloud'
                    ? 'Short cloud link ready'
                    : 'Instant share link ready'}
              </span>
            </span>
          </div>

          {loadingLink ? (
            <div className="h-10 rounded-lg bg-white/[0.04] flex items-center justify-center gap-2 text-xs text-[#A59BC0]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Preparing link...</span>
            </div>
          ) : linkError ? (
            <p className="text-xs text-rose-400">{linkError}</p>
          ) : shareInfo ? (
            <>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareInfo.url}
                  aria-label="Shareable playlist link"
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-[#120D1E] border border-white/[0.08] text-xs text-[#E4DDF5] font-mono focus:outline-none focus:border-[#A78BFA]/60"
                />
                <button
                  type="button"
                  onClick={() => void copyToClipboard(shareInfo.url, 'link')}
                  className={`h-10 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                    copiedLink
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gradient-to-r from-[#7C5CE0] to-[#A78BFA] hover:brightness-110 text-white'
                  }`}
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              {(shareInfo.truncated || offlineOnlyCount > 0) && (
                <p className="text-[11px] text-amber-200/90 leading-snug">
                  {shareInfo.truncated
                    ? `Included ${shareInfo.includedCount} of ${shareInfo.totalCount} songs in this link${!user ? ' — sign in with Google for short cloud links up to 200 songs.' : '.'}`
                    : `${offlineOnlyCount} local offline ${offlineOnlyCount === 1 ? 'file is' : 'files are'} excluded from online links.`}
                </p>
              )}
              {!user && !shareInfo.truncated && (
                <p className="text-[11px] text-[#8E84A8] leading-snug">
                  Sign in with Google to generate shorter permanent playlist links.
                </p>
              )}
            </>
          ) : null}
        </div>

        {/* Share Actions */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {whatsappHref && !loadingLink ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>WhatsApp</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="h-10 px-3 rounded-xl bg-emerald-600/40 text-white/60 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>WhatsApp</span>
            </button>
          )}

          {canNativeShare ? (
            <button
              type="button"
              disabled={loadingLink || !shareInfo}
              onClick={() => void handleNativeShare()}
              className="h-10 px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] disabled:opacity-50 border border-white/[0.1] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
              <span>Share App</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={loadingLink || !shareInfo}
              onClick={() => shareInfo && void copyToClipboard(shareText, 'text')}
              className="h-10 px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] disabled:opacity-50 border border-white/[0.1] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#C4B5FD]" />}
              <span>{copiedText ? 'Copied List' : 'Copy Song List'}</span>
            </button>
          )}
        </div>

        {/* Neat Song List Card Export (Instagram / WhatsApp Status) */}
        <div className="mt-4 pt-4 border-t border-white/[0.08] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#F2B8A2]" />
                <span>Export Song List Card (PNG)</span>
              </p>
              <p className="text-[11px] text-[#9E93BA]">
                Ready to post on Instagram Stories or WhatsApp Status.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={exportingCard}
              onClick={() => void handleExportCard(false)}
              className="flex-1 h-10 px-3 rounded-xl bg-[#1A132D] hover:bg-[#241A3D] disabled:opacity-60 border border-[#A78BFA]/30 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              {exportingCard ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5 text-[#C4B5FD]" />
              )}
              <span>Download Card PNG</span>
            </button>

            {canNativeShare && (
              <button
                type="button"
                disabled={exportingCard}
                onClick={() => void handleExportCard(true)}
                className="h-10 px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] disabled:opacity-60 border border-white/[0.1] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5 text-[#F2B8A2]" />
                <span>Send Card</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
