import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ListeningStats,
  Playlist,
  RecentlyPlayedItem,
  SearchHistoryItem,
  Track,
  TrackResumeInfo,
} from '../types/music';
import { sanitizePlaylistCoverUrl } from '../constants/playlistCovers';

export type CloudSliceId =
  | 'favourites'
  | 'recentlyPlayed'
  | 'searchHistory'
  | 'stats'
  | 'trackPositions';

/** Recursively removes undefined values and clamps overly long strings for Firestore safety. */
export function stripUndefinedDeep<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      out[k] = stripUndefinedDeep(v);
    }
    return out as T;
  }
  return value;
}

/** Strips large base64 data URLs from track thumbnails before saving to Firestore */
export function sanitizeTrackForCloud(track: Track): Track {
  const safeThumb =
    track.thumbnail && track.thumbnail.startsWith('data:') ? '' : track.thumbnail || '';
  const safeThumbHigh =
    track.thumbnailHigh && track.thumbnailHigh.startsWith('data:')
      ? ''
      : track.thumbnailHigh || '';
  return stripUndefinedDeep({
    id: track.id,
    title: String(track.title || '').slice(0, 240),
    artist: String(track.artist || '').slice(0, 160),
    channelTitle: String(track.channelTitle || '').slice(0, 160),
    thumbnail: safeThumb.slice(0, 1000),
    thumbnailHigh: safeThumbHigh.slice(0, 1000),
    duration: String(track.duration || '0:00').slice(0, 32),
    durationSeconds: Number.isFinite(track.durationSeconds) ? track.durationSeconds : 0,
    ...(track.viewCount ? { viewCount: String(track.viewCount).slice(0, 60) } : {}),
    ...(typeof track.viewCountRaw === 'number' && Number.isFinite(track.viewCountRaw)
      ? { viewCountRaw: track.viewCountRaw }
      : {}),
    ...(track.publishedAt ? { publishedAt: String(track.publishedAt).slice(0, 60) } : {}),
    ...(typeof track.isVideo === 'boolean' ? { isVideo: track.isVideo } : {}),
    ...(track.category ? { category: track.category } : {}),
    ...(track.isOffline ? { isOffline: true } : {}),
    ...(track.offlineTrackId ? { offlineTrackId: String(track.offlineTrackId).slice(0, 128) } : {}),
  });
}

function toSafePlaylistId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `pl_${Date.now()}`;
}

export async function saveLibrarySliceToCloud(
  uid: string,
  sliceId: CloudSliceId,
  payload: Record<string, unknown>,
  itemCount: number
): Promise<void> {
  const path = `users/${uid}/library/${sliceId}`;
  const ref = doc(db, 'users', uid, 'library', sliceId);
  const cleanPayload = stripUndefinedDeep(payload);
  const safeCount = Math.max(0, Math.min(100000, Math.floor(itemCount)));

  let exists = false;
  try {
    const snap = await getDoc(ref);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (!exists) {
      await setDoc(ref, {
        uid,
        sliceId,
        payload: cleanPayload,
        itemCount: safeCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          payload: cleanPayload,
          itemCount: safeCount,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function savePlaylistToCloud(uid: string, playlist: Playlist): Promise<void> {
  const safeId = toSafePlaylistId(playlist.id);
  const path = `users/${uid}/playlists/${safeId}`;
  const ref = doc(db, 'users', uid, 'playlists', safeId);

  const safeTracks = (playlist.tracks || [])
    .filter((t) => Boolean(t && t.id && t.title))
    .slice(0, 500)
    .map(sanitizeTrackForCloud);

  const safeName = (playlist.name || 'Untitled Playlist').trim().slice(0, 120) || 'Untitled Playlist';
  const safeDesc = (playlist.description || '').trim().slice(0, 500);
  const safeCover = sanitizePlaylistCoverUrl(playlist.coverUrl);

  let exists = false;
  try {
    const snap = await getDoc(ref);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (!exists) {
      await setDoc(ref, {
        uid,
        id: safeId,
        name: safeName,
        description: safeDesc,
        coverUrl: safeCover,
        tracks: safeTracks,
        createdAtClient: Number.isFinite(playlist.createdAt) ? playlist.createdAt : Date.now(),
        updatedAtClient: Number.isFinite(playlist.updatedAt) ? playlist.updatedAt : Date.now(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          name: safeName,
          description: safeDesc,
          coverUrl: safeCover,
          tracks: safeTracks,
          updatedAtClient: Number.isFinite(playlist.updatedAt) ? playlist.updatedAt : Date.now(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePlaylistFromCloud(uid: string, playlistId: string): Promise<void> {
  const safeId = toSafePlaylistId(playlistId);
  const path = `users/${uid}/playlists/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'playlists', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface LoadedCloudLibrary {
  favourites: Track[] | null;
  recentlyPlayed: RecentlyPlayedItem[] | null;
  searchHistory: SearchHistoryItem[] | null;
  listeningStats: ListeningStats | null;
  trackPositions: Record<string, TrackResumeInfo> | null;
  playlists: Playlist[];
}

export async function loadUserLibraryFromCloud(uid: string): Promise<LoadedCloudLibrary> {
  const result: LoadedCloudLibrary = {
    favourites: null,
    recentlyPlayed: null,
    searchHistory: null,
    listeningStats: null,
    trackPositions: null,
    playlists: [],
  };

  const libraryPath = `users/${uid}/library`;
  try {
    const libQuery = query(
      collection(db, 'users', uid, 'library'),
      where('uid', '==', uid),
      limit(10)
    );
    const libSnap = await getDocs(libQuery);
    libSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const payload = (data?.payload || {}) as Record<string, unknown>;
      switch (docSnap.id) {
        case 'favourites':
          if (Array.isArray(payload.items)) {
            result.favourites = payload.items.filter(
              (t): t is Track => Boolean(t && typeof t === 'object' && 'id' in t && 'title' in t)
            );
          }
          break;
        case 'recentlyPlayed':
          if (Array.isArray(payload.items)) {
            result.recentlyPlayed = payload.items.filter(
              (r): r is RecentlyPlayedItem =>
                Boolean(r && typeof r === 'object' && 'track' in r && 'playedAt' in r)
            );
          }
          break;
        case 'searchHistory':
          if (Array.isArray(payload.items)) {
            result.searchHistory = payload.items.filter(
              (s): s is SearchHistoryItem =>
                Boolean(s && typeof s === 'object' && 'query' in s && typeof (s as SearchHistoryItem).query === 'string')
            );
          }
          break;
        case 'stats':
          result.listeningStats = {
            totalPlays: typeof payload.totalPlays === 'number' ? payload.totalPlays : 0,
            totalSecondsListened:
              typeof payload.totalSecondsListened === 'number' ? payload.totalSecondsListened : 0,
            trackStats:
              payload.trackStats && typeof payload.trackStats === 'object'
                ? (payload.trackStats as ListeningStats['trackStats'])
                : {},
            artistStats:
              payload.artistStats && typeof payload.artistStats === 'object'
                ? (payload.artistStats as ListeningStats['artistStats'])
                : {},
            dailyPlays:
              payload.dailyPlays && typeof payload.dailyPlays === 'object'
                ? (payload.dailyPlays as ListeningStats['dailyPlays'])
                : {},
          };
          break;
        case 'trackPositions':
          if (payload.positions && typeof payload.positions === 'object') {
            result.trackPositions = payload.positions as Record<string, TrackResumeInfo>;
          }
          break;
        default:
          break;
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, libraryPath);
  }

  const playlistsPath = `users/${uid}/playlists`;
  try {
    const plQuery = query(
      collection(db, 'users', uid, 'playlists'),
      where('uid', '==', uid),
      limit(100)
    );
    const plSnap = await getDocs(plQuery);
    const loaded: Playlist[] = [];
    plSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const coverUrl = sanitizePlaylistCoverUrl(data.coverUrl);
      loaded.push({
        id: String(data.id || docSnap.id),
        name: String(data.name || 'Untitled Playlist'),
        description: String(data.description || ''),
        ...(coverUrl ? { coverUrl } : {}),
        tracks: Array.isArray(data.tracks)
          ? (data.tracks as Track[]).filter((t) => Boolean(t && t.id && t.title))
          : [],
        createdAt: typeof data.createdAtClient === 'number' ? data.createdAtClient : Date.now(),
        updatedAt: typeof data.updatedAtClient === 'number' ? data.updatedAtClient : Date.now(),
      });
    });
    loaded.sort((a, b) => b.updatedAt - a.updatedAt);
    result.playlists = loaded;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, playlistsPath);
  }

  return result;
}
