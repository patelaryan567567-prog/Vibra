import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  LibraryBackupPayload,
  ListeningStats,
  OfflinePlaylist,
  OfflineTrack,
  Playlist,
  RecentlyPlayedItem,
  SearchHistoryItem,
  Track,
  TrackResumeInfo,
} from '../types/music';
import { useAuth } from './AuthContext';
import {
  deletePlaylistFromCloud,
  loadUserLibraryFromCloud,
  sanitizeTrackForCloud,
  saveLibrarySliceToCloud,
  savePlaylistToCloud,
} from '../services/cloudLibrary';
import { requestOneTimeSignInPrompt } from '../utils/signInPrompt';

const STORAGE_KEYS = {
  favourites: 'vibra_favourites_v1',
  recentlyPlayed: 'vibra_recent_v1',
  searchHistory: 'vibra_search_history_v1',
  playlists: 'vibra_playlists_v1',
  stats: 'vibra_stats_v1',
  trackPositions: 'vibra_track_positions_v1',
};

const EMPTY_STATS: ListeningStats = {
  totalPlays: 0,
  totalSecondsListened: 0,
  trackStats: {},
  artistStats: {},
  dailyPlays: {},
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function getLocalDayKey(ts = Date.now()): string {
  const d = new Date(ts);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function offlineTrackToLibraryTrack(offlineTrack: OfflineTrack): Track {
  const art = offlineTrack.artworkDataUrl || '/pwa-512x512.png';
  return {
    id: offlineTrack.id,
    title: offlineTrack.title,
    artist: offlineTrack.artist,
    channelTitle: offlineTrack.album || 'My Music · Offline',
    thumbnail: art,
    thumbnailHigh: art,
    duration: offlineTrack.duration || '--:--',
    durationSeconds: offlineTrack.durationSeconds || 0,
    viewCount: 'Offline',
    isOffline: true,
    offlineTrackId: offlineTrack.id,
  };
}

export interface ToastMessage {
  id: number;
  text: string;
}

export type CloudSyncState = 'idle' | 'syncing' | 'synced' | 'error';

interface LibraryContextValue {
  favourites: Track[];
  recentlyPlayed: RecentlyPlayedItem[];
  searchHistory: SearchHistoryItem[];
  playlists: Playlist[];
  listeningStats: ListeningStats;
  trackPositions: Record<string, TrackResumeInfo>;
  cloudSyncState: CloudSyncState;
  lastSyncedAt: number | null;
  toast: ToastMessage | null;
  showToast: (text: string) => void;
  isFavourite: (trackId: string) => boolean;
  toggleFavourite: (track: Track) => void;
  recordPlayed: (track: Track) => void;
  recordOfflinePlayed: (offlineTrack: OfflineTrack) => void;
  recordListeningSeconds: (seconds: number) => void;
  saveTrackPosition: (trackId: string, positionSeconds: number, durationSeconds?: number) => void;
  clearTrackPosition: (trackId: string) => void;
  getTrackPosition: (trackId: string) => TrackResumeInfo | null;
  clearRecentlyPlayed: () => void;
  clearListeningStats: () => void;
  addSearchQuery: (query: string) => void;
  removeSearchQuery: (query: string) => void;
  clearSearchHistory: () => void;
  createPlaylist: (
    name: string,
    description?: string,
    initialTrack?: Track,
    coverUrl?: string
  ) => Playlist;
  createPlaylistWithTracks: (
    name: string,
    tracks: Track[],
    description?: string,
    coverUrl?: string
  ) => Playlist;
  renamePlaylist: (playlistId: string, name: string, description?: string) => void;
  updatePlaylistCover: (playlistId: string, coverUrl: string) => void;
  deletePlaylist: (playlistId: string) => void;
  addTrackToPlaylist: (playlistId: string, track: Track) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  syncLibraryNow: () => Promise<void>;
  exportLibraryBackup: (offlinePlaylists?: OfflinePlaylist[]) => LibraryBackupPayload;
  importLibraryBackup: (
    payload: unknown,
    mode: 'merge' | 'replace'
  ) => { playlists: number; favourites: number; recent: number; offlinePlaylists?: OfflinePlaylist[] };
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

function mergeTracksUnique(primary: Track[], secondary: Track[]): Track[] {
  const seen = new Set<string>();
  const out: Track[] = [];
  for (const t of [...primary, ...secondary]) {
    if (!t || !t.id || seen.has(t.id)) continue;
    seen.add(t.id);
    out.push(t);
  }
  return out.slice(0, 400);
}

function mergePlaylistsLists(cloudPls: Playlist[], localPls: Playlist[]): Playlist[] {
  const byId = new Map<string, Playlist>();
  for (const pl of cloudPls) {
    byId.set(pl.id, pl);
  }
  for (const local of localPls) {
    const existing = byId.get(local.id);
    if (!existing) {
      byId.set(local.id, local);
    } else if (local.updatedAt > existing.updatedAt) {
      byId.set(local.id, {
        ...local,
        coverUrl: local.coverUrl !== undefined ? local.coverUrl : existing.coverUrl,
        tracks: mergeTracksUnique(local.tracks, existing.tracks),
      });
    } else {
      byId.set(local.id, {
        ...existing,
        coverUrl: existing.coverUrl !== undefined ? existing.coverUrl : local.coverUrl,
        tracks: mergeTracksUnique(existing.tracks, local.tracks),
      });
    }
  }
  return Array.from(byId.values()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  const [favourites, setFavourites] = useState<Track[]>(() => readStorage(STORAGE_KEYS.favourites, []));
  const [recentlyPlayed, setRecentlyPlayed] = useState<RecentlyPlayedItem[]>(() =>
    readStorage(STORAGE_KEYS.recentlyPlayed, [])
  );
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>(() =>
    readStorage(STORAGE_KEYS.searchHistory, [])
  );
  const [playlists, setPlaylists] = useState<Playlist[]>(() => readStorage(STORAGE_KEYS.playlists, []));
  const [listeningStats, setListeningStats] = useState<ListeningStats>(() => {
    const raw = readStorage<Partial<ListeningStats>>(STORAGE_KEYS.stats, EMPTY_STATS);
    return {
      totalPlays: typeof raw.totalPlays === 'number' ? raw.totalPlays : 0,
      totalSecondsListened:
        typeof raw.totalSecondsListened === 'number' ? raw.totalSecondsListened : 0,
      trackStats: raw.trackStats && typeof raw.trackStats === 'object' ? raw.trackStats : {},
      artistStats: raw.artistStats && typeof raw.artistStats === 'object' ? raw.artistStats : {},
      dailyPlays: raw.dailyPlays && typeof raw.dailyPlays === 'object' ? raw.dailyPlays : {},
    };
  });
  const [trackPositions, setTrackPositions] = useState<Record<string, TrackResumeInfo>>(() =>
    readStorage(STORAGE_KEYS.trackPositions, {})
  );
  const trackPositionsRef = useRef(trackPositions);
  trackPositionsRef.current = trackPositions;

  const [cloudSyncState, setCloudSyncState] = useState<CloudSyncState>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const hydratedUidRef = useRef<string | null>(null);
  const syncingRef = useRef(false);
  const dirtySlicesRef = useRef<Set<string>>(new Set());
  const dirtyPlaylistIdsRef = useRef<Set<string>>(new Set());
  const deletedPlaylistIdsRef = useRef<Set<string>>(new Set());

  const favouritesRef = useRef(favourites);
  favouritesRef.current = favourites;
  const recentlyPlayedRef = useRef(recentlyPlayed);
  recentlyPlayedRef.current = recentlyPlayed;
  const searchHistoryRef = useRef(searchHistory);
  searchHistoryRef.current = searchHistory;
  const playlistsRef = useRef(playlists);
  playlistsRef.current = playlists;
  const listeningStatsRef = useRef(listeningStats);
  listeningStatsRef.current = listeningStats;

  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => writeStorage(STORAGE_KEYS.favourites, favourites), [favourites]);
  useEffect(() => writeStorage(STORAGE_KEYS.recentlyPlayed, recentlyPlayed), [recentlyPlayed]);
  useEffect(() => writeStorage(STORAGE_KEYS.searchHistory, searchHistory), [searchHistory]);
  useEffect(() => writeStorage(STORAGE_KEYS.playlists, playlists), [playlists]);
  useEffect(() => writeStorage(STORAGE_KEYS.stats, listeningStats), [listeningStats]);
  useEffect(() => writeStorage(STORAGE_KEYS.trackPositions, trackPositions), [trackPositions]);

  const showToast = useCallback((text: string) => {
    const id = Date.now();
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 2800);
  }, []);

  const flushCloudChanges = useCallback(async (uid: string) => {
    if (!uid || syncingRef.current) return;
    const slices = Array.from(dirtySlicesRef.current);
    const plIds = Array.from(dirtyPlaylistIdsRef.current);
    const delIds = Array.from(deletedPlaylistIdsRef.current);
    if (slices.length === 0 && plIds.length === 0 && delIds.length === 0) return;

    dirtySlicesRef.current.clear();
    dirtyPlaylistIdsRef.current.clear();
    deletedPlaylistIdsRef.current.clear();
    syncingRef.current = true;
    setCloudSyncState('syncing');

    try {
      const tasks: Promise<void>[] = [];
      for (const slice of slices) {
        if (slice === 'favourites') {
          const items = favouritesRef.current.slice(0, 400).map(sanitizeTrackForCloud);
          tasks.push(saveLibrarySliceToCloud(uid, 'favourites', { items }, items.length));
        } else if (slice === 'recentlyPlayed') {
          const items = recentlyPlayedRef.current.slice(0, 60).map((r) => ({
            track: sanitizeTrackForCloud(r.track),
            playedAt: r.playedAt,
          }));
          tasks.push(saveLibrarySliceToCloud(uid, 'recentlyPlayed', { items }, items.length));
        } else if (slice === 'searchHistory') {
          const items = searchHistoryRef.current.slice(0, 25).map((s) => ({
            query: String(s.query || '').slice(0, 160),
            timestamp: s.timestamp,
          }));
          tasks.push(saveLibrarySliceToCloud(uid, 'searchHistory', { items }, items.length));
        } else if (slice === 'stats') {
          const st = listeningStatsRef.current;
          // Bound track/artist maps to keep document well under 1MB
          const boundedTracks = Object.fromEntries(
            Object.entries(st.trackStats || {})
              .sort((a, b) => (b[1]?.lastPlayedAt || 0) - (a[1]?.lastPlayedAt || 0))
              .slice(0, 120)
              .map(([k, v]) => [
                k,
                {
                  track: sanitizeTrackForCloud(v.track),
                  playCount: v.playCount,
                  lastPlayedAt: v.lastPlayedAt,
                },
              ])
          );
          const boundedArtists = Object.fromEntries(
            Object.entries(st.artistStats || {})
              .sort((a, b) => (b[1]?.lastPlayedAt || 0) - (a[1]?.lastPlayedAt || 0))
              .slice(0, 80)
          );
          const boundedDaily = Object.fromEntries(
            Object.entries(st.dailyPlays || {})
              .sort((a, b) => b[0].localeCompare(a[0]))
              .slice(0, 90)
          );
          tasks.push(
            saveLibrarySliceToCloud(
              uid,
              'stats',
              {
                totalPlays: st.totalPlays,
                totalSecondsListened: st.totalSecondsListened,
                trackStats: boundedTracks,
                artistStats: boundedArtists,
                dailyPlays: boundedDaily,
              },
              Math.min(100000, st.totalPlays)
            )
          );
        } else if (slice === 'trackPositions') {
          const posEntries = Object.entries(trackPositionsRef.current || {})
            .sort((a, b) => (b[1]?.updatedAt || 0) - (a[1]?.updatedAt || 0))
            .slice(0, 150);
          tasks.push(
            saveLibrarySliceToCloud(
              uid,
              'trackPositions',
              { positions: Object.fromEntries(posEntries) },
              posEntries.length
            )
          );
        }
      }

      for (const plId of plIds) {
        const pl = playlistsRef.current.find((p) => p.id === plId);
        if (pl) {
          tasks.push(savePlaylistToCloud(uid, pl));
        }
      }

      for (const delId of delIds) {
        tasks.push(deletePlaylistFromCloud(uid, delId));
      }

      await Promise.all(tasks);
      setCloudSyncState('synced');
      setLastSyncedAt(Date.now());
    } catch (err) {
      console.warn('Cloud sync failed:', err);
      setCloudSyncState('error');
    } finally {
      syncingRef.current = false;
    }
  }, []);

  const scheduleCloudSync = useCallback(
    (delayMs = 1500) => {
      if (!user || !user.emailVerified || hydratedUidRef.current !== user.uid) return;
      window.setTimeout(() => {
        void flushCloudChanges(user.uid);
      }, delayMs);
    },
    [flushCloudChanges, user]
  );

  const syncLibraryNow = useCallback(async () => {
    if (!user || !user.emailVerified) return;
    dirtySlicesRef.current.add('favourites');
    dirtySlicesRef.current.add('recentlyPlayed');
    dirtySlicesRef.current.add('searchHistory');
    dirtySlicesRef.current.add('stats');
    dirtySlicesRef.current.add('trackPositions');
    for (const pl of playlistsRef.current) {
      dirtyPlaylistIdsRef.current.add(pl.id);
    }
    await flushCloudChanges(user.uid);
  }, [flushCloudChanges, user]);

  // Initial hydration & merge when signing in with Google
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      hydratedUidRef.current = null;
      setCloudSyncState('idle');
      return;
    }
    if (hydratedUidRef.current === user.uid || !user.emailVerified) return;

    let cancelled = false;
    setCloudSyncState('syncing');

    (async () => {
      try {
        const cloud = await loadUserLibraryFromCloud(user.uid);
        if (cancelled) return;

        // Merge cloud and local so users never lose existing songs or playlists
        const mergedFavs = mergeTracksUnique(favouritesRef.current, cloud.favourites || []);
        const mergedPlaylists = mergePlaylistsLists(cloud.playlists || [], playlistsRef.current);

        const recentMap = new Map<string, RecentlyPlayedItem>();
        for (const item of [...(cloud.recentlyPlayed || []), ...recentlyPlayedRef.current]) {
          if (!item?.track?.id) continue;
          const prevItem = recentMap.get(item.track.id);
          if (!prevItem || item.playedAt > prevItem.playedAt) {
            recentMap.set(item.track.id, item);
          }
        }
        const mergedRecent = Array.from(recentMap.values())
          .sort((a, b) => b.playedAt - a.playedAt)
          .slice(0, 60);

        const searchMap = new Map<string, SearchHistoryItem>();
        for (const item of [...(cloud.searchHistory || []), ...searchHistoryRef.current]) {
          if (!item?.query) continue;
          const k = item.query.toLowerCase();
          const prevItem = searchMap.get(k);
          if (!prevItem || item.timestamp > prevItem.timestamp) {
            searchMap.set(k, item);
          }
        }
        const mergedSearch = Array.from(searchMap.values())
          .sort((a, b) => b.timestamp - a.timestamp)
          .slice(0, 25);

        const mergedPositions: Record<string, TrackResumeInfo> = {
          ...(cloud.trackPositions || {}),
        };
        for (const [id, info] of Object.entries(trackPositionsRef.current || {})) {
          if (!mergedPositions[id] || info.updatedAt > mergedPositions[id].updatedAt) {
            mergedPositions[id] = info;
          }
        }

        const cStats = cloud.listeningStats || EMPTY_STATS;
        const lStats = listeningStatsRef.current;
        const mergedTrackStats = { ...cStats.trackStats };
        for (const [id, st] of Object.entries(lStats.trackStats || {})) {
          const prev = mergedTrackStats[id];
          if (!prev) mergedTrackStats[id] = st;
          else {
            mergedTrackStats[id] = {
              track: prev.track || st.track,
              playCount: Math.max(prev.playCount, st.playCount),
              lastPlayedAt: Math.max(prev.lastPlayedAt, st.lastPlayedAt),
            };
          }
        }
        const mergedArtistStats = { ...cStats.artistStats };
        for (const [k, st] of Object.entries(lStats.artistStats || {})) {
          const prev = mergedArtistStats[k];
          if (!prev) mergedArtistStats[k] = st;
          else {
            mergedArtistStats[k] = {
              artist: prev.artist || st.artist,
              playCount: Math.max(prev.playCount, st.playCount),
              lastPlayedAt: Math.max(prev.lastPlayedAt, st.lastPlayedAt),
            };
          }
        }
        const mergedDailyPlays = { ...cStats.dailyPlays };
        for (const [day, count] of Object.entries(lStats.dailyPlays || {})) {
          mergedDailyPlays[day] = Math.max(mergedDailyPlays[day] ?? 0, count);
        }
        const mergedStats: ListeningStats = {
          totalPlays: Math.max(cStats.totalPlays, lStats.totalPlays),
          totalSecondsListened: Math.max(
            cStats.totalSecondsListened,
            lStats.totalSecondsListened
          ),
          trackStats: mergedTrackStats,
          artistStats: mergedArtistStats,
          dailyPlays: mergedDailyPlays,
        };

        setFavourites(mergedFavs);
        setPlaylists(mergedPlaylists);
        setRecentlyPlayed(mergedRecent);
        setSearchHistory(mergedSearch);
        setTrackPositions(mergedPositions);
        setListeningStats(mergedStats);

        hydratedUidRef.current = user.uid;

        // Push any local-only additions up to cloud once after initial merge
        const cloudFavIds = new Set((cloud.favourites || []).map((t) => t.id));
        if (mergedFavs.some((t) => !cloudFavIds.has(t.id)) || cloud.favourites === null) {
          dirtySlicesRef.current.add('favourites');
        }
        const cloudPlMap = new Map((cloud.playlists || []).map((p) => [p.id, p]));
        for (const pl of mergedPlaylists) {
          const cPl = cloudPlMap.get(pl.id);
          if (!cPl || pl.tracks.length !== cPl.tracks.length || pl.updatedAt > cPl.updatedAt) {
            dirtyPlaylistIdsRef.current.add(pl.id);
          }
        }
        if (mergedRecent.length > (cloud.recentlyPlayed?.length || 0)) {
          dirtySlicesRef.current.add('recentlyPlayed');
        }
        if (mergedSearch.length > (cloud.searchHistory?.length || 0)) {
          dirtySlicesRef.current.add('searchHistory');
        }
        if (mergedStats.totalPlays > (cloud.listeningStats?.totalPlays || 0)) {
          dirtySlicesRef.current.add('stats');
        }

        // Flush with fresh refs on next microtask
        window.setTimeout(() => {
          if (!cancelled) {
            void flushCloudChanges(user.uid);
          }
        }, 400);

        setCloudSyncState('synced');
        setLastSyncedAt(Date.now());
      } catch (err) {
        console.warn('Initial cloud library load failed:', err);
        if (!cancelled) {
          hydratedUidRef.current = user.uid;
          setCloudSyncState('error');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, flushCloudChanges, user]);

  // Debounced listeners for ongoing edits after hydration
  const prevFavsKey = useRef<string | null>(null);
  useEffect(() => {
    const key = favourites.map((t) => t.id).join(',');
    if (prevFavsKey.current !== null && prevFavsKey.current !== key && hydratedUidRef.current) {
      dirtySlicesRef.current.add('favourites');
      scheduleCloudSync(1200);
    }
    prevFavsKey.current = key;
  }, [favourites, scheduleCloudSync]);

  const prevRecentKey = useRef<string | null>(null);
  useEffect(() => {
    const key = recentlyPlayed.map((r) => `${r.track.id}:${r.playedAt}`).join(',');
    if (prevRecentKey.current !== null && prevRecentKey.current !== key && hydratedUidRef.current) {
      dirtySlicesRef.current.add('recentlyPlayed');
      scheduleCloudSync(2500);
    }
    prevRecentKey.current = key;
  }, [recentlyPlayed, scheduleCloudSync]);

  const prevSearchKey = useRef<string | null>(null);
  useEffect(() => {
    const key = searchHistory.map((s) => `${s.query}:${s.timestamp}`).join(',');
    if (prevSearchKey.current !== null && prevSearchKey.current !== key && hydratedUidRef.current) {
      dirtySlicesRef.current.add('searchHistory');
      scheduleCloudSync(1800);
    }
    prevSearchKey.current = key;
  }, [searchHistory, scheduleCloudSync]);

  const prevStatsKey = useRef<string | null>(null);
  useEffect(() => {
    const key = `${listeningStats.totalPlays}:${Math.floor(listeningStats.totalSecondsListened / 30)}`;
    if (prevStatsKey.current !== null && prevStatsKey.current !== key && hydratedUidRef.current) {
      dirtySlicesRef.current.add('stats');
      scheduleCloudSync(4000);
    }
    prevStatsKey.current = key;
  }, [listeningStats, scheduleCloudSync]);

  const prevPositionsKey = useRef<string | null>(null);
  useEffect(() => {
    const key = Object.entries(trackPositions)
      .map(([k, v]) => `${k}:${Math.floor(v.positionSeconds / 10)}`)
      .join(',');
    if (
      prevPositionsKey.current !== null &&
      prevPositionsKey.current !== key &&
      hydratedUidRef.current
    ) {
      dirtySlicesRef.current.add('trackPositions');
      scheduleCloudSync(6000);
    }
    prevPositionsKey.current = key;
  }, [trackPositions, scheduleCloudSync]);

  const prevPlaylistsSnap = useRef<Map<string, number> | null>(null);
  useEffect(() => {
    const nextMap = new Map<string, number>();
    for (const pl of playlists) {
      nextMap.set(pl.id, pl.updatedAt);
    }
    if (prevPlaylistsSnap.current !== null && hydratedUidRef.current) {
      let changed = false;
      for (const [id, updatedAt] of nextMap.entries()) {
        if (prevPlaylistsSnap.current.get(id) !== updatedAt) {
          dirtyPlaylistIdsRef.current.add(id);
          deletedPlaylistIdsRef.current.delete(id);
          changed = true;
        }
      }
      for (const oldId of prevPlaylistsSnap.current.keys()) {
        if (!nextMap.has(oldId)) {
          deletedPlaylistIdsRef.current.add(oldId);
          dirtyPlaylistIdsRef.current.delete(oldId);
          changed = true;
        }
      }
      if (changed) {
        scheduleCloudSync(900);
      }
    }
    prevPlaylistsSnap.current = nextMap;
  }, [playlists, scheduleCloudSync]);

  const isFavourite = useCallback(
    (trackId: string) => favourites.some((t) => t.id === trackId),
    [favourites]
  );

  const toggleFavourite = useCallback(
    (track: Track) => {
      const alreadyFav = favouritesRef.current.some((t) => t.id === track.id);
      setFavourites((prev) => {
        const exists = prev.some((t) => t.id === track.id);
        if (exists) {
          showToast(`Removed "${track.title}" from Favourites`);
          return prev.filter((t) => t.id !== track.id);
        }
        showToast(`Saved "${track.title}" to Favourites`);
        return [track, ...prev];
      });
      if (!alreadyFav && !user) {
        requestOneTimeSignInPrompt('your liked songs');
      }
    },
    [showToast, user]
  );

  const recordPlayed = useCallback((track: Track) => {
    const now = Date.now();
    const dayKey = getLocalDayKey(now);

    setRecentlyPlayed((prev) => {
      const filtered = prev.filter((item) => item.track.id !== track.id);
      return [{ track, playedAt: now }, ...filtered].slice(0, 60);
    });

    setListeningStats((prev) => {
      const prevTrack = prev.trackStats[track.id];
      const nextTrackStats = {
        ...prev.trackStats,
        [track.id]: {
          track,
          playCount: (prevTrack?.playCount ?? 0) + 1,
          lastPlayedAt: now,
        },
      };

      const artistName = (track.artist || 'Unknown Artist').trim();
      const artistKey = artistName.toLowerCase();
      const prevArtist = prev.artistStats[artistKey];
      const nextArtistStats = {
        ...prev.artistStats,
        [artistKey]: {
          artist: prevArtist?.artist || artistName,
          playCount: (prevArtist?.playCount ?? 0) + 1,
          lastPlayedAt: now,
        },
      };

      const nextDailyPlays = {
        ...prev.dailyPlays,
        [dayKey]: (prev.dailyPlays[dayKey] ?? 0) + 1,
      };

      return {
        totalPlays: prev.totalPlays + 1,
        totalSecondsListened: prev.totalSecondsListened,
        trackStats: nextTrackStats,
        artistStats: nextArtistStats,
        dailyPlays: nextDailyPlays,
      };
    });
  }, []);

  const recordOfflinePlayed = useCallback(
    (offlineTrack: OfflineTrack) => {
      const asTrack = offlineTrackToLibraryTrack(offlineTrack);
      recordPlayed(asTrack);
    },
    [recordPlayed]
  );

  const recordListeningSeconds = useCallback((seconds: number) => {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    setListeningStats((prev) => ({
      ...prev,
      totalSecondsListened: prev.totalSecondsListened + Math.round(seconds),
    }));
  }, []);

  const saveTrackPosition = useCallback(
    (trackId: string, positionSeconds: number, durationSeconds = 0) => {
      if (!trackId || !Number.isFinite(positionSeconds)) return;
      const pos = Math.floor(positionSeconds);
      const dur = Number.isFinite(durationSeconds) && durationSeconds > 0 ? Math.floor(durationSeconds) : 0;

      // If near the very end of the track (within last 5 seconds), clear saved resume position
      if (dur > 10 && pos >= dur - 5) {
        setTrackPositions((prev) => {
          if (!prev[trackId]) return prev;
          const next = { ...prev };
          delete next[trackId];
          return next;
        });
        return;
      }

      // Only save once playback has progressed at least 3 seconds
      if (pos < 3) return;

      setTrackPositions((prev) => {
        const existing = prev[trackId];
        if (existing && Math.abs(existing.positionSeconds - pos) < 2 && existing.durationSeconds === dur) {
          return prev;
        }
        const next: Record<string, TrackResumeInfo> = {
          ...prev,
          [trackId]: {
            positionSeconds: pos,
            durationSeconds: dur || existing?.durationSeconds || 0,
            updatedAt: Date.now(),
          },
        };
        const keys = Object.keys(next);
        if (keys.length > 200) {
          const sorted = keys.sort((a, b) => (next[b]?.updatedAt ?? 0) - (next[a]?.updatedAt ?? 0));
          for (const oldKey of sorted.slice(200)) {
            delete next[oldKey];
          }
        }
        return next;
      });
    },
    []
  );

  const clearTrackPosition = useCallback((trackId: string) => {
    if (!trackId) return;
    setTrackPositions((prev) => {
      if (!prev[trackId]) return prev;
      const next = { ...prev };
      delete next[trackId];
      return next;
    });
  }, []);

  const getTrackPosition = useCallback((trackId: string): TrackResumeInfo | null => {
    if (!trackId) return null;
    const info = trackPositionsRef.current[trackId];
    if (!info || info.positionSeconds < 3) return null;
    if (info.durationSeconds > 10 && info.positionSeconds >= info.durationSeconds - 5) {
      return null;
    }
    return info;
  }, []);

  const clearRecentlyPlayed = useCallback(() => {
    setRecentlyPlayed([]);
    showToast('Cleared recently played history');
  }, [showToast]);

  const clearListeningStats = useCallback(() => {
    setListeningStats(EMPTY_STATS);
    showToast('Reset listening statistics');
  }, [showToast]);

  const addSearchQuery = useCallback((query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchHistory((prev) => {
      const filtered = prev.filter((item) => item.query.toLowerCase() !== trimmed.toLowerCase());
      return [{ query: trimmed, timestamp: Date.now() }, ...filtered].slice(0, 25);
    });
  }, []);

  const removeSearchQuery = useCallback((query: string) => {
    setSearchHistory((prev) => prev.filter((item) => item.query !== query));
  }, []);

  const clearSearchHistory = useCallback(() => {
    setSearchHistory([]);
    showToast('Cleared search history');
  }, [showToast]);

  const createPlaylist = useCallback(
    (name: string, description = '', initialTrack?: Track, coverUrl?: string): Playlist => {
      const now = Date.now();
      const cleanCover = (coverUrl || '').trim();
      const newPlaylist: Playlist = {
        id: `pl_${now}_${Math.random().toString(36).slice(2, 7)}`,
        name: name.trim() || 'Untitled Playlist',
        description: description.trim(),
        ...(cleanCover ? { coverUrl: cleanCover } : {}),
        tracks: initialTrack ? [initialTrack] : [],
        createdAt: now,
        updatedAt: now,
      };
      setPlaylists((prev) => [newPlaylist, ...prev]);
      showToast(
        initialTrack
          ? `Created "${newPlaylist.name}" and added "${initialTrack.title}"`
          : `Created playlist "${newPlaylist.name}"`
      );
      if (!user) {
        requestOneTimeSignInPrompt('your new playlist');
      }
      return newPlaylist;
    },
    [showToast, user]
  );

  const createPlaylistWithTracks = useCallback(
    (name: string, tracks: Track[], description = '', coverUrl?: string): Playlist => {
      const now = Date.now();
      const seen = new Set<string>();
      const uniqueTracks = tracks.filter((t) => {
        if (seen.has(t.id)) return false;
        seen.add(t.id);
        return true;
      });
      const cleanCover = (coverUrl || '').trim();
      const newPlaylist: Playlist = {
        id: `pl_${now}_${Math.random().toString(36).slice(2, 7)}`,
        name: name.trim() || 'Queue Snapshot',
        description: description.trim(),
        ...(cleanCover ? { coverUrl: cleanCover } : {}),
        tracks: uniqueTracks,
        createdAt: now,
        updatedAt: now,
      };
      setPlaylists((prev) => [newPlaylist, ...prev]);
      showToast(`Saved ${uniqueTracks.length} tracks to "${newPlaylist.name}"`);
      if (!user) {
        requestOneTimeSignInPrompt('your saved playlist');
      }
      return newPlaylist;
    },
    [showToast, user]
  );

  const renamePlaylist = useCallback(
    (playlistId: string, name: string, description?: string) => {
      setPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === playlistId
            ? {
                ...pl,
                name: name.trim() || pl.name,
                description: description !== undefined ? description.trim() : pl.description,
                updatedAt: Date.now(),
              }
            : pl
        )
      );
      showToast('Updated playlist details');
    },
    [showToast]
  );

  const updatePlaylistCover = useCallback(
    (playlistId: string, coverUrl: string) => {
      const cleanCover = coverUrl.trim();
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (!cleanCover) {
            const { coverUrl: _removed, ...rest } = pl;
            return { ...rest, updatedAt: Date.now() };
          }
          return {
            ...pl,
            coverUrl: cleanCover,
            updatedAt: Date.now(),
          };
        })
      );
      showToast(cleanCover ? 'Playlist cover updated' : 'Playlist cover reset to track art');
    },
    [showToast]
  );

  const deletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
      showToast('Deleted playlist');
    },
    [showToast]
  );

  const addTrackToPlaylist = useCallback(
    (playlistId: string, track: Track) => {
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (pl.tracks.some((t) => t.id === track.id)) {
            showToast(`Already in "${pl.name}"`);
            return pl;
          }
          showToast(`Added "${track.title}" to "${pl.name}"`);
          return {
            ...pl,
            tracks: [...pl.tracks, track],
            updatedAt: Date.now(),
          };
        })
      );
    },
    [showToast]
  );

  const removeTrackFromPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          return {
            ...pl,
            tracks: pl.tracks.filter((t) => t.id !== trackId),
            updatedAt: Date.now(),
          };
        })
      );
      showToast('Removed track from playlist');
    },
    [showToast]
  );

  const exportLibraryBackup = useCallback(
    (offlinePlaylists?: OfflinePlaylist[]): LibraryBackupPayload => ({
      version: 1,
      app: 'VIBRA',
      exportedAt: Date.now(),
      favourites,
      playlists,
      recentlyPlayed,
      searchHistory,
      listeningStats,
      trackPositions,
      ...(offlinePlaylists && offlinePlaylists.length > 0 ? { offlinePlaylists } : {}),
    }),
    [favourites, listeningStats, playlists, recentlyPlayed, searchHistory, trackPositions]
  );

  const importLibraryBackup = useCallback(
    (
      rawPayload: unknown,
      mode: 'merge' | 'replace'
    ): { playlists: number; favourites: number; recent: number; offlinePlaylists?: OfflinePlaylist[] } => {
      if (!rawPayload || typeof rawPayload !== 'object') {
        throw new Error('Invalid backup file format.');
      }
      const data = rawPayload as Partial<LibraryBackupPayload>;
      if (data.app !== 'VIBRA' || data.version !== 1) {
        throw new Error('Unsupported or corrupted VIBRA backup file.');
      }

      const incomingFavs = Array.isArray(data.favourites)
        ? data.favourites.filter((t): t is Track => Boolean(t && t.id && t.title))
        : [];
      const incomingPlaylists = Array.isArray(data.playlists)
        ? data.playlists.filter((p): p is Playlist => Boolean(p && p.id && p.name && Array.isArray(p.tracks)))
        : [];
      const incomingRecent = Array.isArray(data.recentlyPlayed)
        ? data.recentlyPlayed.filter((r): r is RecentlyPlayedItem => Boolean(r && r.track?.id && r.track?.title))
        : [];
      const incomingSearches = Array.isArray(data.searchHistory)
        ? data.searchHistory.filter((s): s is SearchHistoryItem => Boolean(s && typeof s.query === 'string'))
        : [];
      const incomingPositions =
        data.trackPositions && typeof data.trackPositions === 'object' ? data.trackPositions : {};
      const incomingStats =
        data.listeningStats && typeof data.listeningStats === 'object' ? data.listeningStats : EMPTY_STATS;
      const incomingOfflinePlaylists = Array.isArray(data.offlinePlaylists)
        ? data.offlinePlaylists.filter(
            (p): p is OfflinePlaylist => Boolean(p && p.id && p.name && Array.isArray(p.trackIds))
          )
        : undefined;

      if (mode === 'replace') {
        setFavourites(incomingFavs);
        setPlaylists(incomingPlaylists);
        setRecentlyPlayed(incomingRecent.slice(0, 60));
        setSearchHistory(incomingSearches.slice(0, 25));
        setTrackPositions(incomingPositions);
        setListeningStats({
          totalPlays: typeof incomingStats.totalPlays === 'number' ? incomingStats.totalPlays : 0,
          totalSecondsListened:
            typeof incomingStats.totalSecondsListened === 'number' ? incomingStats.totalSecondsListened : 0,
          trackStats: incomingStats.trackStats ?? {},
          artistStats: incomingStats.artistStats ?? {},
          dailyPlays: incomingStats.dailyPlays ?? {},
        });
      } else {
        setFavourites((prev) => {
          const seen = new Set(prev.map((t) => t.id));
          return [...prev, ...incomingFavs.filter((t) => !seen.has(t.id))];
        });

        setPlaylists((prev) => {
          const byId = new Map(prev.map((p) => [p.id, p]));
          for (const imp of incomingPlaylists) {
            const existing = byId.get(imp.id);
            if (existing) {
              const trackIds = new Set(existing.tracks.map((t) => t.id));
              const mergedTracks = [...existing.tracks, ...imp.tracks.filter((t) => !trackIds.has(t.id))];
              byId.set(imp.id, { ...existing, tracks: mergedTracks, updatedAt: Date.now() });
            } else {
              byId.set(imp.id, imp);
            }
          }
          return Array.from(byId.values());
        });

        setRecentlyPlayed((prev) => {
          const map = new Map<string, RecentlyPlayedItem>();
          for (const item of [...prev, ...incomingRecent]) {
            const prevItem = map.get(item.track.id);
            if (!prevItem || item.playedAt > prevItem.playedAt) {
              map.set(item.track.id, item);
            }
          }
          return Array.from(map.values())
            .sort((a, b) => b.playedAt - a.playedAt)
            .slice(0, 60);
        });

        setSearchHistory((prev) => {
          const map = new Map<string, SearchHistoryItem>();
          for (const item of [...prev, ...incomingSearches]) {
            const k = item.query.toLowerCase();
            const existing = map.get(k);
            if (!existing || item.timestamp > existing.timestamp) {
              map.set(k, item);
            }
          }
          return Array.from(map.values())
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, 25);
        });

        setTrackPositions((prev) => {
          const next = { ...prev };
          for (const [id, info] of Object.entries(incomingPositions)) {
            if (!info || typeof info.positionSeconds !== 'number') continue;
            if (!next[id] || info.updatedAt > next[id].updatedAt) {
              next[id] = info;
            }
          }
          return next;
        });

        setListeningStats((prev) => {
          const mergedTrackStats = { ...prev.trackStats };
          for (const [id, stat] of Object.entries(incomingStats.trackStats ?? {})) {
            const existing = mergedTrackStats[id];
            if (!existing) {
              mergedTrackStats[id] = stat;
            } else {
              mergedTrackStats[id] = {
                track: existing.track || stat.track,
                playCount: Math.max(existing.playCount, stat.playCount),
                lastPlayedAt: Math.max(existing.lastPlayedAt, stat.lastPlayedAt),
              };
            }
          }
          const mergedArtistStats = { ...prev.artistStats };
          for (const [k, stat] of Object.entries(incomingStats.artistStats ?? {})) {
            const existing = mergedArtistStats[k];
            if (!existing) {
              mergedArtistStats[k] = stat;
            } else {
              mergedArtistStats[k] = {
                artist: existing.artist || stat.artist,
                playCount: Math.max(existing.playCount, stat.playCount),
                lastPlayedAt: Math.max(existing.lastPlayedAt, stat.lastPlayedAt),
              };
            }
          }
          const mergedDailyPlays = { ...prev.dailyPlays };
          for (const [day, count] of Object.entries(incomingStats.dailyPlays ?? {})) {
            mergedDailyPlays[day] = Math.max(mergedDailyPlays[day] ?? 0, count);
          }
          return {
            totalPlays: Math.max(prev.totalPlays, incomingStats.totalPlays ?? 0),
            totalSecondsListened: Math.max(
              prev.totalSecondsListened,
              incomingStats.totalSecondsListened ?? 0
            ),
            trackStats: mergedTrackStats,
            artistStats: mergedArtistStats,
            dailyPlays: mergedDailyPlays,
          };
        });
      }

      return {
        playlists: incomingPlaylists.length,
        favourites: incomingFavs.length,
        recent: incomingRecent.length,
        offlinePlaylists: incomingOfflinePlaylists,
      };
    },
    []
  );

  const contextValue = useMemo<LibraryContextValue>(
    () => ({
      favourites,
      recentlyPlayed,
      searchHistory,
      playlists,
      listeningStats,
      trackPositions,
      cloudSyncState,
      lastSyncedAt,
      toast,
      showToast,
      isFavourite,
      toggleFavourite,
      recordPlayed,
      recordOfflinePlayed,
      recordListeningSeconds,
      saveTrackPosition,
      clearTrackPosition,
      getTrackPosition,
      clearRecentlyPlayed,
      clearListeningStats,
      addSearchQuery,
      removeSearchQuery,
      clearSearchHistory,
      createPlaylist,
      createPlaylistWithTracks,
      renamePlaylist,
      updatePlaylistCover,
      deletePlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      syncLibraryNow,
      exportLibraryBackup,
      importLibraryBackup,
    }),
    [
      favourites,
      recentlyPlayed,
      searchHistory,
      playlists,
      listeningStats,
      trackPositions,
      cloudSyncState,
      lastSyncedAt,
      toast,
      showToast,
      isFavourite,
      toggleFavourite,
      recordPlayed,
      recordOfflinePlayed,
      recordListeningSeconds,
      saveTrackPosition,
      clearTrackPosition,
      getTrackPosition,
      clearRecentlyPlayed,
      clearListeningStats,
      addSearchQuery,
      removeSearchQuery,
      clearSearchHistory,
      createPlaylist,
      createPlaylistWithTracks,
      renamePlaylist,
      updatePlaylistCover,
      deletePlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      syncLibraryNow,
      exportLibraryBackup,
      importLibraryBackup,
    ]
  );

  return (
    <LibraryContext.Provider value={contextValue}>
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used within LibraryProvider');
  return ctx;
}
