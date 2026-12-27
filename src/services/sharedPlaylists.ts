import type { User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { resolvePlaylistCover, sanitizePlaylistCoverUrl } from '../constants/playlistCovers';
import type { Playlist, Track } from '../types/music';
import { sanitizeTrackForCloud } from './cloudLibrary';

export interface SharedPlaylistData {
  shareId?: string;
  ownerName?: string;
  name: string;
  description: string;
  coverUrl?: string;
  tracks: Track[];
  source: 'cloud' | 'link';
  updatedAt?: number;
}

export interface GeneratedShareLink {
  url: string;
  mode: 'cloud' | 'link';
  shareId?: string;
  includedCount: number;
  totalCount: number;
  truncated: boolean;
}

const SHARE_HASH_PREFIX = '#sp=';
const SHARE_QUERY_PARAM = 'share';
const MAX_CLOUD_TRACKS = 200;
const MAX_HASH_LENGTH = 7600;

/** Simple deterministic 64-bit-ish hash returning a URL-safe alphanumeric ID */
function buildDeterministicShareId(ownerUid: string, playlistId: string): string {
  const input = `${ownerUid}::${playlistId}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const p1 = (h1 >>> 0).toString(36).padStart(7, '0');
  const p2 = (h2 >>> 0).toString(36).padStart(7, '0');
  const rawSuffix = playlistId.replace(/[^a-zA-Z0-9]/g, '').slice(-6);
  return `vp_${p1}${p2}${rawSuffix}`.slice(0, 32);
}

function getBaseShareOrigin(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${window.location.pathname}`;
}

export function buildCloudShareUrl(shareId: string): string {
  const base = getBaseShareOrigin();
  return `${base}?${SHARE_QUERY_PARAM}=${encodeURIComponent(shareId)}`;
}

/**
 * Publishes or updates a public, PII-free snapshot of the playlist in Firestore
 * at /sharedPlaylists/{shareId} so anyone with the link can play, save, or download it.
 */
export async function publishSharedPlaylist(
  user: User,
  playlist: Playlist
): Promise<GeneratedShareLink> {
  const shareableTracks = (playlist.tracks || [])
    .filter((t) => Boolean(t && t.id && t.title && !t.isOffline))
    .slice(0, MAX_CLOUD_TRACKS)
    .map(sanitizeTrackForCloud);

  const shareId = buildDeterministicShareId(user.uid, playlist.id);
  const ref = doc(db, 'sharedPlaylists', shareId);

  const safeName = (playlist.name || 'Shared Playlist').trim().slice(0, 120) || 'Shared Playlist';
  const safeDesc = (playlist.description || '').trim().slice(0, 500);
  const safeCover = sanitizePlaylistCoverUrl(playlist.coverUrl);
  const safeOwnerName = (user.displayName || '').trim().slice(0, 80);

  const snap = await getDoc(ref);
  const exists = snap.exists();

  const updateFields: Record<string, unknown> = {
    name: safeName,
    description: safeDesc,
    tracks: shareableTracks,
    trackCount: shareableTracks.length,
    updatedAt: serverTimestamp(),
  };
  if (safeOwnerName) {
    updateFields.ownerName = safeOwnerName;
  }
  if (safeCover) {
    updateFields.coverUrl = safeCover;
  }

  if (!exists) {
    await setDoc(ref, {
      shareId,
      ownerUid: user.uid,
      ...updateFields,
      createdAt: serverTimestamp(),
    });
  } else {
    const existingData = snap.data();
    if (existingData?.ownerUid !== user.uid) {
      throw new Error('Could not update existing share link.');
    }
    await setDoc(ref, updateFields, { merge: true });
  }

  const totalOnline = (playlist.tracks || []).filter((t) => Boolean(t && t.id && !t.isOffline)).length;
  return {
    url: buildCloudShareUrl(shareId),
    mode: 'cloud',
    shareId,
    includedCount: shareableTracks.length,
    totalCount: totalOnline,
    truncated: totalOnline > shareableTracks.length,
  };
}

/**
 * Fetches a publicly shared playlist snapshot by exact shareId (works logged out).
 */
export async function fetchSharedPlaylist(shareId: string): Promise<SharedPlaylistData | null> {
  const cleanId = shareId.trim();
  if (!cleanId || !/^[a-zA-Z0-9_-]{1,128}$/.test(cleanId)) return null;

  const snap = await getDoc(doc(db, 'sharedPlaylists', cleanId));
  if (!snap.exists()) return null;

  const data = snap.data();
  const coverUrl = sanitizePlaylistCoverUrl(data.coverUrl);
  const rawTracks = Array.isArray(data.tracks) ? (data.tracks as Track[]) : [];
  const tracks = rawTracks.filter((t) => Boolean(t && t.id && t.title)).slice(0, MAX_CLOUD_TRACKS);

  const updatedAtMs =
    data.updatedAt && typeof data.updatedAt.toMillis === 'function'
      ? data.updatedAt.toMillis()
      : undefined;

  return {
    shareId: String(data.shareId || cleanId),
    ownerName: typeof data.ownerName === 'string' && data.ownerName.trim() ? data.ownerName.trim() : undefined,
    name: String(data.name || 'Shared Playlist'),
    description: String(data.description || ''),
    ...(coverUrl ? { coverUrl } : {}),
    tracks,
    source: 'cloud',
    updatedAt: updatedAtMs,
  };
}

interface CompactTrackTuple {
  i: string; // id
  t: string; // title
  a: string; // artist
  d: string; // duration
  s: number; // durationSeconds
  h?: string; // thumbnail URL (only non-default ytimg or custom https)
}

interface CompactPlaylistPayload {
  v: 1;
  n: string;
  d?: string;
  c?: string;
  o?: string;
  t: CompactTrackTuple[];
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function compactTrack(track: Track): CompactTrackTuple {
  const ytThumb = track.id && /^[a-zA-Z0-9_-]{11}$/.test(track.id)
    ? `https://i.ytimg.com/vi/${track.id}/mqdefault.jpg`
    : '';
  const thumb = track.thumbnail || track.thumbnailHigh || '';
  const needsCustomThumb = Boolean(thumb && thumb.startsWith('https://') && !thumb.includes(`/vi/${track.id}/`));
  return {
    i: track.id,
    t: String(track.title || '').slice(0, 100),
    a: String(track.artist || '').slice(0, 60),
    d: String(track.duration || '0:00').slice(0, 12),
    s: Number.isFinite(track.durationSeconds) ? Math.round(track.durationSeconds) : 0,
    ...(needsCustomThumb && thumb.length <= 260 ? { h: thumb } : ytThumb ? {} : {}),
  };
}

function expandTrack(tuple: CompactTrackTuple): Track {
  const isYtId = /^[a-zA-Z0-9_-]{11}$/.test(tuple.i);
  const thumb =
    tuple.h && tuple.h.startsWith('https://')
      ? tuple.h
      : isYtId
        ? `https://i.ytimg.com/vi/${tuple.i}/mqdefault.jpg`
        : '';
  const thumbHigh =
    tuple.h && tuple.h.startsWith('https://')
      ? tuple.h
      : isYtId
        ? `https://i.ytimg.com/vi/${tuple.i}/hqdefault.jpg`
        : '';
  return {
    id: String(tuple.i),
    title: String(tuple.t || 'Untitled Song'),
    artist: String(tuple.a || 'Unknown Artist'),
    channelTitle: String(tuple.a || 'Unknown Artist'),
    thumbnail: thumb,
    thumbnailHigh: thumbHigh,
    duration: String(tuple.d || '0:00'),
    durationSeconds: Number.isFinite(tuple.s) ? tuple.s : 0,
  };
}

/**
 * Encodes a playlist directly into a URL hash (#sp=...) as a self-contained fallback
 * when the sender is signed out or offline cloud publish isn't available.
 */
export function encodePlaylistToShareLink(
  playlist: Playlist,
  ownerName?: string
): GeneratedShareLink {
  const onlineTracks = (playlist.tracks || []).filter((t) => Boolean(t && t.id && t.title && !t.isOffline));
  const rawCover = (playlist.coverUrl || '').trim();
  const safeCover =
    rawCover.startsWith('preset:') || (rawCover.startsWith('https://') && rawCover.length <= 260)
      ? rawCover
      : '';

  const encoder = new TextEncoder();
  const included: CompactTrackTuple[] = [];
  let encoded = '';

  for (const track of onlineTracks.slice(0, 60)) {
    const candidate = compactTrack(track);
    const nextPayload: CompactPlaylistPayload = {
      v: 1,
      n: (playlist.name || 'Shared Playlist').trim().slice(0, 80),
      ...(playlist.description?.trim() ? { d: playlist.description.trim().slice(0, 160) } : {}),
      ...(safeCover ? { c: safeCover } : {}),
      ...(ownerName?.trim() ? { o: ownerName.trim().slice(0, 40) } : {}),
      t: [...included, candidate],
    };
    const nextEncoded = bytesToBase64Url(encoder.encode(JSON.stringify(nextPayload)));
    if (nextEncoded.length > MAX_HASH_LENGTH && included.length > 0) {
      break;
    }
    included.push(candidate);
    encoded = nextEncoded;
  }

  if (!encoded) {
    const emptyPayload: CompactPlaylistPayload = {
      v: 1,
      n: (playlist.name || 'Shared Playlist').trim().slice(0, 80),
      ...(playlist.description?.trim() ? { d: playlist.description.trim().slice(0, 160) } : {}),
      ...(safeCover ? { c: safeCover } : {}),
      ...(ownerName?.trim() ? { o: ownerName.trim().slice(0, 40) } : {}),
      t: [],
    };
    encoded = bytesToBase64Url(encoder.encode(JSON.stringify(emptyPayload)));
  }

  return {
    url: `${getBaseShareOrigin()}${SHARE_HASH_PREFIX}${encoded}`,
    mode: 'link',
    includedCount: included.length,
    totalCount: onlineTracks.length,
    truncated: onlineTracks.length > included.length,
  };
}

/**
 * Decodes a self-contained #sp= playlist URL hash.
 */
export function decodePlaylistFromShareHash(hash: string): SharedPlaylistData | null {
  if (!hash || !hash.startsWith(SHARE_HASH_PREFIX)) return null;
  const raw = hash.slice(SHARE_HASH_PREFIX.length).trim();
  if (!raw || raw.length > 20000) return null;

  try {
    const decoder = new TextDecoder();
    const jsonText = decoder.decode(base64UrlToBytes(raw));
    const parsed = JSON.parse(jsonText) as Partial<CompactPlaylistPayload>;
    if (!parsed || parsed.v !== 1 || typeof parsed.n !== 'string' || !Array.isArray(parsed.t)) {
      return null;
    }
    const tracks = parsed.t
      .filter((item): item is CompactTrackTuple => Boolean(item && typeof item.i === 'string' && typeof item.t === 'string'))
      .map(expandTrack);

    const safeCover =
      typeof parsed.c === 'string' && (parsed.c.startsWith('preset:') || parsed.c.startsWith('https://'))
        ? parsed.c
        : undefined;

    return {
      name: parsed.n.trim() || 'Shared Playlist',
      description: typeof parsed.d === 'string' ? parsed.d.trim() : '',
      ownerName: typeof parsed.o === 'string' && parsed.o.trim() ? parsed.o.trim() : undefined,
      ...(safeCover ? { coverUrl: safeCover } : {}),
      tracks,
      source: 'link',
    };
  } catch {
    return null;
  }
}

/**
 * Checks window.location for either ?share=<id> or #sp=<encoded>.
 */
export function detectIncomingSharedPlaylist():
  | { kind: 'cloud'; shareId: string }
  | { kind: 'link'; data: SharedPlaylistData }
  | null {
  if (typeof window === 'undefined') return null;

  const params = new URLSearchParams(window.location.search);
  const shareId = params.get(SHARE_QUERY_PARAM);
  if (shareId && /^[a-zA-Z0-9_-]{1,128}$/.test(shareId.trim())) {
    return { kind: 'cloud', shareId: shareId.trim() };
  }

  if (window.location.hash.startsWith(SHARE_HASH_PREFIX)) {
    const decoded = decodePlaylistFromShareHash(window.location.hash);
    if (decoded) {
      return { kind: 'link', data: decoded };
    }
  }

  return null;
}

export function clearIncomingShareFromUrl(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.delete(SHARE_QUERY_PARAM);
  if (url.hash.startsWith(SHARE_HASH_PREFIX)) {
    url.hash = '';
  }
  window.history.replaceState(window.history.state, '', url.toString());
}

/**
 * Generates neat WhatsApp / Instagram-ready text summarizing the playlist + link.
 */
export function formatPlaylistShareText(
  playlist: Pick<Playlist, 'name' | 'tracks'>,
  url: string
): string {
  const tracks = playlist.tracks || [];
  const header = `🎵 ${playlist.name} (${tracks.length} ${tracks.length === 1 ? 'song' : 'songs'}) on VIBRA`;
  const preview = tracks
    .slice(0, 6)
    .map((t, idx) => `${idx + 1}. ${t.title} — ${t.artist}`)
    .join('\n');
  const moreLine = tracks.length > 6 ? `\n+ ${tracks.length - 6} more songs` : '';
  const body = preview ? `\n\n${preview}${moreLine}` : '';
  return `${header}${body}\n\nListen, save & download:\n${url}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed.trimEnd()}…`;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['Untitled Playlist'];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(' ');
        lines.push(truncateText(ctx, rest, maxWidth));
        return lines;
      }
    }
  }
  lines.push(truncateText(ctx, current, maxWidth));
  return lines;
}

async function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    const timer = window.setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

/**
 * Generates a neat, share-ready 900x1200 Midnight Velvet song list PNG card
 * suitable for Instagram Stories, WhatsApp Status, or group chats.
 */
export async function generatePlaylistCardBlob(
  playlist: Playlist,
  ownerName?: string
): Promise<Blob> {
  const W = 900;
  const maxVisibleTracks = 10;
  const tracks = playlist.tracks || [];
  const visibleTracks = tracks.slice(0, maxVisibleTracks);
  const extraCount = Math.max(0, tracks.length - visibleTracks.length);
  const H = 430 + Math.max(1, visibleTracks.length) * 64 + (extraCount > 0 ? 48 : 0) + 110;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create card image on this device.');
  }

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0D0819');
  bg.addColorStop(0.45, '#130B26');
  bg.addColorStop(1, '#080510');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Ambient violet + warm peach glow orbs
  const glow1 = ctx.createRadialGradient(140, 120, 20, 140, 120, 420);
  glow1.addColorStop(0, 'rgba(157, 122, 255, 0.28)');
  glow1.addColorStop(1, 'rgba(157, 122, 255, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, W, H);

  const glow2 = ctx.createRadialGradient(W - 80, H - 100, 10, W - 80, H - 100, 380);
  glow2.addColorStop(0, 'rgba(242, 184, 162, 0.16)');
  glow2.addColorStop(1, 'rgba(242, 184, 162, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  // Outer card frame
  drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 32);
  ctx.fillStyle = 'rgba(18, 12, 34, 0.68)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(196, 181, 253, 0.22)';
  ctx.stroke();

  // Header brand
  ctx.fillStyle = '#C4B5FD';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('VIBRA  ·  PLAYLIST', 84, 78);

  // Cover artwork
  const coverX = 84;
  const coverY = 128;
  const coverSize = 188;
  const coverSrc = resolvePlaylistCover(playlist);
  const coverImg = coverSrc ? await loadImageSafe(coverSrc) : null;

  ctx.save();
  drawRoundedRect(ctx, coverX, coverY, coverSize, coverSize, 26);
  ctx.clip();
  if (coverImg) {
    const sw = coverImg.naturalWidth || coverImg.width;
    const sh = coverImg.naturalHeight || coverImg.height;
    const side = Math.min(sw, sh);
    ctx.drawImage(coverImg, (sw - side) / 2, (sh - side) / 2, side, side, coverX, coverY, coverSize, coverSize);
  } else {
    const artGrad = ctx.createLinearGradient(coverX, coverY, coverX + coverSize, coverY + coverSize);
    artGrad.addColorStop(0, '#6D28D9');
    artGrad.addColorStop(1, '#1E1235');
    ctx.fillStyle = artGrad;
    ctx.fillRect(coverX, coverY, coverSize, coverSize);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 68px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('♪', coverX + coverSize / 2, coverY + coverSize / 2 + 4);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
  }
  ctx.restore();

  drawRoundedRect(ctx, coverX, coverY, coverSize, coverSize, 26);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Title & meta next to cover
  const textX = coverX + coverSize + 36;
  const textMaxW = W - 84 - textX;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 44px Georgia, serif';
  const titleLines = wrapTextLines(ctx, playlist.name || 'Untitled Playlist', textMaxW, 2);
  titleLines.forEach((line, i) => {
    ctx.fillText(line, textX, coverY + 12 + i * 52);
  });

  const metaY = coverY + 12 + titleLines.length * 52 + 16;
  const countLabel = `${tracks.length} ${tracks.length === 1 ? 'song' : 'songs'}`;
  ctx.fillStyle = '#C4B5FD';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    ownerName?.trim() ? `${countLabel}  ·  by ${truncateText(ctx, ownerName.trim(), 260)}` : countLabel,
    textX,
    metaY
  );

  if (playlist.description?.trim()) {
    ctx.fillStyle = 'rgba(216, 208, 235, 0.72)';
    ctx.font = '400 20px system-ui, -apple-system, sans-serif';
    const descLines = wrapTextLines(ctx, playlist.description.trim(), textMaxW, 2);
    descLines.forEach((line, i) => {
      ctx.fillText(line, textX, metaY + 38 + i * 26);
    });
  }

  // Divider line
  const listTop = 358;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.fillRect(84, listTop, W - 168, 1.5);

  // Track list
  if (visibleTracks.length === 0) {
    ctx.fillStyle = 'rgba(200, 190, 224, 0.7)';
    ctx.font = '500 24px system-ui, -apple-system, sans-serif';
    ctx.fillText('Add songs to fill this playlist card.', 84, listTop + 42);
  } else {
    visibleTracks.forEach((track, idx) => {
      const rowY = listTop + 26 + idx * 64;
      // Number
      ctx.fillStyle = '#9D7AFF';
      ctx.font = '700 20px ui-monospace, SFMono-Regular, monospace';
      ctx.textBaseline = 'top';
      ctx.fillText(String(idx + 1).padStart(2, '0'), 84, rowY + 12);

      // Title
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
      const titleText = truncateText(ctx, track.title || 'Untitled', W - 285);
      ctx.fillText(titleText, 132, rowY + 4);

      // Artist
      ctx.fillStyle = 'rgba(181, 170, 205, 0.85)';
      ctx.font = '400 17px system-ui, -apple-system, sans-serif';
      const artistText = truncateText(ctx, track.artist || 'Unknown Artist', W - 285);
      ctx.fillText(artistText, 132, rowY + 32);

      // Duration
      if (track.duration && track.duration !== '--:--') {
        ctx.fillStyle = 'rgba(181, 170, 205, 0.75)';
        ctx.font = '500 18px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(track.duration, W - 84, rowY + 16);
        ctx.textAlign = 'left';
      }

      if (idx < visibleTracks.length - 1) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
        ctx.fillRect(132, rowY + 58, W - 216, 1);
      }
    });
  }

  if (extraCount > 0) {
    const moreY = listTop + 26 + visibleTracks.length * 64 + 8;
    ctx.fillStyle = '#F2B8A2';
    ctx.font = '600 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(`+ ${extraCount} more ${extraCount === 1 ? 'song' : 'songs'} in this playlist`, 132, moreY);
  }

  // Footer
  const footerY = H - 92;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(84, footerY - 22, W - 168, 1);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('VIBRA', 84, footerY);

  ctx.fillStyle = 'rgba(196, 181, 253, 0.75)';
  ctx.font = '500 18px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Open link to listen, save & download', W - 84, footerY + 2);
  ctx.textAlign = 'left';

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not export playlist card image.'));
      },
      'image/png',
      0.95
    );
  });
}

export async function exportPlaylistCardPng(
  playlist: Playlist,
  ownerName?: string,
  preferNativeShare = false
): Promise<'shared' | 'downloaded'> {
  const blob = await generatePlaylistCardBlob(playlist, ownerName);
  const safeFileName = `${(playlist.name || 'vibra-playlist')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'vibra-playlist'}-card.png`;

  if (preferNativeShare && typeof navigator !== 'undefined' && typeof navigator.canShare === 'function') {
    const file = new File([blob], safeFileName, { type: 'image/png' });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: playlist.name,
          text: `Check out my playlist "${playlist.name}" on VIBRA`,
        });
        return 'shared';
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return 'shared';
        }
        // fall through to direct PNG download
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeFileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
