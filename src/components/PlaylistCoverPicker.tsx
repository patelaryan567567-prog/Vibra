import React, { useRef, useState } from 'react';
import { Check, ImagePlus, Loader2, RotateCcw } from 'lucide-react';
import {
  PLAYLIST_COVER_PRESETS,
  compressImageToCoverDataUrl,
  resolveCoverValue,
} from '../constants/playlistCovers';

interface PlaylistCoverPickerProps {
  value: string;
  onChange: (nextCoverUrl: string) => void;
  allowAutoReset?: boolean;
  compact?: boolean;
}

export function PlaylistCoverPicker({
  value,
  onChange,
  allowAutoReset = true,
  compact = false,
}: PlaylistCoverPickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isCustomUpload = Boolean(value && value.startsWith('data:image/'));
  const customPreview = isCustomUpload ? resolveCoverValue(value) : null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const dataUrl = await compressImageToCoverDataUrl(file);
      onChange(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load image.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9E93BA]">
          Cover Artwork
        </span>
        {allowAutoReset && value && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              onChange('');
            }}
            className="text-[11px] text-[#A298BC] hover:text-white inline-flex items-center gap-1 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Auto track art</span>
          </button>
        )}
      </div>

      <div className={`grid gap-2 ${compact ? 'grid-cols-4 sm:grid-cols-7' : 'grid-cols-4 sm:grid-cols-7'}`}>
        {PLAYLIST_COVER_PRESETS.map((preset) => {
          const selected = value === preset.key;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setError(null);
                onChange(preset.key);
              }}
              title={preset.label}
              aria-label={`Select ${preset.label} cover`}
              className={`group relative aspect-square rounded-xl overflow-hidden border transition-all active:scale-95 ${
                selected
                  ? 'border-[#C4B5FD] ring-2 ring-[#9D7AFF]/50 shadow-[0_0_18px_-6px_rgba(157,122,255,0.85)]'
                  : 'border-white/[0.08] hover:border-[#A78BFA]/50'
              }`}
            >
              <img
                src={preset.src}
                alt={preset.label}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              {selected && (
                <span className="absolute inset-0 bg-[#1B1230]/40 flex items-center justify-center">
                  <span className="w-5 h-5 rounded-full bg-[#9D7AFF] text-white flex items-center justify-center shadow-md">
                    <Check className="w-3 h-3 stroke-[2.75]" />
                  </span>
                </span>
              )}
            </button>
          );
        })}

        {/* Upload from Device / Gallery */}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          title="Upload cover from gallery or device"
          aria-label="Upload cover from device gallery"
          className={`group relative aspect-square rounded-xl overflow-hidden border border-dashed flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
            isCustomUpload
              ? 'border-[#C4B5FD] ring-2 ring-[#9D7AFF]/50 bg-[#1A132B]'
              : 'border-white/20 hover:border-[#A78BFA]/65 bg-white/[0.03] hover:bg-[#9D7AFF]/10'
          }`}
        >
          {customPreview ? (
            <>
              <img
                src={customPreview}
                alt="Custom uploaded cover"
                className="w-full h-full object-cover"
              />
              <span className="absolute inset-0 bg-[#090612]/45 flex flex-col items-center justify-center gap-0.5 text-white">
                {uploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ImagePlus className="w-3.5 h-3.5" />
                )}
                <span className="text-[9px] font-semibold tracking-wide">Change</span>
              </span>
            </>
          ) : uploading ? (
            <Loader2 className="w-4 h-4 text-[#C4B5FD] animate-spin" />
          ) : (
            <>
              <ImagePlus className="w-4 h-4 text-[#C4B5FD] group-hover:scale-110 transition-transform" />
              <span className="text-[9px] font-semibold text-[#C6BDDD] leading-none">Gallery</span>
            </>
          )}
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleFileChange(e)}
      />

      {error && (
        <p className="text-[11px] text-rose-300 leading-snug">{error}</p>
      )}
    </div>
  );
}
