import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FileCode2,
  Layers,
  Mic,
  Play,
  Plus,
  Radio,
  Search,
  Star,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { PredefinedScriptsSection } from '../components/PredefinedScriptsSection';
import { IA22SessionCard } from '../components/IA22SessionCard';
import { CommandMacro } from '../types';
import { tr } from '../utils/i18n';

type MacroSubTab = 'PREDEFINED' | 'IA22' | 'SHELL_MACROS';

const MACRO_CATEGORIES = ['ALL', 'RCLONE', 'TERMUX', 'ADB', 'Z_GHOST', 'IA22', 'CUSTOM'];

const EMPTY_MACRO: Omit<CommandMacro, 'id'> = {
  name: '',
  category: 'CUSTOM',
  commandText: '',
  description: '',
  isFavorite: false,
};

export const TermuxMacroScreen: React.FC = () => {
  const {
    appLanguage,
    setTab,
    macros,
    addMacro,
    updateMacro,
    deleteMacro,
    toggleFavoriteMacro,
    executeMacro,
    executeCustomTermuxCommand,
    showToast,
  } = useAudioSync();

  const [subTab, setSubTab] = useState<MacroSubTab>('PREDEFINED');
  const [shellInput, setShellInput] = useState('rclone lsd gdrive:');
  const [macroSearch, setMacroSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('ALL');
  const [editingMacro, setEditingMacro] = useState<
    (Omit<CommandMacro, 'id'> & { id?: number }) | null
  >(null);

  const filteredMacros = useMemo(() => {
    const q = macroSearch.trim().toLowerCase();
    return macros.filter((m) => {
      const catOk = selectedCat === 'ALL' || m.category === selectedCat;
      const textOk =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.commandText.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [macroSearch, macros, selectedCat]);

  const ia22Macros = useMemo(
    () => macros.filter((m) => m.category === 'IA22' || m.category === 'Z_GHOST'),
    [macros]
  );

  const handleSaveMacro = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMacro) return;
    if (editingMacro.id) {
      updateMacro(editingMacro as CommandMacro);
    } else {
      addMacro(editingMacro);
    }
    setEditingMacro(null);
  };

  const handleCopyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      showToast(tr(appLanguage, 'Commande copiée !', 'Command copied!'), 'success');
    } catch {
      showToast(tr(appLanguage, 'Copie impossible.', 'Copy failed.'), 'warning');
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-Tabs Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('PREDEFINED')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              subTab === 'PREDEFINED'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" />
            {tr(appLanguage, 'Scripts Prédéfinis (15)', 'Predefined Scripts (15)')}
          </button>

          <button
            type="button"
            onClick={() => setSubTab('IA22')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              subTab === 'IA22'
                ? 'bg-cyan-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Radio className="w-4 h-4" />
            {tr(appLanguage, 'IA22 & Windows S24', 'IA22 & Windows S24')}
          </button>

          <button
            type="button"
            onClick={() => setSubTab('SHELL_MACROS')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              subTab === 'SHELL_MACROS'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Terminal className="w-4 h-4" />
            {tr(appLanguage, 'Macros & Console Shell', 'Macros & Shell Console')} (
            {macros.length})
          </button>
        </div>
      </div>

      {subTab === 'PREDEFINED' && <PredefinedScriptsSection />}

      {subTab === 'IA22' && (
        <div className="space-y-5">
          <IA22SessionCard />

          {/* AI23N IA22 Vision Standalone Link */}
          <div className="rounded-2xl border border-emerald-500/35 bg-slate-900 p-5 text-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Eye className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-white">AI23N // IA22 VISION</h4>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold">
                    SUBNET 192.168.2.X
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {tr(
                    appLanguage,
                    'Caméra autonome, scan IP local 192.168.2.x, reconnaissance faciale 16 points et export binaire .BIN.',
                    'Autonomous camera, local 192.168.2.x IP scan, 16-point facial recognition & .BIN binary export.'
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="/assets/aistudio/ai23n-ia22-vision__1__1be965c9.html"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                <span>HTML5 Standalone</span>
              </a>
              <button
                type="button"
                onClick={() => setTab('IA22_VISION')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{tr(appLanguage, 'Ouvrir Vision IA22', 'Open IA22 Vision')}</span>
              </button>
            </div>
          </div>

          {/* IA22 BIN_LANCER Standalone Link */}
          <div className="rounded-2xl border border-cyan-500/35 bg-slate-900 p-5 text-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <FileCode2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-bold text-white">IA22 — BIN_LANCER.HTML</h4>
                  <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-mono font-bold">
                    0 AUTO · 1 CLIC = 1 ACTION
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {tr(
                    appLanguage,
                    'Lanceur manuel d’exécutables/slots IA22, export script shell & config JSON, et assistant Gemini intégré (/api/ai/ask).',
                    'Manual IA22 executable/slot launcher, shell script & JSON config export, and built-in Gemini assistant (/api/ai/ask).'
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="/assets/aistudio/BIN_LANCER__1__a2c99ff2.HTML"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                <span>HTML5 Standalone</span>
              </a>
              <button
                type="button"
                onClick={() => setTab('BIN_LANCER')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors"
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>{tr(appLanguage, 'Ouvrir BIN_LANCER', 'Open BIN_LANCER')}</span>
              </button>
            </div>
          </div>

          {/* IA22 Logic Core Audio Recorder Standalone Link */}
          <div className="rounded-2xl border border-cyan-500/35 bg-slate-900 p-5 text-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Mic className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-bold text-white">IA22 LOGIC CORE (RECO)</h4>
                  <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-mono font-bold">
                    SM-S921W • MONTREAL-ST-LEONARD
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {tr(
                    appLanguage,
                    'Console audio cyber .IA22_TUNNEL (ID: MIZ-0009-0007-7571-3178), oscilloscope WebAudio et capture .WAV directe.',
                    'Cyber audio console .IA22_TUNNEL (ID: MIZ-0009-0007-7571-3178), WebAudio oscilloscope & direct .WAV capture.'
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="/assets/aistudio/reco_74667a6e.html"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                <span>HTML5 Standalone</span>
              </a>
              <button
                type="button"
                onClick={() => setTab('VOICE_RECORDER')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>{tr(appLanguage, 'Ouvrir Studio Micro', 'Open Mic Studio')}</span>
              </button>
            </div>
          </div>
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {tr(
                appLanguage,
                'Macros IA22 & Z_GHOST Associées',
                'Linked IA22 & Z_GHOST Macros'
              )}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ia22Macros.map((macro) => (
                <div
                  key={macro.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 text-[10px] font-bold">
                        {macro.category}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                        {macro.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => executeMacro(macro)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {tr(appLanguage, 'Exécuter', 'Run')}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500">{macro.description}</p>
                  <div className="p-2.5 rounded-xl bg-slate-950 text-emerald-400 font-mono text-[11px] break-all">
                    {macro.commandText}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'SHELL_MACROS' && (
        <div className="space-y-5">
          {/* Ad-hoc Shell Command Runner */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 text-slate-100 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                <Terminal className="w-4 h-4" />
                <span>
                  {tr(
                    appLanguage,
                    'Console Shell Termux / ADB / Rclone',
                    'Termux / ADB / Rclone Shell Console'
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditingMacro({
                    ...EMPTY_MACRO,
                    name: 'Nouvelle Macro Shell',
                    commandText: shellInput,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                {tr(appLanguage, 'Sauver en Macro', 'Save as Macro')}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={shellInput}
                onChange={(e) => setShellInput(e.target.value)}
                placeholder="pkg update && rclone lsd gdrive:"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-800 bg-slate-900 font-mono text-xs text-emerald-300"
              />
              <button
                type="button"
                onClick={() => executeCustomTermuxCommand(shellInput, 'Shell Direct')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                {tr(appLanguage, 'Exécuter', 'Run Command')}
              </button>
            </div>
          </div>

          {/* Filter & Add Macro Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {MACRO_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCat(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    selectedCat === cat
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={macroSearch}
                  onChange={(e) => setMacroSearch(e.target.value)}
                  placeholder={tr(appLanguage, 'Filtrer macros...', 'Filter macros...')}
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => setEditingMacro({ ...EMPTY_MACRO })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                {tr(appLanguage, 'Nouvelle Macro', 'New Macro')}
              </button>
            </div>
          </div>

          {/* Macro Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredMacros.map((macro) => (
              <div
                key={macro.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold">
                      {macro.category}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                      {macro.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleFavoriteMacro(macro.id)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          macro.isFavorite
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-400'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingMacro(macro)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMacro(macro.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {macro.description}
                </p>

                <div className="p-2.5 rounded-xl bg-slate-950 font-mono text-[11px] text-emerald-300 break-all">
                  {macro.commandText}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyCommand(macro.commandText)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {tr(appLanguage, 'Copier', 'Copy')}
                  </button>
                  <button
                    type="button"
                    onClick={() => executeMacro(macro)}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {tr(appLanguage, 'Exécuter', 'Run')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Macro CRUD Modal */}
      {editingMacro && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveMacro}
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingMacro.id
                  ? tr(appLanguage, 'Modifier Macro', 'Edit Macro')
                  : tr(appLanguage, 'Créer une Macro', 'Create Macro')}
              </h3>
              <button
                type="button"
                onClick={() => setEditingMacro(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">
                    {tr(appLanguage, 'Nom', 'Name')} *
                  </label>
                  <input
                    required
                    type="text"
                    value={editingMacro.name}
                    onChange={(e) =>
                      setEditingMacro({ ...editingMacro, name: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">
                    {tr(appLanguage, 'Catégorie', 'Category')}
                  </label>
                  <select
                    value={editingMacro.category}
                    onChange={(e) =>
                      setEditingMacro({ ...editingMacro, category: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                  >
                    {MACRO_CATEGORIES.filter((c) => c !== 'ALL').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-500 mb-1">
                  {tr(appLanguage, 'Commande Shell', 'Shell Command')} *
                </label>
                <textarea
                  required
                  rows={3}
                  value={editingMacro.commandText}
                  onChange={(e) =>
                    setEditingMacro({ ...editingMacro, commandText: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-500 mb-1">
                  {tr(appLanguage, 'Description', 'Description')}
                </label>
                <input
                  type="text"
                  value={editingMacro.description}
                  onChange={(e) =>
                    setEditingMacro({ ...editingMacro, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingMacro(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                {tr(appLanguage, 'Annuler', 'Cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
              >
                {tr(appLanguage, 'Enregistrer', 'Save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
