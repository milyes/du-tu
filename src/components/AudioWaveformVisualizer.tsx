import React, { useMemo, useState } from 'react';
import { formatTimeMMSS } from '../utils/i18n';

export interface AudioWaveformVisualizerProps {
  amplitudes: number[];
  progressRatio?: number;
  isLive?: boolean;
  mode?: 'live_studio' | 'playback';
  showFixedPlayhead?: boolean;
  showAutoScrollBadge?: boolean;
  onToggleAutoScroll?: () => void;
  currentTimeSeconds?: number;
  totalDurationSeconds?: number;
  label?: string;
  onSeekRatio?: (ratio: number) => void;
  heightClass?: string;
}

export const AudioWaveformVisualizer: React.FC<AudioWaveformVisualizerProps> = ({
  amplitudes,
  progressRatio = 0,
  isLive = false,
  mode,
  showFixedPlayhead = false,
  showAutoScrollBadge = false,
  onToggleAutoScroll,
  currentTimeSeconds,
  totalDurationSeconds,
  label,
  onSeekRatio,
  heightClass = 'h-16',
}) => {
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);

  // Distinguish live studio mode from playback mode
  const isStudio = mode === 'live_studio' || (!mode && (isLive || !totalDurationSeconds));

  // Fixed slot count for stable, glitch-free continuous scrolling
  const TOTAL_SLOTS = 56;
  const fixedPlayheadPercent = 85;

  const displayBars = useMemo(() => {
    if (isStudio) {
      if (!amplitudes || amplitudes.length === 0) {
        // Ambient resting pattern for idle studio
        return Array.from({ length: TOTAL_SLOTS }, (_, i) => {
          const wave = Math.sin((i / TOTAL_SLOTS) * Math.PI * 4) * 8 + 16;
          return Math.max(10, Math.round(wave));
        });
      }
      if (amplitudes.length < TOTAL_SLOTS) {
        // Pad left with baseline 12% bars so recent audio aligns towards the playhead
        const padCount = TOTAL_SLOTS - amplitudes.length;
        const padding = Array.from({ length: padCount }, () => 12);
        return [...padding, ...amplitudes];
      }
      // Streaming continuous autoscroll: take the latest TOTAL_SLOTS samples
      return amplitudes.slice(-TOTAL_SLOTS);
    }

    // Playback mode: resample or pad waveform to standard slot count
    if (!amplitudes || amplitudes.length === 0) {
      return Array.from({ length: TOTAL_SLOTS }, () => 14);
    }
    if (amplitudes.length === TOTAL_SLOTS) {
      return amplitudes;
    }
    // Interpolate / resample amplitudes across TOTAL_SLOTS
    return Array.from({ length: TOTAL_SLOTS }, (_, idx) => {
      const srcIdx = Math.floor((idx / TOTAL_SLOTS) * amplitudes.length);
      return amplitudes[srcIdx] ?? 16;
    });
  }, [amplitudes, isStudio]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onSeekRatio) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    onSeekRatio(ratio);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onSeekRatio) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setHoverRatio(ratio);
  };

  const handleMouseLeave = () => {
    setHoverRatio(null);
  };

  const clampedProgress = Math.min(1, Math.max(0, progressRatio));
  const playbackPercent = clampedProgress * 100;

  // Peak amplitude calculation
  const peakAmplitude = displayBars.reduce((max, val) => Math.max(max, val), 0);

  return (
    <div className="relative w-full select-none">
      {/* Top HUD bar with Telemetry and Autoscroll Badge */}
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
        <div className="flex flex-wrap items-center gap-2 text-slate-500 dark:text-slate-400">
          {label && (
            <span className="font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              {label}
            </span>
          )}

          {isStudio ? (
            isLive ? (
              <span className="inline-flex items-center gap-1 text-rose-500 font-bold bg-rose-500/10 border border-rose-500/25 px-1.5 py-0.5 rounded">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                <span>LIVE 48 kHz</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 bg-slate-200/60 dark:bg-slate-800/60 px-1.5 py-0.5 rounded">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                <span>STUDIO STANDBY</span>
              </span>
            )
          ) : (
            <span className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-1.5 py-0.5 rounded">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              <span>PLAYBACK</span>
            </span>
          )}

          <span className="tabular-nums">
            PEAK: <strong className="text-slate-800 dark:text-slate-200">{peakAmplitude}%</strong>
          </span>

          {currentTimeSeconds !== undefined && (
            <span className="font-bold text-cyan-600 dark:text-cyan-400 tabular-nums">
              {formatTimeMMSS(currentTimeSeconds)}
              {totalDurationSeconds ? ` / ${formatTimeMMSS(totalDurationSeconds)}` : ''}
            </span>
          )}
        </div>

        {/* Autoscroll Show Toggle Button / HUD Badge */}
        {(showAutoScrollBadge || showFixedPlayhead) && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleAutoScroll?.();
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-mono font-bold tracking-wider transition-all shadow-xs cursor-pointer ${
              showFixedPlayhead
                ? isStudio && isLive
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/40 ring-1 ring-rose-500/25 hover:bg-rose-500/25'
                  : 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 ring-1 ring-cyan-500/25 hover:bg-cyan-500/25'
                : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
            title="Activer ou désactiver l'Autoscroll et la tête de lecture"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                showFixedPlayhead
                  ? isStudio && isLive
                    ? 'bg-rose-500 animate-ping'
                    : 'bg-cyan-400 animate-pulse'
                  : 'bg-slate-400 dark:bg-slate-600'
              }`}
            />
            <span>
              {showFixedPlayhead
                ? isStudio
                  ? '⚡ AUTOSCROLL SHOW : ON (85% FIXE)'
                  : '⚡ AUTOSCROLL SUIVI : ON'
                : '⏸ AUTOSCROLL : OFF'}
            </span>
          </button>
        )}
      </div>

      {/* Waveform Surface */}
      <div
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={`relative flex ${heightClass} w-full items-center gap-1 rounded-xl px-2.5 py-2 overflow-hidden transition-colors ${
          onSeekRatio ? 'cursor-pointer' : ''
        } bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-inner`}
      >
        {/* Background Grid Lines */}
        <div className="absolute inset-0 pointer-events-none opacity-10 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:16px_16px]" />

        {/* Visualizer bars */}
        {displayBars.map((amp, idx) => {
          const clamped = Math.min(100, Math.max(10, amp));
          const barRatio = (idx + 1) / displayBars.length;

          // For studio recording: bars leading to fixed playhead (85%)
          // For playback: bars before current playhead
          let isActive = false;
          if (isStudio) {
            isActive = idx >= Math.floor(displayBars.length * 0.85);
          } else {
            isActive = barRatio <= clampedProgress;
          }

          return (
            <div
              key={idx}
              style={{ height: `${clamped}%` }}
              className={`flex-1 min-w-[2.5px] max-w-[8px] rounded-full transition-all duration-100 ${
                isStudio
                  ? isLive
                    ? isActive
                      ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.7)]'
                      : 'bg-cyan-500/85 dark:bg-cyan-400/85'
                    : 'bg-cyan-500/50 dark:bg-cyan-400/50'
                  : isActive
                  ? 'bg-cyan-500 dark:bg-cyan-400'
                  : 'bg-slate-300/80 dark:bg-slate-700/80'
              }`}
            />
          );
        })}

        {/* Live Studio Fixed Playhead (Always anchored at 85% when showFixedPlayhead is ON) */}
        {isStudio && showFixedPlayhead && (
          <div
            style={{ left: `${fixedPlayheadPercent}%` }}
            className="pointer-events-none absolute top-0 bottom-0 -translate-x-1/2 flex flex-col items-center z-20"
          >
            {/* Top Playhead Marker */}
            <div
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded-b text-[9px] font-mono font-black shadow-md ${
                isLive
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'bg-cyan-500 text-slate-950'
              }`}
            >
              <span>{isLive ? '▼ HEAD 85%' : '▼ FIXE 85%'}</span>
            </div>

            {/* Laser Line with Glow */}
            <div
              className={`w-0.5 flex-1 ${
                isLive
                  ? 'bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.95)] animate-pulse'
                  : 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.85)]'
              }`}
            />

            {/* Bottom Anchor Dot */}
            <div
              className={`w-2.5 h-2.5 rounded-full ${
                isLive
                  ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,1)]'
                  : 'bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.9)]'
              }`}
            />
          </div>
        )}

        {/* Playback Traveling Playhead Needle */}
        {!isStudio && (clampedProgress > 0 || showFixedPlayhead) && (
          <div
            style={{ left: `${playbackPercent}%` }}
            className="pointer-events-none absolute top-0 bottom-0 -translate-x-1/2 flex flex-col items-center z-20 transition-all duration-75"
          >
            {/* Top Indicator Needle */}
            <div className="px-1.5 py-0.5 rounded-b bg-cyan-500 text-slate-950 text-[9px] font-mono font-bold shadow-md">
              {currentTimeSeconds !== undefined ? formatTimeMMSS(currentTimeSeconds) : '▼'}
            </div>
            {/* Laser Line */}
            <div className="w-0.5 flex-1 bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.85)]" />
            {/* Bottom Anchor Dot */}
            <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_5px_rgba(34,211,238,0.9)]" />
          </div>
        )}

        {/* Mouse Hover Seek Needle and Preview Tooltip */}
        {hoverRatio !== null && onSeekRatio && totalDurationSeconds && (
          <div
            style={{ left: `${hoverRatio * 100}%` }}
            className="pointer-events-none absolute top-0 bottom-0 -translate-x-1/2 flex flex-col items-center z-30"
          >
            <div className="px-1.5 py-0.5 rounded bg-slate-900 text-slate-100 text-[8px] font-mono border border-slate-700 shadow-md">
              {formatTimeMMSS(Math.round(hoverRatio * totalDurationSeconds))}
            </div>
            <div className="w-px flex-1 bg-white/50 border-r border-dashed border-white/60" />
          </div>
        )}
      </div>

      {/* Bottom Timeline Graduations */}
      <div className="mt-1 flex items-center justify-between px-1 text-[9px] font-mono text-slate-400 dark:text-slate-500">
        <span>00:00</span>
        <span>25%</span>
        <span>50%</span>
        <span>75%</span>
        <span>
          {totalDurationSeconds
            ? formatTimeMMSS(totalDurationSeconds)
            : isStudio
            ? isLive
              ? 'STREAMING ◄◄'
              : '85% HEAD'
            : '100%'}
        </span>
      </div>
    </div>
  );
};
