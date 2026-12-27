import type { Playlist } from '../types/music';
import coverVelvet from '../assets/images/pl_cover_velvet_1798379644820.jpg';
import coverMidnight from '../assets/images/pl_cover_midnight_1798379644020.jpg';
import coverVinyl from '../assets/images/pl_cover_vinyl_1798379646212.jpg';
import coverAcoustic from '../assets/images/pl_cover_acoustic_1798379643656.jpg';
import coverDrive from '../assets/images/pl_cover_drive_1798379644391.jpg';
import coverStudio from '../assets/images/pl_cover_studio_1798379645739.jpg';

export interface PlaylistCoverPreset {
  id: string;
  key: string;
  label: string;
  src: string;
}

export const PLAYLIST_COVER_PRESETS: PlaylistCoverPreset[] = [
  { id: 'velvet', key: 'preset:velvet', label: 'Velvet Iris', src: coverVelvet },
  { id: 'midnight', key: 'preset:midnight', label: 'Midnight Rain', src: coverMidnight },
  { id: 'vinyl', key: 'preset:vinyl', label: 'Obsidian Vinyl', src: coverVinyl },
  { id: 'acoustic', key: 'preset:acoustic', label: 'Warm Acoustic', src: coverAcoustic },
  { id: 'drive', key: 'preset:drive', label: 'Twilight Drive', src: coverDrive },
  { id: 'studio', key: 'preset:studio', label: 'Analog Studio', src: coverStudio },
];

const PRESET_MAP: Record<string, string> = Object.fromEntries(
  PLAYLIST_COVER_PRESETS.map((p) => [p.key, p.src])
);

/**
 * Resolves a playlist's display cover artwork URL.
 * Priority: explicit preset or uploaded/remote cover -> first track thumbnail -> null.
 */
export function resolvePlaylistCover(
  playlist: Pick<Playlist, 'coverUrl' | 'tracks'> | null | undefined
): string | null {
  if (!playlist) return null;
  const raw = (playlist.coverUrl || '').trim();
  if (raw) {
    if (PRESET_MAP[raw]) return PRESET_MAP[raw];
    if (raw.startsWith('data:image/') || raw.startsWith('https://') || raw.startsWith('http://')) {
      return raw;
    }
  }
  const firstThumb = playlist.tracks?.[0]?.thumbnailHigh || playlist.tracks?.[0]?.thumbnail;
  return firstThumb || null;
}

/**
 * Resolves a raw coverUrl value (used in pickers/forms before a playlist object exists).
 */
export function resolveCoverValue(coverUrl: string | undefined | null): string | null {
  const raw = (coverUrl || '').trim();
  if (!raw) return null;
  if (PRESET_MAP[raw]) return PRESET_MAP[raw];
  if (raw.startsWith('data:image/') || raw.startsWith('https://') || raw.startsWith('http://')) {
    return raw;
  }
  return null;
}

/**
 * Sanitizes a coverUrl before saving to Firestore or localStorage.
 */
export function sanitizePlaylistCoverUrl(coverUrl: unknown): string {
  if (typeof coverUrl !== 'string') return '';
  const raw = coverUrl.trim();
  if (!raw) return '';
  if (PRESET_MAP[raw]) return raw;
  if (raw.startsWith('https://') && raw.length <= 1000) return raw;
  if (raw.startsWith('data:image/') && raw.length <= 58000) return raw;
  return '';
}

/**
 * Center-crops and compresses a user-selected image file into a compact square JPEG data URL
 * so it stays fast on mobile devices and fits cleanly in localStorage & Firestore.
 */
export async function compressImageToCoverDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, or WebP).');
  }
  if (file.size > 18 * 1024 * 1024) {
    throw new Error('Image is too large. Please pick a photo under 18 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = objectUrl;
    });

    const targetSize = 280;
    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Unable to process image on this device.');
    }

    // Center square crop
    const sw = img.naturalWidth || img.width;
    const sh = img.naturalHeight || img.height;
    const side = Math.min(sw, sh);
    const sx = (sw - side) / 2;
    const sy = (sh - side) / 2;

    ctx.fillStyle = '#090612';
    ctx.fillRect(0, 0, targetSize, targetSize);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

    let quality = 0.78;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > 52000 && quality > 0.35) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > 56000) {
      const smallCanvas = document.createElement('canvas');
      smallCanvas.width = 200;
      smallCanvas.height = 200;
      const smallCtx = smallCanvas.getContext('2d');
      if (smallCtx) {
        smallCtx.fillStyle = '#090612';
        smallCtx.fillRect(0, 0, 200, 200);
        smallCtx.drawImage(canvas, 0, 0, targetSize, targetSize, 0, 0, 200, 200);
        dataUrl = smallCanvas.toDataURL('image/jpeg', 0.68);
      }
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
