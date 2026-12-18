import React, { useState } from 'react';
import {
  Brain,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCode2,
  Maximize2,
  Minimize2,
  RefreshCw,
  Terminal,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { tr } from '../utils/i18n';

const BIN_LANCER_ASSET_PATH = '/assets/aistudio/BIN_LANCER__1__a2c99ff2.HTML';

export const BinLancerScreen: React.FC = () => {
  const { appLanguage, showToast, setTab } = useAudioSync();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  const handleReload = () => {
    setIframeKey((k) => k + 1);
    showToast(
      tr(appLanguage, 'BIN_LANCER.HTML rechargé.', 'BIN_LANCER.HTML reloaded.'),
      'info'
    );
  };

  const handleDownloadHtml = async () => {
    try {
      const resp = await fetch(BIN_LANCER_ASSET_PATH);
      if (!resp.ok) throw new Error('Fetch failed');
      const htmlText = await resp.text();
      const blob = new Blob([htmlText], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'BIN_LANCER.HTML';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(
        tr(appLanguage, 'BIN_LANCER.HTML téléchargé.', 'BIN_LANCER.HTML downloaded.'),
        'success'
      );
    } catch {
      showToast(
        tr(appLanguage, 'Erreur lors du téléchargement HTML.', 'HTML download failed.'),
        'error'
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Control Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-500 shrink-0">
            <FileCode2 className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                IA22 — BIN_LANCER.HTML
              </h1>
              <span className="px-2 py-0.5 rounded border border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-300 font-mono text-[10px] font-bold">
                0 AUTO · 1 CLIC = 1 ACTION
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3" />
                POST /api/ai/ask
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {tr(
                appLanguage,
                'Lanceur de prompts manuel avec préréglages IA22, bins locaux navigateur, export .sh Termux / JSON et exécution Gemini côté serveur.',
                'Manual prompt launcher with IA22 presets, browser local bins, Termux .sh / JSON export, and server-side Gemini execution.'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReload}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            title={tr(appLanguage, 'Recharger la console', 'Reload console')}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{tr(appLanguage, 'Recharger', 'Reload')}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-cyan-500" />
            <span>HTML</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>{tr(appLanguage, 'Réduire', 'Exit Full')}</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{tr(appLanguage, 'Plein écran', 'Fullscreen')}</span>
              </>
            )}
          </button>

          <a
            href={BIN_LANCER_ASSET_PATH}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{tr(appLanguage, 'Ouvrir Standalone', 'Open Standalone')}</span>
          </a>
        </div>
      </div>

      {/* Embedded Standalone HTML Console */}
      <div
        className={`rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-[#080b0f] transition-all ${
          isFullscreen
            ? 'fixed inset-4 z-50 shadow-2xl flex flex-col h-[calc(100vh-2rem)]'
            : 'h-[780px] shadow-lg'
        }`}
      >
        {isFullscreen && (
          <div className="h-12 px-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-white text-xs shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shrink-0" />
              <span className="font-bold whitespace-nowrap">IA22 — BIN_LANCER.HTML</span>
              <span className="text-slate-400 font-mono text-[11px] truncate hidden sm:inline">
                {BIN_LANCER_ASSET_PATH}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label={tr(appLanguage, 'Quitter le plein écran', 'Exit fullscreen')}
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>
        )}

        <iframe
          key={iframeKey}
          src={BIN_LANCER_ASSET_PATH}
          title="IA22 — BIN_LANCER.HTML"
          className="w-full h-full flex-1 border-0 bg-[#080b0f]"
        />
      </div>

      {/* Quick Context Footer */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="space-y-0.5 text-slate-500 dark:text-slate-400">
          <div>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {tr(appLanguage, 'Fichier local :', 'Local asset:')}{' '}
            </span>
            <code className="font-mono text-cyan-600 dark:text-cyan-400">
              {BIN_LANCER_ASSET_PATH}
            </code>
          </div>
          <div>
            {tr(
              appLanguage,
              'Les blocs prompts sont enregistrés localement dans le navigateur (localStorage).',
              'Prompt bins are stored locally in the browser (localStorage).'
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('AI_STUDIO')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Brain className="w-3.5 h-3.5 text-violet-500" />
            <span>{tr(appLanguage, 'Gemini IA Studio', 'Gemini AI Studio')}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('TERMUX_MACROS')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5 text-cyan-500" />
            <span>{tr(appLanguage, 'Termux & IA22', 'Termux & IA22')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
