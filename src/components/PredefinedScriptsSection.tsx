import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Copy,
  Play,
  Search,
  SlidersHorizontal,
  Terminal,
  X,
} from 'lucide-react';
import { PredefinedTermuxScript, TermuxScriptCategory } from '../types';
import { useAudioSync } from '../context/AudioSyncContext';
import { TERMUX_CATEGORY_LABELS } from '../data/seedData';
import { tr } from '../utils/i18n';

export const PredefinedScriptsSection: React.FC = () => {
  const {
    appLanguage,
    predefinedScripts,
    executePredefinedScript,
    executionHistory,
    showToast,
  } = useAudioSync();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    TermuxScriptCategory | 'ALL'
  >('ALL');
  const [argModalScript, setArgModalScript] =
    useState<PredefinedTermuxScript | null>(null);
  const [argValues, setArgValues] = useState<Record<string, string>>({});
  const [previewScript, setPreviewScript] = useState<{
    title: string;
    code: string;
  } | null>(null);

  const categories = Object.keys(
    TERMUX_CATEGORY_LABELS
  ) as TermuxScriptCategory[];

  const filteredScripts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return predefinedScripts.filter((s) => {
      const catMatch =
        selectedCategory === 'ALL' || s.category === selectedCategory;
      const textMatch =
        !q ||
        s.titleFr.toLowerCase().includes(q) ||
        s.titleEn.toLowerCase().includes(q) ||
        s.descriptionFr.toLowerCase().includes(q) ||
        s.descriptionEn.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [predefinedScripts, query, selectedCategory]);

  const openConfigModal = (script: PredefinedTermuxScript) => {
    const initial: Record<string, string> = {};
    script.arguments.forEach((a) => {
      initial[a.key] = a.defaultValue;
    });
    setArgValues(initial);
    setArgModalScript(script);
  };

  const openCodePreview = (script: PredefinedTermuxScript) => {
    const defaults: Record<string, string> = {};
    script.arguments.forEach((a) => {
      defaults[a.key] = a.defaultValue;
    });
    setPreviewScript({
      title: tr(appLanguage, script.titleFr, script.titleEn),
      code: script.templateScript(defaults),
    });
  };

  return (
    <div className="space-y-4">
      {/* Search & Category Filters */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr(
              appLanguage,
              'Rechercher un script Termux (rclone, ffmpeg, IA22, Z_GHOST)...',
              'Search Termux scripts (rclone, ffmpeg, IA22, Z_GHOST)...'
            )}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition whitespace-nowrap ${
              selectedCategory === 'ALL'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {tr(appLanguage, 'Tous', 'All')} ({predefinedScripts.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {tr(
                appLanguage,
                TERMUX_CATEGORY_LABELS[cat].fr,
                TERMUX_CATEGORY_LABELS[cat].en
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Scripts List */}
      <div className="grid grid-cols-1 gap-3">
        {filteredScripts.map((script) => (
          <div
            key={script.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {tr(appLanguage, script.titleFr, script.titleEn)}
                  </h4>
                  <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-700 dark:text-cyan-300">
                    {tr(
                      appLanguage,
                      TERMUX_CATEGORY_LABELS[script.category].fr,
                      TERMUX_CATEGORY_LABELS[script.category].en
                    )}
                  </span>
                  {script.requiresApiPlugin && (
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                      Termux:API
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {tr(appLanguage, script.descriptionFr, script.descriptionEn)}
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {script.arguments.length > 0 && (
                <button
                  type="button"
                  onClick={() => openConfigModal(script)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  {tr(appLanguage, 'Configurer', 'Configure')} ({script.arguments.length})
                </button>
              )}

              <button
                type="button"
                onClick={() => openCodePreview(script)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Code2 className="h-3.5 w-3.5" />
                {tr(appLanguage, 'Code Bash', 'Bash Source')}
              </button>

              <button
                type="button"
                onClick={() =>
                  executePredefinedScript(
                    script,
                    {},
                    script.defaultRunInBackground
                  )
                }
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5" />
                {tr(appLanguage, 'Exécuter Intent', 'Run Intent')}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Execution History */}
      {executionHistory.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h4 className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Terminal className="h-4 w-4 text-emerald-500" />
            {tr(appLanguage, 'Exécutions Récentes', 'Recent Executions')}
          </h4>
          <div className="space-y-2">
            {executionHistory.slice(0, 5).map((item, idx) => (
              <div
                key={`${item.timestamp}_${idx}`}
                className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span className="truncate">{item.scriptTitle}</span>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                    {item.commandDispatched}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {new Date(item.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Arguments Modal */}
      {argModalScript && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {tr(
                  appLanguage,
                  argModalScript.titleFr,
                  argModalScript.titleEn
                )}
              </h4>
              <button
                type="button"
                onClick={() => setArgModalScript(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {argModalScript.arguments.map((arg) => (
                <div key={arg.key}>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {tr(appLanguage, arg.labelFr, arg.labelEn)}
                  </label>
                  <p className="text-[11px] text-slate-500">
                    {tr(appLanguage, arg.descriptionFr, arg.descriptionEn)}
                  </p>
                  {arg.options && arg.options.length > 0 ? (
                    <select
                      value={argValues[arg.key] ?? arg.defaultValue}
                      onChange={(e) =>
                        setArgValues((prev) => ({
                          ...prev,
                          [arg.key]: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      {arg.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={arg.isSecret ? 'password' : 'text'}
                      value={argValues[arg.key] ?? arg.defaultValue}
                      onChange={(e) =>
                        setArgValues((prev) => ({
                          ...prev,
                          [arg.key]: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPreviewScript({
                    title: tr(
                      appLanguage,
                      argModalScript.titleFr,
                      argModalScript.titleEn
                    ),
                    code: argModalScript.templateScript(argValues),
                  });
                  setArgModalScript(null);
                }}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {tr(appLanguage, 'Aperçu Bash', 'Preview Bash')}
              </button>
              <button
                type="button"
                onClick={() => {
                  executePredefinedScript(
                    argModalScript,
                    argValues,
                    argModalScript.defaultRunInBackground
                  );
                  setArgModalScript(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
              >
                <Play className="h-3.5 w-3.5" />
                {tr(appLanguage, 'Exécuter', 'Run')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bash Source Modal */}
      {previewScript && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-cyan-400">
                {previewScript.title}
              </h4>
              <button
                type="button"
                onClick={() => setPreviewScript(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <pre className="mt-3 flex-1 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-sky-300">
              {previewScript.code}
            </pre>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(previewScript.code);
                  showToast(
                    tr(appLanguage, 'Code Bash copié !', 'Bash script copied!'),
                    'success'
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
              >
                <Copy className="h-3.5 w-3.5" />
                {tr(appLanguage, 'Copier le script', 'Copy Script')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
