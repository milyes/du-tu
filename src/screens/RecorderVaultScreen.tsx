import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  CloudUpload,
  Mic,
  Pause,
  Play,
  Radio,
  Search,
  SlidersHorizontal,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { AudioPlayerCard } from '../components/AudioPlayerCard';
import { AudioWaveformVisualizer } from '../components/AudioWaveformVisualizer';
import { formatTimerMMSS, tr } from '../utils/i18n';

interface RecorderVaultScreenProps {
  onOpenRealMode: () => void;
}

export const RecorderVaultScreen: React.FC<RecorderVaultScreenProps> = ({
  onOpenRealMode,
}) => {
  const {
    appLanguage,
    recordings,
    searchQuery,
    setSearchQuery,
    selectedRecordingIds,
    isSelectionMode,
    toggleRecordingSelection,
    selectAllRecordings,
    clearSelection,
    batchSyncSelectedRecordings,
    recorderState,
    useForegroundServiceRecording,
    setUseForegroundServiceRecording,
    startRecording,
    togglePauseRecording,
    stopAndSaveRecording,
    discardRecording,
    toggleSilenceDetection,
    realDeviceParameters,
    setTab,
  } = useAudioSync();

  const [customRecName, setCustomRecName] = useState('');
  const [autoScrollPlayhead, setAutoScrollPlayhead] = useState(true);

  const filteredRecordings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return recordings;
    return recordings.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.fileName.toLowerCase().includes(q) ||
        r.sourceStream.toLowerCase().includes(q) ||
        (r.transcription || '').toLowerCase().includes(q)
    );
  }, [recordings, searchQuery]);

  const activeRealCount = Object.values(realDeviceParameters).filter(Boolean).length;
  const totalRealCount = Object.keys(realDeviceParameters).length;

  const handleStart = async () => {
    await startRecording(customRecName);
  };

  const handleStopAndSave = async () => {
    await stopAndSaveRecording(customRecName);
    setCustomRecName('');
  };

  return (
    <div className="space-y-6">
      {/* Live Studio Recorder Card */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                recorderState.isRecording && !recorderState.isPaused
                  ? 'bg-rose-500/20 text-rose-500 animate-pulse'
                  : 'bg-indigo-500/15 text-indigo-500'
              }`}
            >
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {tr(
                  appLanguage,
                  'Studio Vocal & Capture Audio Directe',
                  'Live Voice Studio & Direct Audio Capture'
                )}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {recorderState.isRecording
                  ? recorderState.isAutoPausedDueToSilence
                    ? tr(
                        appLanguage,
                        'En pause auto (Silence > 5s) — reprend dès détection vocale',
                        'Auto-paused (Silence > 5s) — resumes on voice detection'
                      )
                    : recorderState.isPaused
                    ? tr(appLanguage, 'Capture en pause', 'Capture paused')
                    : tr(
                        appLanguage,
                        'Enregistrement actif en direct',
                        'Live recording active'
                      )
                  : tr(
                      appLanguage,
                      'Capture micro navigateur haute fidélité avec VAD & Auto-Sync Rclone',
                      'High-fidelity browser mic capture with VAD & Rclone Auto-Sync'
                    )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenRealMode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-500/20 whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Mode Réel', 'Real Mode')} ({activeRealCount}/{totalRealCount})
            </button>
            <button
              type="button"
              onClick={() => setTab('VOICE_RECORDER')}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {tr(appLanguage, 'Plein Écran Micro', 'Full Mic Studio')}
            </button>
          </div>
        </div>

        {/* Custom Title Input & Timer Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-6">
            <input
              type="text"
              value={customRecName}
              onChange={(e) => setCustomRecName(e.target.value)}
              placeholder={tr(
                appLanguage,
                'Nom personnalisé de la capture (optionnel)...',
                'Custom recording title (optional)...'
              )}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div className="lg:col-span-3 flex items-center justify-between lg:justify-center gap-3 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {tr(appLanguage, 'Durée', 'Timer')}
            </span>
            <span className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
              {formatTimerMMSS(recorderState.durationSeconds)}
            </span>
          </div>

          <div className="lg:col-span-3 flex items-center justify-end gap-2">
            {!recorderState.isRecording ? (
              <button
                type="button"
                onClick={handleStart}
                className="w-full lg:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                <Mic className="w-4 h-4" />
                {tr(appLanguage, 'Démarrer Capture', 'Start Recording')}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={togglePauseRecording}
                  className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0"
                >
                  {recorderState.isPaused ? (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      {tr(appLanguage, 'Reprendre', 'Resume')}
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      {tr(appLanguage, 'Pause', 'Pause')}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleStopAndSave}
                  className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap shrink-0"
                >
                  <Square className="w-3.5 h-3.5" />
                  {tr(appLanguage, 'Sauver', 'Save')}
                </button>
                <button
                  type="button"
                  onClick={discardRecording}
                  className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-500 hover:text-rose-500 hover:border-rose-500/40"
                  title={tr(appLanguage, 'Annuler', 'Discard')}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Live Waveform with Autoscroll Show */}
        <AudioWaveformVisualizer
          mode="live_studio"
          amplitudes={recorderState.liveAmplitudes}
          isLive={recorderState.isRecording && !recorderState.isPaused}
          showFixedPlayhead={autoScrollPlayhead}
          showAutoScrollBadge={true}
          onToggleAutoScroll={() => setAutoScrollPlayhead((prev) => !prev)}
          currentTimeSeconds={recorderState.durationSeconds}
          label="Z-CORE DIRECT CAPTURE"
        />

        {/* Recorder Option Switches */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={autoScrollPlayhead}
                onChange={(e) => setAutoScrollPlayhead(e.target.checked)}
                className="rounded border-slate-400 text-cyan-600 focus:ring-cyan-500"
              />
              <span className={`w-2 h-2 rounded-full ${autoScrollPlayhead ? 'bg-cyan-400 animate-pulse' : 'bg-slate-400'}`} />
              <span className="font-semibold text-cyan-600 dark:text-cyan-400">
                {tr(
                  appLanguage,
                  'Autoscroll Show (Tête Fixe 85%)',
                  'Autoscroll Show (85% Fixed Head)'
                )}
              </span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={recorderState.isSilenceDetectionEnabled}
                onChange={(e) => toggleSilenceDetection(e.target.checked)}
                className="rounded border-slate-400 text-indigo-600 focus:ring-indigo-500"
              />
              <Radio className="w-3.5 h-3.5 text-cyan-500" />
              <span>
                {tr(
                  appLanguage,
                  'Auto-Pause Silence (VAD 5s)',
                  'Silence Auto-Pause (5s VAD)'
                )}
              </span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={useForegroundServiceRecording}
                onChange={(e) => setUseForegroundServiceRecording(e.target.checked)}
                className="rounded border-slate-400 text-indigo-600 focus:ring-indigo-500"
              />
              <span>
                {tr(
                  appLanguage,
                  'Service Arrière-Plan Persistant',
                  'Persistent Background Service'
                )}
              </span>
            </label>
          </div>

          <span className="font-mono text-[11px] text-slate-500">
            {recorderState.micPermissionStatus === 'granted'
              ? tr(appLanguage, 'Micro Matériel : ACTIF', 'Hardware Mic: ACTIVE')
              : recorderState.micPermissionStatus === 'fallback'
              ? tr(appLanguage, 'Mode Studio Virtuel', 'Virtual Studio Mode')
              : tr(appLanguage, 'Prêt à capturer', 'Ready to capture')}
          </span>
        </div>
      </section>

      {/* Vocal Library & Batch Selection Header */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {tr(appLanguage, 'Coffre Audio Local & Cloud', 'Local & Cloud Audio Vault')}{' '}
              <span className="text-slate-500 font-mono text-sm tabular-nums">
                ({filteredRecordings.length})
              </span>
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr(
                  appLanguage,
                  'Rechercher audio, transcription...',
                  'Search audio, transcript...'
                )}
                className="pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 w-60 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {recordings.length > 0 && (
              <button
                type="button"
                onClick={
                  isSelectionMode ? clearSelection : selectAllRecordings
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                {isSelectionMode
                  ? tr(appLanguage, 'Tout désélectionner', 'Deselect All')
                  : tr(appLanguage, 'Tout sélectionner', 'Select All')}
              </button>
            )}
          </div>
        </div>

        {/* Batch Selection Action Bar */}
        {isSelectionMode && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-indigo-500/30 bg-indigo-500/10">
            <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
              {selectedRecordingIds.length}{' '}
              {tr(
                appLanguage,
                'enregistrement(s) sélectionné(s)',
                'recording(s) selected'
              )}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={batchSyncSelectedRecordings}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                {tr(appLanguage, 'Mass-Sync Rclone', 'Batch Rclone Sync')}
              </button>
              <button
                type="button"
                onClick={clearSelection}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {tr(appLanguage, 'Annuler', 'Cancel')}
              </button>
            </div>
          </div>
        )}

        {/* Audio Recording List */}
        {filteredRecordings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-2">
            <Mic className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {tr(
                appLanguage,
                'Aucun enregistrement trouvé',
                'No recordings found'
              )}
            </p>
            <p className="text-xs text-slate-500">
              {tr(
                appLanguage,
                'Démarrez une capture vocale ou ajustez votre recherche.',
                'Start a voice capture or adjust your search query.'
              )}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredRecordings.map((rec) => (
              <AudioPlayerCard
                key={rec.id}
                recording={rec}
                isSelected={selectedRecordingIds.includes(rec.id)}
                onToggleSelect={() => toggleRecordingSelection(rec.id)}
                onAiAnalyzeClick={() => setTab('AI_STUDIO')}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
