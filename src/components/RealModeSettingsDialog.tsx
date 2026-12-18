import {
  CheckCircle2,
  Cpu,
  Eye,
  HardDrive,
  Mic,
  Radio,
  RefreshCw,
  ShieldCheck,
  Terminal,
  UploadCloud,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { RealDeviceParameters } from '../types';
import { tr } from '../utils/i18n';

interface RealModeSettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToVision?: () => void;
}

interface ParameterSpec {
  key: keyof RealDeviceParameters;
  titleFr: string;
  titleEn: string;
  descFr: string;
  descEn: string;
  icon: React.ReactNode;
}

const PARAMETER_SPECS: ParameterSpec[] = [
  {
    key: 'realMicrophoneDirect',
    titleFr: 'Capture Micro Matérielle Directe (WebAudio)',
    titleEn: 'Direct Hardware Microphone Capture (WebAudio)',
    descFr: 'Utilise navigator.mediaDevices.getUserMedia & AnalyserNode temps réel.',
    descEn: 'Uses navigator.mediaDevices.getUserMedia & real-time AnalyserNode.',
    icon: <Mic className="w-4 h-4 text-emerald-500" />,
  },
  {
    key: 'realHardwareDac',
    titleFr: 'Sortie Audio DAC Haute Fidélité',
    titleEn: 'High-Fidelity DAC Audio Output',
    descFr: 'Lecture directe des blobs PCM/WebM depuis IndexedDB avec contrôle vitesse.',
    descEn: 'Direct IndexedDB PCM/WebM blob playback with variable speed control.',
    icon: <Volume2 className="w-4 h-4 text-indigo-500" />,
  },
  {
    key: 'realSilenceVAD',
    titleFr: 'Détection Automatique de Silence (VAD 5s)',
    titleEn: 'Automatic Silence Detection (5s VAD)',
    descFr: 'Met en pause automatiquement après 5s de silence et reprend dès la détection vocale.',
    descEn: 'Auto-pauses after 5s of silence and resumes upon voice detection.',
    icon: <Radio className="w-4 h-4 text-cyan-500" />,
  },
  {
    key: 'realRcloneExecution',
    titleFr: 'Exécution Rclone Live (Sans Dry-Run)',
    titleEn: 'Live Rclone Execution (No Dry-Run)',
    descFr: 'Désactive --dry-run pour les transferts Rclone et écrit les journaux réels.',
    descEn: 'Disables --dry-run for Rclone transfers and writes live sync logs.',
    icon: <UploadCloud className="w-4 h-4 text-emerald-500" />,
  },
  {
    key: 'realGoogleAuthOAuth',
    titleFr: 'Session OAuth2 Google Drive Active',
    titleEn: 'Active Google Drive OAuth2 Session',
    descFr: 'Valide les jetons de session Google Drive pour le compte principal.',
    descEn: 'Validates Google Drive session tokens for the primary account.',
    icon: <ShieldCheck className="w-4 h-4 text-blue-500" />,
  },
  {
    key: 'realAutoCloudSync',
    titleFr: 'Synchronisation Cloud Automatique Post-Capture',
    titleEn: 'Automatic Post-Capture Cloud Sync',
    descFr: 'Déclenche rclone copy automatiquement après chaque sauvegarde vocale.',
    descEn: 'Automatically triggers rclone copy after every voice recording save.',
    icon: <RefreshCw className="w-4 h-4 text-teal-500" />,
  },
  {
    key: 'realTermuxSocket',
    titleFr: 'Pont Commandes Termux / ADB & Tunnel IA22',
    titleEn: 'Termux / ADB & IA22 Tunnel Command Bridge',
    descFr: 'Active la file d’exécution Termux API, ADB S24 et le ping tunnel Cloudflare.',
    descEn: 'Enables Termux API, ADB S24 queue execution and Cloudflare tunnel pings.',
    icon: <Terminal className="w-4 h-4 text-violet-500" />,
  },
  {
    key: 'realExponentialRetry',
    titleFr: 'Reprise Exponentielle Réseau (Backoff 5x)',
    titleEn: 'Exponential Network Retry (5x Backoff)',
    descFr: 'Réessaie les transferts interrompus avec délai exponentiel progressif.',
    descEn: 'Retries interrupted transfers with progressive exponential backoff.',
    icon: <Zap className="w-4 h-4 text-amber-500" />,
  },
  {
    key: 'realStorageAccess',
    titleFr: 'Base SQLite3 Serveur & IndexedDB Audio',
    titleEn: 'Server SQLite3 Database & Audio IndexedDB',
    descFr: 'Persiste enregistrements, contacts, macros, journaux et réglages dans SQLite3 (WAL).',
    descEn: 'Persists recordings, contacts, macros, logs and settings in SQLite3 (WAL).',
    icon: <HardDrive className="w-4 h-4 text-rose-500" />,
  },
  {
    key: 'realIa22VisionCamera',
    titleFr: 'Vision Optique & Caméra Autonome AI23N (192.168.2.x)',
    titleEn: 'Optical Vision & Autonomous AI23N Camera (192.168.2.x)',
    descFr: 'Capture vidéo locale, scan IP 192.168.2.x, biométrie 16 points et export .BIN.',
    descEn: 'Local video capture, 192.168.2.x IP scan, 16-point biometrics and .BIN export.',
    icon: <Eye className="w-4 h-4 text-emerald-500" />,
  },
];

export const RealModeSettingsDialog: React.FC<RealModeSettingsDialogProps> = ({
  isOpen,
  onClose,
  onNavigateToVision,
}) => {
  const {
    appLanguage,
    realDeviceParameters,
    toggleRealParameter,
    activateAllRealModeParameters,
    authenticatedAccount,
    isGoogleAccountConnected,
    needsDriveAuth,
  } = useAudioSync();

  if (!isOpen) return null;

  const activeCount = Object.values(realDeviceParameters).filter(Boolean).length;
  const totalCount = PARAMETER_SPECS.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {tr(
                  appLanguage,
                  'Paramètres Mode Réel (Matériel & Cloud)',
                  'Real Device Mode Settings (Hardware & Cloud)'
                )}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {activeCount}/{totalCount}{' '}
                {tr(appLanguage, 'modules actifs en direct', 'live modules active')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 bg-emerald-500/10 border-b border-emerald-500/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {activeCount === totalCount
                ? tr(
                    appLanguage,
                    'Statut : 100% LIVE — Tous les paramètres matériels et Rclone sont activés.',
                    'Status: 100% LIVE — All hardware & Rclone parameters are enabled.'
                  )
                : tr(
                    appLanguage,
                    `${activeCount} sur ${totalCount} paramètres réels actifs.`,
                    `${activeCount} of ${totalCount} real parameters active.`
                  )}
            </span>
          </div>
          <button
            type="button"
            onClick={activateAllRealModeParameters}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            {tr(appLanguage, 'Activer Tout (100% LIVE)', 'Enable All (100% LIVE)')}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {PARAMETER_SPECS.map((spec) => {
            const enabled = realDeviceParameters[spec.key];
            const isOAuthItem = spec.key === 'realGoogleAuthOAuth';
            const liveOAuthActive = isGoogleAccountConnected && !needsDriveAuth;
            return (
              <div
                key={spec.key}
                className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 shrink-0">{spec.icon}</div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {tr(appLanguage, spec.titleFr, spec.titleEn)}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {isOAuthItem
                        ? liveOAuthActive && authenticatedAccount
                          ? `${tr(appLanguage, 'Connecté en Mode Réel :', 'Signed in (Real Mode):')} ${authenticatedAccount.email}`
                          : authenticatedAccount
                          ? `${authenticatedAccount.email} — ${tr(appLanguage, 'cliquez pour réactiver le jeton Drive OAuth2.', 'toggle to re-activate the Drive OAuth2 token.')}`
                          : tr(appLanguage, 'Activez pour ouvrir la connexion Google OAuth2 réelle.', 'Toggle on to open real Google OAuth2 sign-in.')
                        : tr(appLanguage, spec.descFr, spec.descEn)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => toggleRealParameter(spec.key, !enabled)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    enabled
                      ? 'bg-emerald-500'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          {onNavigateToVision ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateToVision();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Ouvrir Vision IA22', 'Open IA22 Vision')}
            </button>
          ) : <div />}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            {tr(appLanguage, 'Fermer', 'Close')}
          </button>
        </div>
      </div>
    </div>
  );
};
