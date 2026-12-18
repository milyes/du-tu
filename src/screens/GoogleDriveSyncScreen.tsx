import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  ExternalLink,
  FolderOpen,
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { DriveRemoteFile } from '../types';
import { tr } from '../utils/i18n';

type LogFilter = 'ALL' | 'SUCCESS' | 'IN_PROGRESS' | 'FAILED';

export const GoogleDriveSyncScreen: React.FC = () => {
  const {
    appLanguage,
    recordings,
    remoteDriveFiles,
    isFetchingDriveFiles,
    driveUploadState,
    lastDriveSyncTimestamp,
    lastDriveSyncSummary,
    fetchRemoteDriveFiles,
    uploadAudioFileToGoogleDrive,
    triggerManualGoogleDriveSync,
    deleteRemoteDriveFile,
    syncLogs,
    userGoogleAccountEmail,
    isGoogleAccountConnected,
    isCheckingDriveAuth,
    needsDriveAuth,
    isDriveSigningIn,
    driveAuthNotice,
    driveError,
    signInWithGoogleDrive,
    disconnectGoogleAccount,
  } = useAudioSync();

  const [targetFolder, setTargetFolder] = useState('Z-CORE Captures');
  const [driveQuery, setDriveQuery] = useState('');
  const [logFilter, setLogFilter] = useState<LogFilter>('ALL');
  const [filePendingDelete, setFilePendingDelete] = useState<DriveRemoteFile | null>(null);
  const [isDeletingFile, setIsDeletingFile] = useState(false);

  const pendingRecordings = useMemo(
    () => recordings.filter((r) => !r.isSynced && r.syncStatus !== 'CLOUD_SYNCED'),
    [recordings]
  );

  const filteredDriveFiles = useMemo(() => {
    const q = driveQuery.trim().toLowerCase();
    if (!q) return remoteDriveFiles;
    return remoteDriveFiles.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.folderName.toLowerCase().includes(q)
    );
  }, [driveQuery, remoteDriveFiles]);

  const filteredLogs = useMemo(() => {
    return syncLogs
      .filter((l) => {
        if (logFilter === 'ALL') return true;
        return l.status === logFilter;
      })
      .slice(0, 20);
  }, [logFilter, syncLogs]);

  const isAuthenticated = isGoogleAccountConnected && !needsDriveAuth;

  const handleConfirmDelete = async () => {
    if (!filePendingDelete) return;
    setIsDeletingFile(true);
    try {
      await deleteRemoteDriveFile(filePendingDelete);
      setFilePendingDelete(null);
    } finally {
      setIsDeletingFile(false);
    }
  };

  // Loading state while verifying Firebase Auth / Drive session
  if (isCheckingDriveAuth) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-200 dark:bg-slate-800" />
            <div className="space-y-2 flex-1">
              <div className="h-4 w-56 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-72 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
          <div className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3 animate-pulse">
          <div className="h-4 w-44 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        </div>
      </div>
    );
  }

  // Signed-out / token-missing gate: require real Google OAuth2 before Drive access
  if (!isAuthenticated) {
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-500 shrink-0">
              <Cloud className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/25 text-blue-600 dark:text-blue-400 text-[11px] font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                {tr(appLanguage, 'Google Drive — Mode Réel OAuth2', 'Google Drive — Real OAuth2 Mode')}
              </div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                {tr(
                  appLanguage,
                  'Connectez votre compte Google Drive',
                  'Connect your Google Drive account'
                )}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {tr(
                  appLanguage,
                  'Authentifiez-vous avec Google pour activer la synchronisation réelle dans votre espace Drive :',
                  'Sign in with Google to unlock live synchronization with your Drive workspace:'
                )}
              </p>
            </div>
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300">
            <li className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                {tr(
                  appLanguage,
                  `Lister et inspecter les fichiers réels du dossier "${targetFolder}"`,
                  `List and inspect live files inside "${targetFolder}"`
                )}
              </span>
            </li>
            <li className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                {tr(
                  appLanguage,
                  'Téléverser vos enregistrements audio locaux vers Google Drive',
                  'Upload your local audio recordings directly to Google Drive'
                )}
              </span>
            </li>
            <li className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                {tr(
                  appLanguage,
                  'Créer automatiquement le dossier cible s’il n’existe pas encore',
                  'Automatically create the target folder if it does not exist'
                )}
              </span>
            </li>
            <li className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                {tr(
                  appLanguage,
                  'Jeton OAuth2 conservé uniquement en mémoire pendant la session',
                  'OAuth2 access token kept strictly in memory for the active session'
                )}
              </span>
            </li>
          </ul>

          {driveAuthNotice && (
            <div className="p-3.5 rounded-xl border border-amber-500/35 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>{driveAuthNotice}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {pendingRecordings.length > 0
                ? `${pendingRecordings.length} ${tr(
                    appLanguage,
                    'capture(s) locale(s) prête(s) à être téléversée(s)',
                    'local capture(s) ready for upload'
                  )}`
                : tr(
                    appLanguage,
                    'Accès limité aux fichiers créés par cette application (drive.file)',
                    'Scoped access to app-created files & folder metadata (drive.file)'
                  )}
            </div>

            <GoogleSignInButton
              onClick={() => signInWithGoogleDrive('1976ilies@gmail.com')}
              isLoading={isDriveSigningIn}
              label={tr(appLanguage, 'Se connecter avec Google (1976ilies@gmail.com)', 'Sign in with Google (1976ilies@gmail.com)')}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Status Hero Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
              <Cloud className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                  {tr(
                    appLanguage,
                    'Synchronisation Google Drive — Mode Réel',
                    'Google Drive Sync — Real Mode'
                  )}
                </h1>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                  OAuth2 Live
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {`${tr(appLanguage, 'Connecté à', 'Connected to')} ${userGoogleAccountEmail}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fetchRemoteDriveFiles(targetFolder)}
              disabled={isFetchingDriveFiles}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isFetchingDriveFiles ? 'animate-spin' : ''}`}
              />
              {tr(appLanguage, 'Actualiser Drive', 'Refresh Drive')}
            </button>
            <button
              type="button"
              onClick={() => triggerManualGoogleDriveSync(targetFolder)}
              disabled={driveUploadState.isUploading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap shrink-0"
            >
              <UploadCloud className="w-4 h-4" />
              {tr(appLanguage, 'Synchroniser Drive', 'Sync to Drive')}
            </button>
            <button
              type="button"
              onClick={disconnectGoogleAccount}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-500/20 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Déconnexion', 'Sign Out')}
            </button>
          </div>
        </div>

        {/* Target Folder & Last Sync Meta */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-slate-400 shrink-0" />
            <label className="text-xs font-semibold text-slate-500 whitespace-nowrap">
              {tr(appLanguage, 'Dossier cible :', 'Target folder:')}
            </label>
            <input
              type="text"
              value={targetFolder}
              onChange={(e) => setTargetFolder(e.target.value)}
              className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3 text-xs text-slate-500">
            <span>
              {lastDriveSyncTimestamp
                ? `${tr(appLanguage, 'Dernière sync :', 'Last sync:')} ${new Date(
                    lastDriveSyncTimestamp
                  ).toLocaleTimeString()} (${lastDriveSyncSummary})`
                : tr(appLanguage, 'Aucune sync récente sur cette session', 'No recent sync in this session')}
            </span>
          </div>
        </div>

        {/* Inline Drive Error Banner */}
        {driveError && (
          <div className="p-3.5 rounded-xl border border-rose-500/35 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{driveError}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fetchRemoteDriveFiles(targetFolder)}
                className="px-3 py-1.5 rounded-lg border border-rose-500/40 font-semibold hover:bg-rose-500/15"
              >
                {tr(appLanguage, 'Réessayer', 'Retry')}
              </button>
              <button
                type="button"
                onClick={() => signInWithGoogleDrive()}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-500"
              >
                {tr(appLanguage, 'Réauthentifier', 'Re-authenticate')}
              </button>
            </div>
          </div>
        )}

        {/* Active Upload Progress */}
        {driveUploadState.isUploading && (
          <div className="p-3.5 rounded-xl border border-blue-500/30 bg-blue-500/10 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-blue-700 dark:text-blue-300">
              <span>
                {driveUploadState.currentFileName} — {driveUploadState.statusText}
              </span>
              <span className="font-mono tabular-nums">
                {driveUploadState.bytesTransferredText} ({driveUploadState.progressPercent}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-blue-500 transition-all duration-200"
                style={{ width: `${driveUploadState.progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Pending Upload Queue Callout */}
      {pendingRecordings.length > 0 && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
              {pendingRecordings.length}{' '}
              {tr(
                appLanguage,
                'fichier(s) audio locaux en attente de téléversement vers Google Drive',
                'local audio file(s) pending upload to Google Drive'
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {pendingRecordings.map((rec) => (
              <div
                key={rec.id}
                className="p-3 rounded-xl border border-amber-500/30 bg-white/80 dark:bg-slate-900/90 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {rec.title}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 truncate">
                    {rec.fileName} • {rec.fileSizeMb} MB
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => uploadAudioFileToGoogleDrive(rec, targetFolder)}
                  disabled={driveUploadState.isUploading}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-[11px] font-semibold whitespace-nowrap shrink-0"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  Drive
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Unified Synced Drive Files List */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {tr(appLanguage, 'Fichiers Présents sur Google Drive', 'Files Stored on Google Drive')}{' '}
            <span className="text-slate-500 font-mono tabular-nums">
              ({filteredDriveFiles.length})
            </span>
          </h2>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={driveQuery}
              onChange={(e) => setDriveQuery(e.target.value)}
              placeholder={tr(appLanguage, 'Filtrer fichiers Drive...', 'Filter Drive files...')}
              className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        {isFetchingDriveFiles ? (
          <div className="space-y-2 animate-pulse">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between"
              >
                <div className="space-y-2">
                  <div className="h-3.5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-64 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
                <div className="h-7 w-16 rounded-lg bg-slate-200 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        ) : filteredDriveFiles.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <p className="text-xs text-slate-500">
              {tr(
                appLanguage,
                `Aucun fichier trouvé dans le dossier "${targetFolder}" sur Google Drive.`,
                `No files found inside "${targetFolder}" on Google Drive.`
              )}
            </p>
            <p className="text-[11px] text-slate-400">
              {tr(
                appLanguage,
                'Téléversez une capture audio ci-dessus ou cliquez sur Synchroniser Drive.',
                'Upload an audio capture above or click Sync to Drive.'
              )}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredDriveFiles.map((file) => (
              <div
                key={file.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {file.name}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums">
                      /{file.folderName} • {file.sizeMb} MB •{' '}
                      {new Date(file.modifiedTime).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {file.webViewLink && (
                    <a
                      href={file.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-blue-500"
                      title="Google Drive"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setFilePendingDelete(file)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-500"
                    title={tr(appLanguage, 'Supprimer de Drive', 'Delete from Drive')}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Operation Logs */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {tr(appLanguage, 'Journal des Opérations Drive', 'Drive Operation Logs')}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'SUCCESS', 'IN_PROGRESS', 'FAILED'] as LogFilter[]).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setLogFilter(status)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                  logFilter === status
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="font-mono text-xs text-slate-800 dark:text-slate-200 truncate">
                  {log.commandExecuted}
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  {new Date(log.timestamp).toLocaleString()} • {log.bytesTransferred}
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-semibold shrink-0 ${
                  log.status === 'SUCCESS'
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : log.status === 'FAILED'
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    : 'bg-slate-500/15 text-slate-500'
                }`}
              >
                {log.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Explicit Confirmation Modal Before Deleting a File from Google Drive */}
      {filePendingDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-500 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {tr(
                      appLanguage,
                      'Confirmer la suppression sur Google Drive',
                      'Confirm Google Drive File Deletion'
                    )}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tr(
                      appLanguage,
                      'Cette action supprimera définitivement ce fichier distant.',
                      'This action will permanently delete the remote Drive file.'
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isDeletingFile && setFilePendingDelete(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1.5 text-xs">
              <div className="font-bold text-slate-900 dark:text-slate-100 break-all">
                {filePendingDelete.name}
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                {tr(appLanguage, 'Dossier', 'Folder')}: /{filePendingDelete.folderName} •{' '}
                {filePendingDelete.sizeMb} MB
              </div>
              <div className="font-mono text-[11px] text-slate-400 break-all">
                ID: {filePendingDelete.id}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isDeletingFile}
                onClick={() => setFilePendingDelete(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                {tr(appLanguage, 'Annuler', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={isDeletingFile}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold"
              >
                {isDeletingFile ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                {tr(appLanguage, 'Supprimer de Drive', 'Delete from Drive')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
