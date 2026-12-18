import React, { useState } from 'react';
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  FileAudio,
  FileText,
  ListChecks,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { NetsecureProLicenseCard } from '../components/NetsecureProLicenseCard';
import { formatTimeMMSS, tr } from '../utils/i18n';

export const AiStudioScreen: React.FC = () => {
  const {
    appLanguage,
    recordings,
    isAiAnalyzing,
    aiAnalysisResult,
    aiError,
    analyzeRecordingWithAi,
  } = useAudioSync();

  const [selectedId, setSelectedId] = useState<number>(() => recordings[0]?.id ?? 0);
  const [customPrompt, setCustomPrompt] = useState('');

  const selectedRecording =
    recordings.find((r) => r.id === selectedId) || recordings[0] || null;

  const handleAnalyze = async () => {
    if (!selectedRecording) return;
    await analyzeRecordingWithAi(selectedRecording, customPrompt);
  };

  return (
    <div className="space-y-6">
      <NetsecureProLicenseCard />

      {/* Analyzer Control Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-500">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white">
              {tr(
                appLanguage,
                'Studio d’Analyse Audio Gemini IA',
                'Gemini AI Audio Analysis Studio'
              )}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tr(
                appLanguage,
                'Transcription nettoyée, synthèse exécutive et extraction de points d’action côté serveur',
                'Server-side cleaned transcription, executive summary & action points extraction'
              )}
            </p>
          </div>
        </div>

        {recordings.length === 0 ? (
          <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
            {tr(
              appLanguage,
              'Enregistrez un mémo vocal dans le Studio avant de lancer une analyse IA.',
              'Record a voice memo in the Studio before running AI analysis.'
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                {tr(appLanguage, 'Enregistrement à analyser', 'Recording to analyze')}
              </label>
              <select
                value={selectedRecording?.id ?? ''}
                onChange={(e) => setSelectedId(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-slate-100"
              >
                {recordings.map((rec) => (
                  <option key={rec.id} value={rec.id}>
                    {rec.title} ({rec.fileName} • {formatTimeMMSS(rec.durationSeconds)})
                  </option>
                ))}
              </select>
            </div>

            {selectedRecording && (
              <div className="flex flex-wrap items-center gap-3 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs text-slate-600 dark:text-slate-300">
                <FileAudio className="w-4 h-4 text-indigo-500 shrink-0" />
                <span className="font-mono">{selectedRecording.fileName}</span>
                <span>• {selectedRecording.fileSizeMb} MB</span>
                <span>• {selectedRecording.sourceStream}</span>
                {selectedRecording.hasLocalBlob && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold">
                    {tr(appLanguage, 'Audio binaire multimodal prêt', 'Multimodal audio ready')}
                  </span>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                {tr(
                  appLanguage,
                  'Instructions personnalisées (optionnel)',
                  'Custom instructions (optional)'
                )}
              </label>
              <textarea
                rows={3}
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder={tr(
                  appLanguage,
                  'Ex: Extrais les numéros de série, actions prioritaires et synthétise en 3 points...',
                  'Ex: Extract serial numbers, priority tasks and summarize in 3 bullets...'
                )}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={!selectedRecording || isAiAnalyzing}
                onClick={handleAnalyze}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap"
              >
                {isAiAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {tr(appLanguage, 'Analyse Gemini en cours...', 'Gemini analyzing...')}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    {tr(appLanguage, 'Générer Synthèse IA', 'Generate AI Synthesis')}
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Error Banner */}
      {aiError && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 flex items-start gap-3 text-xs text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">
              {tr(appLanguage, 'Erreur du service Gemini IA', 'Gemini AI Service Error')}
            </div>
            <p className="mt-0.5">{aiError}</p>
          </div>
        </div>
      )}

      {/* Structured AI Output */}
      {(aiAnalysisResult || selectedRecording?.aiSummary) && (
        <div className="grid grid-cols-1 gap-4">
          <div className="rounded-2xl border border-indigo-500/30 bg-white dark:bg-slate-900 p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Sparkles className="w-4 h-4" />
              {tr(appLanguage, 'Synthèse Exécutive', 'Executive Summary')}
            </div>
            <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
              {aiAnalysisResult?.summary || selectedRecording?.aiSummary}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <FileText className="w-4 h-4" />
              {tr(appLanguage, 'Transcription Nettoyée', 'Cleaned Transcription')}
            </div>
            <p className="text-xs font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
              {aiAnalysisResult?.transcription ||
                selectedRecording?.transcription ||
                tr(appLanguage, 'Aucune transcription disponible.', 'No transcription available.')}
            </p>
          </div>

          {aiAnalysisResult && aiAnalysisResult.keyPoints.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                <ListChecks className="w-4 h-4" />
                {tr(appLanguage, 'Points Clés & Actions', 'Key Points & Actions')}
              </div>
              <ul className="space-y-2">
                {aiAnalysisResult.keyPoints.map((pt, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
