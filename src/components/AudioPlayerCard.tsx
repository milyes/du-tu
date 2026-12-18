import React, { useMemo, useState } from 'react';
import {
  Brain,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  FileText,
  Gauge,
  Pause,
  Play,
  Share2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { AudioRecording } from '../types';
import { useAudioSync } from '../context/AudioSyncContext';
import { formatTimeMMSS, tr } from '../utils/i18n';
import { AudioWaveformVisualizer } from './AudioWaveformVisualizer';
import { RecordingDetailDialog } from './RecordingDetailDialog';

interface AudioPlayerCardProps {
  recording: AudioRecording;
  isSelected?: boolean;
  onToggleSelect?: () => void;
  onAiAnalyzeClick?: () => void;
}

export const AudioPlayerCard: React.FC<AudioPlayerCardProps> = ({
  recording,
  isSelected = false,
  onToggleSelect,
  onAiAnalyzeClick,
}) => {
  const {
    appLanguage,
    playerState,
    togglePlayPause,
    seekTo,
    setPlaybackSpeed,
    runRcloneSync,
    uploadAudioFileToGoogleDrive,
    deleteRecording,
    shareRecordingFile,
  } = useAudioSync();

  const [showExpanded, setShowExpanded] = useState(false);
  const [showDetailDialog, setShowDetailDialog] = useState(false);

  const isCurrent = playerState.playingRecordingId === recording.id;
  const isPlaying = isCurrent && playerState.isPlaying;
  const currentPos = isCurrent ? playerState.currentPositionSeconds : 0;
  const progressRatio =
    recording.durationSeconds > 0
      ? currentPos / recording.durationSeconds
      : 0;

  const amplitudes = useMemo(
    () =>
      recording.waveformData
        .split(',')
        .map((n) => parseInt(n.trim(), 10))
        .filter((n) => !Number.isNaN(n)),
    [recording.waveformData]
  );

  const cycleSpeed = () => {
    const next =
      playerState.playbackSpeed === 1.0
        ? 1.25
        : playerState.playbackSpeed === 1.25
        ? 1.5
        : playerState.playbackSpeed === 1.5
        ? 2.0
        : 1.0;
    setPlaybackSpeed(next);
  };

  const statusBadge = (() => {
    switch (recording.syncStatus) {
      case 'CLOUD_SYNCED':
        return {
          label: 'GOOGLE DRIVE SYNCED',
          cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
        };
      case 'SYNCING':
        return {
          label: 'SYNC EN COURS...',
          cls: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30',
        };
      case 'SYNC_FAILED':
      case 'ERROR':
        return {
          label: 'ERREUR JETON',
          cls: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
        };
      default:
        return {
          label: 'Z-CORE LOCAL',
          cls: 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700',
        };
    }
  })();

  return (
    <>
      {showDetailDialog && (
        <RecordingDetailDialog
          recording={recording}
          onClose={() => setShowDetailDialog(false)}
        />
      )}

      <div
        className={`rounded-2xl border p-4 transition ${
          isSelected
            ? 'border-cyan-500 bg-cyan-500/5 dark:bg-cyan-500/10'
            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            {onToggleSelect && (
              <input
                type="checkbox"
                checked={isSelected}
                onChange={onToggleSelect}
                aria-label={`Select ${recording.title}`}
                className="mt-1 h-4 w-4 rounded border-slate-400 accent-cyan-500"
              />
            )}
            <div className="min-w-0 flex-1">
              <h4 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                {recording.title}
              </h4>
              <p className="truncate font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {recording.fileName} • {recording.fileSizeMb} MB
              </p>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-bold tracking-wide whitespace-nowrap ${statusBadge.cls}`}
          >
            {statusBadge.label}
          </span>
        </div>

        {/* Waveform with Autoscroll Show */}
        <div className="mt-3">
          <AudioWaveformVisualizer
            mode="playback"
            amplitudes={amplitudes}
            progressRatio={progressRatio}
            showFixedPlayhead={isPlaying || progressRatio > 0}
            showAutoScrollBadge={isPlaying}
            currentTimeSeconds={currentPos}
            totalDurationSeconds={recording.durationSeconds}
            label={isCurrent && isPlaying ? "PLAYING" : undefined}
            onSeekRatio={(ratio) =>
              seekTo(Math.round(ratio * recording.durationSeconds), recording)
            }
          />
        </div>

        {/* Seek slider */}
        <div className="mt-2.5 flex items-center gap-2.5">
          <span className="font-mono text-xs font-medium text-cyan-600 dark:text-cyan-400 tabular-nums">
            {formatTimeMMSS(currentPos)}
          </span>
          <input
            type="range"
            min={0}
            max={Math.max(1, recording.durationSeconds)}
            value={currentPos}
            onChange={(e) => seekTo(Number(e.target.value), recording)}
            className="h-1.5 flex-1 accent-cyan-500"
          />
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formatTimeMMSS(recording.durationSeconds)}
          </span>
        </div>

        {/* Controls */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => togglePlayPause(recording)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-500 text-slate-950 shadow-sm hover:bg-cyan-400"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5 ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={cycleSpeed}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
              title="Playback Speed"
            >
              <Gauge className="h-3.5 w-3.5 text-cyan-500" />
              {playerState.playbackSpeed}x
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => runRcloneSync(recording)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              title={tr(appLanguage, 'Synchroniser avec rclone', 'Sync with rclone')}
            >
              <CloudUpload className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => uploadAudioFileToGoogleDrive(recording)}
              className="rounded-lg bg-blue-500/10 p-2 text-blue-600 hover:bg-blue-500/20 dark:text-blue-400"
              title={tr(
                appLanguage,
                'Téléverser sur Google Drive',
                'Upload to Google Drive'
              )}
            >
              <UploadCloud className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowDetailDialog(true)}
              className="rounded-lg p-2 text-cyan-600 hover:bg-cyan-500/10 dark:text-cyan-400"
              title={tr(
                appLanguage,
                'Vue Transcription Gemini IA',
                'Gemini AI Transcription View'
              )}
            >
              <FileText className="h-4 w-4" />
            </button>
            {onAiAnalyzeClick && (
              <button
                type="button"
                onClick={onAiAnalyzeClick}
                className="rounded-lg p-2 text-sky-600 hover:bg-sky-500/10 dark:text-sky-400"
                title={tr(appLanguage, 'Analyse Gemini AI', 'Gemini AI Analysis')}
              >
                <Brain className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => shareRecordingFile(recording)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              title={tr(appLanguage, 'Partager', 'Share')}
            >
              <Share2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowExpanded((v) => !v)}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              title={tr(appLanguage, 'Détails', 'Details')}
            >
              {showExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Expanded metadata */}
        {showExpanded && (
          <div className="mt-3 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
            <div>
              <span className="font-bold text-cyan-600 dark:text-cyan-400">
                FLUX:{' '}
              </span>
              <span className="text-slate-700 dark:text-slate-300">
                {recording.sourceStream}
              </span>
            </div>
            <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              LOCAL: {recording.localPath}
            </div>
            <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              CLOUD: {recording.cloudPath}
            </div>
            {recording.transcription && (
              <div>
                <div className="font-bold text-slate-700 dark:text-slate-200">
                  {tr(appLanguage, 'Transcription / Notes :', 'Transcription / Notes:')}
                </div>
                <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                  {recording.transcription}
                </p>
              </div>
            )}
            {recording.aiSummary && (
              <div>
                <div className="font-bold text-sky-600 dark:text-sky-400">
                  {tr(appLanguage, 'Synthèse Gemini IA :', 'Gemini AI Summary:')}
                </div>
                <p className="mt-0.5 whitespace-pre-wrap text-slate-600 dark:text-slate-300">
                  {recording.aiSummary}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowDetailDialog(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/15 px-3 py-1.5 font-semibold text-cyan-700 hover:bg-cyan-500/25 dark:text-cyan-300"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {tr(
                    appLanguage,
                    'Ouvrir Transcription Gemini IA',
                    'Open Gemini AI Transcription'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => uploadAudioFileToGoogleDrive(recording)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-500"
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  {tr(appLanguage, 'Téléverser Drive', 'Upload Drive')}
                </button>
              </div>
              <button
                type="button"
                onClick={() => deleteRecording(recording.id)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {tr(appLanguage, 'Supprimer', 'Delete')}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
