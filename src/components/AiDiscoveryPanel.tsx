import React, { useState } from 'react';
import { ArrowRight, ListPlus, Play, Search, Sparkles } from 'lucide-react';
import { AI_STARTER_PROMPTS } from '../constants/categories';
import { usePlayer } from '../context/PlayerContext';
import { ApiError, discoverWithAi } from '../services/api';
import type { AiDiscoveryResponse, Track } from '../types/music';
import { ApiNoticeBanner } from './ApiNoticeBanner';
import { TrackCard, TrackCardSkeleton } from './TrackCard';

interface AiDiscoveryPanelProps {
  onAddToPlaylist: (track: Track) => void;
  onRunSearchQuery: (query: string) => void;
  compact?: boolean;
}

export function AiDiscoveryPanel({
  onAddToPlaylist,
  onRunSearchQuery,
  compact = false,
}: AiDiscoveryPanelProps) {
  const { playTrack, addToQueue } = usePlayer();
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiDiscoveryResponse | null>(null);

  const handleSubmit = async (targetPrompt?: string) => {
    const q = (targetPrompt ?? prompt).trim();
    if (!q) return;
    if (targetPrompt) setPrompt(targetPrompt);

    setLoading(true);
    setError(null);
    try {
      const data = await discoverWithAi(q);
      setResult(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to generate AI recommendations right now.');
      }
    } finally {
      setLoading(false);
    }
  };

  const onFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSubmit();
  };

  return (
    <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#140E24]/95 via-[#0E0A18]/96 to-[#0B0813]/98 border border-white/[0.085] shadow-[0_20px_48px_-22px_rgba(157,122,255,0.38)] p-4 sm:p-6 space-y-4 sm:space-y-5 w-full max-w-full min-w-0">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#C4B5FD]/40 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-16 w-64 h-64 rounded-full bg-[#9D7AFF]/16 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 w-52 h-52 rounded-full bg-[#F2B8A2]/10 blur-3xl"
      />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#C4B5FD]/85">
            <Sparkles className="w-3.5 h-3.5 text-[#F2B8A2]" />
            <span>Mood Curator</span>
          </div>
          <h3 className="font-editorial text-lg sm:text-xl font-semibold mt-0.5 leading-snug text-white">
            Describe a mood, singer, or <span className="italic text-[#C4B5FD]">moment</span>
          </h3>
        </div>
      </div>

      <form onSubmit={onFormSubmit} className="relative z-10 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Sparkles className="w-4 h-4 text-[#A78BFA]/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='Try "late night Arijit vibes" or "gym Punjabi hits"'
            className="w-full h-11 sm:h-12 pl-10 pr-4 rounded-2xl bg-[#090611]/90 border border-white/[0.1] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#A78BFA]/60 focus:ring-2 focus:ring-[#9D7AFF]/20 transition-all"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          className="h-11 sm:h-12 px-5 rounded-2xl bg-gradient-to-r from-[#7C5CE0] to-[#A78BFA] hover:brightness-110 disabled:opacity-45 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-[0_0_24px_-6px_rgba(157,122,255,0.75)] transition-all active:scale-95"
        >
          <span>{loading ? 'Curating...' : 'Curate Mix'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {/* Prompt Starters */}
      <div className="relative z-10 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
        {(compact ? AI_STARTER_PROMPTS.slice(0, 4) : AI_STARTER_PROMPTS).map((starter) => (
          <button
            key={starter}
            type="button"
            onClick={() => void handleSubmit(starter)}
            className="px-3.5 py-2 rounded-full bg-white/[0.04] hover:bg-[#9D7AFF]/14 border border-white/[0.08] hover:border-[#A78BFA]/40 text-xs font-medium text-[#CFC8DE] hover:text-white whitespace-nowrap shrink-0 transition-all active:scale-95"
          >
            {starter}
          </button>
        ))}
      </div>

      {error && (
        <div className="relative z-10">
          <ApiNoticeBanner title="AI Discovery Notice" message={error} />
        </div>
      )}

      {loading && (
        <div className="relative z-10 flex gap-3 sm:gap-4 overflow-x-auto pb-2 no-scrollbar pt-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="w-[68vw] max-w-[258px] sm:w-[248px] md:w-[258px] lg:w-[270px] shrink-0"
            >
              <TrackCardSkeleton />
            </div>
          ))}
        </div>
      )}

      {!loading && result && (
        <div className="relative z-10 space-y-4 pt-4 border-t border-white/[0.08]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#B8B0CC]">
                <span className="text-[#C4B5FD] font-semibold">AI Mix</span>
                {result.plan.vibeTags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true">·</span>
                    <span>{tag}</span>
                  </span>
                ))}
              </div>
              <h4 className="font-editorial text-lg font-semibold text-white">
                {result.plan.moodTitle}
              </h4>
              <p className="text-xs sm:text-sm text-[#CFC8DE]/85 max-w-2xl leading-relaxed">
                {result.plan.moodSummary}
              </p>
            </div>

            {result.tracks.length > 0 && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => playTrack(result.tracks[0], result.tracks)}
                  className="h-9 sm:h-10 px-4 rounded-full bg-gradient-to-r from-[#7C5CE0] to-[#A78BFA] hover:brightness-110 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shadow-lg transition-all active:scale-95"
                >
                  <Play className="w-3.5 h-3.5 fill-white text-white" />
                  <span>Play All</span>
                </button>
                <button
                  type="button"
                  onClick={() => result.tracks.forEach((t) => addToQueue(t))}
                  className="h-9 sm:h-10 px-4 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.12] text-xs font-medium text-white inline-flex items-center gap-1.5 whitespace-nowrap transition-all active:scale-95"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                  <span>Queue All</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap text-xs">
            <span className="text-[#9E94B8] shrink-0">Searches:</span>
            {result.plan.searchQueries.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onRunSearchQuery(q)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#090611] hover:bg-[#171128] border border-white/[0.08] text-[#CFC8DE] hover:text-white whitespace-nowrap shrink-0 transition-colors"
              >
                <Search className="w-3 h-3 text-[#A78BFA]" />
                <span>{q}</span>
              </button>
            ))}
          </div>

          {result.warning && (
            <ApiNoticeBanner title="YouTube Playback Resolution Pending" message={result.warning} />
          )}

          {result.tracks.length > 0 && (
            <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar">
              {result.tracks.map((track) => (
                <div
                  key={track.id}
                  className="w-[68vw] max-w-[258px] sm:w-[248px] md:w-[258px] lg:w-[270px] shrink-0 snap-start"
                >
                  <TrackCard
                    track={track}
                    queueContext={result.tracks}
                    onAddToPlaylist={onAddToPlaylist}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
