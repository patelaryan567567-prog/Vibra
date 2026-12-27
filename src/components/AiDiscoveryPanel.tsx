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
    handleSubmit();
  };

  return (
    <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#1F0B36]/95 via-[#110822]/96 to-[#081F2D]/95 border border-[#C084FC]/45 shadow-[0_0_32px_-10px_rgba(192,132,252,0.55),0_0_24px_-12px_rgba(0,245,255,0.4)] p-4 pl-5 sm:p-6 space-y-4 sm:space-y-5 w-full max-w-full min-w-0">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-4 left-0 w-[4px] rounded-r-full"
        style={{
          background: 'linear-gradient(180deg, #FF2E97, #A855F7, #00F5FF)',
          boxShadow: '0 0 14px 1px #C084FC',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-16 w-64 h-64 rounded-full bg-[#FF2E97]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 w-56 h-56 rounded-full bg-[#00F5FF]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] vibra-rainbow-bar opacity-80"
      />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 font-retro-neon text-xs uppercase tracking-wider text-[#FFE066] text-neon-gold">
            <Sparkles className="w-3.5 h-3.5 text-[#FF85C0]" />
            <span>AI Mood Curator</span>
          </div>
          <h3 className="font-festival text-lg sm:text-xl font-extrabold mt-0.5 leading-snug text-gradient-vibe">
            Describe a mood, singer, or vibe
          </h3>
        </div>
      </div>

      <form onSubmit={onFormSubmit} className="relative z-10 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Sparkles className="w-4 h-4 text-[#00F5FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='Try "late night Arijit vibes" or "gym Punjabi hits"'
            className="w-full h-11 sm:h-12 pl-10 pr-4 rounded-2xl bg-[#0B0518]/90 border border-[#00F5FF]/35 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FF2E97] focus:ring-2 focus:ring-[#FF2E97]/30 transition-all"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          className="h-11 sm:h-12 px-5 rounded-2xl bg-gradient-to-r from-[#FF2E97] via-[#A855F7] to-[#00F5FF] hover:brightness-110 disabled:opacity-45 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-[0_0_22px_-4px_rgba(255,46,151,0.8)] transition-all active:scale-95"
        >
          <span>{loading ? 'Curating...' : 'Curate Mix'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {/* Prompt Starters */}
      <div className="relative z-10 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
        {(compact ? AI_STARTER_PROMPTS.slice(0, 4) : AI_STARTER_PROMPTS).map((starter, idx) => {
          const dots = ['bg-amber-400', 'bg-rose-400', 'bg-sky-400', 'bg-emerald-400', 'bg-violet-400', 'bg-pink-400'];
          return (
            <button
              key={starter}
              type="button"
              onClick={() => handleSubmit(starter)}
              className="px-3 py-2 rounded-full bg-white/5 hover:bg-white/12 border border-white/10 hover:border-white/25 text-xs font-medium text-slate-200 hover:text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all active:scale-95"
            >
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dots[idx % dots.length]}`} />
              <span>{starter}</span>
            </button>
          );
        })}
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
        <div className="relative z-10 space-y-4 pt-4 border-t border-white/10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span className="px-2 py-0.5 rounded-full bg-violet-500/20 border border-violet-400/30 text-violet-200 font-bold">
                  AI Mix
                </span>
                {result.plan.vibeTags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1.5 text-slate-300">
                    <span aria-hidden="true">·</span>
                    <span>{tag}</span>
                  </span>
                ))}
              </div>
              <h4 className="text-lg font-extrabold text-white">{result.plan.moodTitle}</h4>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                {result.plan.moodSummary}
              </p>
            </div>

            {result.tracks.length > 0 && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => playTrack(result.tracks[0], result.tracks)}
                  className="h-9 sm:h-10 px-4 rounded-full bg-white text-slate-950 hover:bg-amber-50 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shadow-lg transition-all active:scale-95"
                >
                  <Play className="w-3.5 h-3.5 fill-slate-950 text-slate-950" />
                  <span>Play All</span>
                </button>
                <button
                  type="button"
                  onClick={() => result.tracks.forEach((t) => addToQueue(t))}
                  className="h-9 sm:h-10 px-4 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap transition-all active:scale-95"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                  <span>Queue All</span>
                </button>
              </div>
            )}
          </div>

          {/* Clickable Search Queries generated by Gemini */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap text-xs">
            <span className="text-slate-400 shrink-0">Searches:</span>
            {result.plan.searchQueries.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onRunSearchQuery(q)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950 hover:bg-slate-800 border border-white/10 text-slate-200 hover:text-white whitespace-nowrap shrink-0 transition-colors"
              >
                <Search className="w-3 h-3 text-slate-400" />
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
