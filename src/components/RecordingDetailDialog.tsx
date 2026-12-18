import React, { useMemo, useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  Edit3,
  FileText,
  Info,
  Mic,
  Pause,
  Play,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { AudioRecording } from '../types';
import { useAudioSync } from '../context/AudioSyncContext';
import { formatTimeMMSS, tr } from '../utils/i18n';
import { AudioWaveformVisualizer } from './AudioWaveformVisualizer';

interface RecordingDetailDialogProps {
  recording: AudioRecording;
  onClose: () => void;
}

export const RecordingDetailDialog: React.FC<RecordingDetailDialogProps> = ({
  recording,
  onClose,
}) => {
  const {
    appLanguage,
    recordings,
    playerState,
    togglePlayPause,
    seekTo,
    isAiAnalyzing,
    aiAnalysisResult,
    analyzeRecordingWithAi,
    updateTranscription,
    runRcloneSync,
    shareRecordingFile,
    showToast,
  } = useAudioSync();

  const currentRecording =
    recordings.find((r) => r.id === recording.id) || recording;

  const isCurrent = playerState.playingRecordingId === currentRecording.id;
  const isPlaying = isCurrent && playerState.isPlaying;
  const currentPos = isCurrent ? playerState.currentPositionSeconds : 0;
  const progressRatio =
    currentRecording.durationSeconds > 0
      ? currentPos / currentRecording.durationSeconds
      : 0;

  const [selectedTab, setSelectedTab] = useState<'transcript' | 'summary' | 'metadata'>('transcript');
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(
    currentRecording.transcription || ''
  );

  const amps = useMemo(
    () =>
      currentRecording.waveformData
        .split(',')
        .map((n) => parseInt(n.trim(), 10))
        .filter((n) => !Number.isNaN(n)),
    [currentRecording.waveformData]
  );

  const formattedDate = useMemo(
    () =>
      new Date(currentRecording.timestamp).toLocaleString(
        appLanguage === 'FRENCH' ? 'fr-CA' : 'en-CA',
        { dateStyle: 'medium', timeStyle: 'short' }
      ),
    [currentRecording.timestamp, appLanguage]
  );

  const transcriptText = currentRecording.transcription || '';
  const filteredTranscript = useMemo(() => {
    if (!searchQuery.trim()) return transcriptText;
    const q = searchQuery.toLowerCase();
    return transcriptText
      .split('\n')
      .filter((line) => line.toLowerCase().includes(q))
      .join('\n');
  }, [transcriptText, searchQuery]);

  const summaryText =
    currentRecording.aiSummary ||
    aiAnalysisResult?.summary ||
    tr(
      appLanguage,
      "Cliquez sur 'Actualiser la Synthèse IA' pour lancer l'analyse par Gemini AI.",
      "Click 'Refresh AI Summary' to launch Gemini AI analysis."
    );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-500/15 text-cyan-500">
              <Mic className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {currentRecording.title}
              </h3>
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {currentRecording.fileName} • {formattedDate}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label={tr(appLanguage, 'Fermer', 'Close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mini Player */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
          <AudioWaveformVisualizer
            mode="playback"
            amplitudes={amps}
            progressRatio={progressRatio}
            showFixedPlayhead={isPlaying || progressRatio > 0}
            showAutoScrollBadge={isPlaying}
            currentTimeSeconds={currentPos}
            totalDurationSeconds={currentRecording.durationSeconds}
            label={isPlaying ? "PLAYING" : undefined}
            onSeekRatio={(ratio) =>
              seekTo(
                Math.round(ratio * currentRecording.durationSeconds),
                currentRecording
              )
            }
          />
          <div className="mt-2.5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => togglePlayPause(currentRecording)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cyan-500 text-slate-950 hover:bg-cyan-400"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 ml-0.5" />
              )}
            </button>
            <span className="font-mono text-xs text-cyan-600 dark:text-cyan-400 tabular-nums">
              {formatTimeMMSS(currentPos)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(1, currentRecording.durationSeconds)}
              value={currentPos}
              onChange={(e) =>
                seekTo(Number(e.target.value), currentRecording)
              }
              className="h-1.5 flex-1 accent-cyan-500"
            />
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {formatTimeMMSS(currentRecording.durationSeconds)}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/70">
          <button
            type="button"
            onClick={() => setSelectedTab('transcript')}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
              selectedTab === 'transcript'
                ? 'bg-white text-cyan-600 shadow-xs dark:bg-slate-900 dark:text-cyan-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            {tr(appLanguage, 'Transcription', 'Transcription')}
          </button>
          <button
            type="button"
            onClick={() => setSelectedTab('summary')}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
              selectedTab === 'summary'
                ? 'bg-white text-cyan-600 shadow-xs dark:bg-slate-900 dark:text-cyan-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {tr(appLanguage, 'Synthèse IA', 'AI Summary')}
          </button>
          <button
            type="button"
            onClick={() => setSelectedTab('metadata')}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
              selectedTab === 'metadata'
                ? 'bg-white text-cyan-600 shadow-xs dark:bg-slate-900 dark:text-cyan-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Info className="h-3.5 w-3.5" />
            {tr(appLanguage, 'Fichier', 'File Info')}
          </button>
        </div>

        {/* Body */}
        <div className="mt-4 flex-1 overflow-y-auto">
          {selectedTab === 'transcript' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-600 dark:text-sky-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  Gemini Speech-to-Text
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(transcriptText);
                      showToast(
                        tr(appLanguage, 'Transcription copiée !', 'Transcription copied!'),
                        'success'
                      );
                    }}
                    className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    title={tr(appLanguage, 'Copier', 'Copy')}
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => shareRecordingFile(currentRecording)}
                    className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    title={tr(appLanguage, 'Partager', 'Share')}
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isEditing) {
                        updateTranscription(currentRecording, editedText);
                        setIsEditing(false);
                      } else {
                        setEditedText(transcriptText);
                        setIsEditing(true);
                      }
                    }}
                    className="rounded-lg p-2 text-cyan-600 hover:bg-cyan-500/10 dark:text-cyan-400"
                    title={
                      isEditing
                        ? tr(appLanguage, 'Sauvegarder', 'Save')
                        : tr(appLanguage, 'Éditer', 'Edit')
                    }
                  >
                    {isEditing ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Edit3 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tr(
                    appLanguage,
                    'Filtrer dans la transcription...',
                    'Filter in transcription...'
                  )}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="min-h-[160px] rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                {isEditing ? (
                  <textarea
                    value={editedText}
                    onChange={(e) => setEditedText(e.target.value)}
                    rows={6}
                    className="w-full resize-y rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                ) : transcriptText.trim().length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    {tr(
                      appLanguage,
                      'Aucune transcription disponible pour cet enregistrement.',
                      'No transcription available for this recording.'
                    )}
                  </p>
                ) : (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                    {filteredTranscript ||
                      tr(
                        appLanguage,
                        'Aucun extrait ne correspond à votre recherche.',
                        'No matching excerpt found.'
                      )}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={isAiAnalyzing}
                onClick={() => analyzeRecordingWithAi(currentRecording)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-400 disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {isAiAnalyzing
                  ? tr(
                      appLanguage,
                      'Analyse Gemini IA en cours...',
                      'Gemini AI Analysis in progress...'
                    )
                  : tr(
                      appLanguage,
                      'Regénérer / Analyser avec Gemini IA',
                      'Regenerate / Analyze with Gemini AI'
                    )}
              </button>
            </div>
          )}

          {selectedTab === 'summary' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <h4 className="mb-2 text-sm font-bold text-sky-600 dark:text-sky-400">
                  {tr(
                    appLanguage,
                    'Synthèse Intelligente Z-CORE',
                    'Z-CORE Smart Summary'
                  )}
                </h4>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {summaryText}
                </p>
              </div>
              <button
                type="button"
                disabled={isAiAnalyzing}
                onClick={() => analyzeRecordingWithAi(currentRecording)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-400 disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {isAiAnalyzing
                  ? tr(appLanguage, 'Génération en cours...', 'Generating...')
                  : tr(
                      appLanguage,
                      'Actualiser la Synthèse IA',
                      'Refresh AI Summary'
                    )}
              </button>
            </div>
          )}

          {selectedTab === 'metadata' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                  {tr(appLanguage, 'Propriétés du fichier', 'File Properties')}
                </div>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">{tr(appLanguage, 'Titre', 'Title')}</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100">{currentRecording.title}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">{tr(appLanguage, 'Nom Fichier', 'File Name')}</dt>
                    <dd className="font-mono text-slate-900 dark:text-slate-100">{currentRecording.fileName}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">{tr(appLanguage, 'Taille', 'Size')}</dt>
                    <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{currentRecording.fileSizeMb} MB</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">{tr(appLanguage, 'Durée', 'Duration')}</dt>
                    <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{currentRecording.durationSeconds}s</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">{tr(appLanguage, 'Flux Source', 'Source Stream')}</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100">{currentRecording.sourceStream}</dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                  {tr(appLanguage, 'Stockage & Cloud', 'Storage & Cloud')}
                </div>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">{tr(appLanguage, 'Chemin Local', 'Local Path')}</dt>
                    <dd className="truncate font-mono text-slate-900 dark:text-slate-100">{currentRecording.localPath}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">{tr(appLanguage, 'Google Drive', 'Google Drive')}</dt>
                    <dd className="truncate font-mono text-slate-900 dark:text-slate-100">{currentRecording.cloudPath}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">{tr(appLanguage, 'Statut Synchro', 'Sync Status')}</dt>
                    <dd className="font-bold text-emerald-600 dark:text-emerald-400">{currentRecording.syncStatus}</dd>
                  </div>
                </dl>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => runRcloneSync(currentRecording)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-3 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                >
                  <CloudUpload className="h-4 w-4" />
                  {tr(appLanguage, 'Sync Drive', 'Sync Drive')}
                </button>
                <button
                  type="button"
                  onClick={() => shareRecordingFile(currentRecording)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Share2 className="h-4 w-4" />
                  {tr(appLanguage, 'Partager Fichier', 'Share File')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
