import React from 'react';
import {
  CheckCircle2,
  ClipboardCopy,
  Download,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  X,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { tr } from '../utils/i18n';

interface PlayStoreListingDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PlayStoreListingDialog: React.FC<PlayStoreListingDialogProps> = ({
  isOpen,
  onClose,
}) => {
  const { appLanguage, showToast } = useAudioSync();

  if (!isOpen) return null;

  const listingText = tr(
    appLanguage,
    `Audio Sync Hub (Z-CORE Edition)
Package: com.aistudio.audiosynchub.dbcdca
Catégorie: Productivité & Outils Audio Cloud
Description: Enregistreur vocal haute fidélité avec détection de silence (VAD), synchronisation automatisée Rclone & Google Drive, annuaire de contacts avec import CSV Google, console de macros Termux / ADB (IA22 S24), lecteur Live HLS et analyse intelligente Gemini AI.`,
    `Audio Sync Hub (Z-CORE Edition)
Package: com.aistudio.audiosynchub.dbcdca
Category: Productivity & Cloud Audio Utilities
Description: High-fidelity voice recorder with 5s silence VAD, automated Rclone & Google Drive synchronization, contacts directory with Google CSV import, Termux / ADB (IA22 S24) macro console, Live HLS player, and Gemini AI audio analysis.`
  );

  const handleCopyListing = async () => {
    try {
      await navigator.clipboard.writeText(listingText);
      showToast(
        tr(
          appLanguage,
          'Fiche Play Store copiée !',
          'Play Store listing copied!'
        ),
        'success'
      );
    } catch {
      showToast(tr(appLanguage, 'Copie impossible.', 'Copy failed.'), 'warning');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-500">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {tr(
                  appLanguage,
                  'Fiche Google Play Store — Audio Sync Hub',
                  'Google Play Store Listing — Audio Sync Hub'
                )}
              </h2>
              <p className="text-xs text-slate-500 font-mono">
                com.aistudio.audiosynchub.dbcdca • v1.0.4-ZCORE
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* App Header Preview */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 via-cyan-600 to-emerald-500 flex items-center justify-center text-white font-black text-xl shadow-md">
                ASH
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Audio Sync Hub
                  </h3>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold">
                    PEGI 3 / Everyone
                  </span>
                </div>
                <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                  NetSecurePro • Z-CORE Systems (Montreal QC)
                </p>
                <div className="flex items-center gap-4 mt-1.5 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-500">
                    4.9 <Star className="w-3.5 h-3.5 fill-amber-500" />
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Download className="w-3.5 h-3.5" /> 10K+
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-500">
                    <ShieldCheck className="w-3.5 h-3.5" /> Play Protect
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyListing}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <ClipboardCopy className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Copier la fiche', 'Copy Listing')}
            </button>
          </div>

          {/* Feature Highlights */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {tr(appLanguage, 'Fonctionnalités Clés Publiées', 'Published Key Features')}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                {
                  fr: 'Studio Vocal 48kHz + Détection Silence (VAD)',
                  en: '48kHz Voice Studio + Silence Detection (VAD)',
                },
                {
                  fr: 'Moteur Rclone & Google Drive Automatisé',
                  en: 'Automated Rclone & Google Drive Engine',
                },
                {
                  fr: 'Analyse & Transcription IA Gemini',
                  en: 'Gemini AI Analysis & Transcription',
                },
                {
                  fr: 'Console Termux API, Macros & Tunnel IA22',
                  en: 'Termux API Console, Macros & IA22 Tunnel',
                },
                {
                  fr: 'Annuaire Contacts & Import CSV Google',
                  en: 'Contacts Directory & Google CSV Import',
                },
                {
                  fr: 'Lecteur Live HLS & Flux Z-CORE',
                  en: 'Live HLS Player & Z-CORE Streams',
                },
              ].map((feat) => (
                <div
                  key={feat.en}
                  className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{tr(appLanguage, feat.fr, feat.en)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Data Safety Summary */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-indigo-500/5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-indigo-400">
              <Sparkles className="w-4 h-4" />
              {tr(appLanguage, 'Sécurité des Données & Permissions', 'Data Safety & Permissions')}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {tr(
                appLanguage,
                'RECORD_AUDIO, CAMERA, READ_CONTACTS et stockage local sont utilisés exclusivement sur action explicite de l’utilisateur. Aucun partage tiers sans synchronisation Rclone ou Google Drive configurée.',
                'RECORD_AUDIO, CAMERA, READ_CONTACTS and local storage are used exclusively on explicit user action. No third-party sharing outside configured Rclone or Google Drive sync.'
              )}
            </p>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
          >
            {tr(appLanguage, 'Fermer', 'Close')}
          </button>
        </div>
      </div>
    </div>
  );
};
