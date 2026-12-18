import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Cpu,
  Database,
  Download,
  FolderSync,
  HardDrive,
  Play,
  RefreshCw,
  Settings,
  Terminal,
  UploadCloud,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { SyncProgressDashboard } from '../components/SyncProgressDashboard';
import { NetsecureProLicenseCard } from '../components/NetsecureProLicenseCard';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { fetchSqliteState } from '../services/sqliteClient';
import { formatTimeMMSS, tr } from '../utils/i18n';

interface CloudSyncScreenProps {
  onOpenRealMode: () => void;
}

type SyncFilter = 'ALL' | 'UNSYNCED' | 'SYNCED' | 'SYNCING';

export const CloudSyncScreen: React.FC<CloudSyncScreenProps> = ({
  onOpenRealMode,
}) => {
  const {
    appLanguage,
    recordings,
    syncLogs,
    isSyncingActive,
    syncProgressPercent,
    activeSyncCommand,
    isAutoSyncEnabled,
    toggleAutoSync,
    rcloneConfig,
    updateRcloneConfig,
    runRcloneSync,
    runCustomRcloneCommand,
    triggerBackgroundSyncNow,
    remoteDriveFiles,
    fetchRemoteDriveFiles,
    userGoogleAccountEmail,
    isGoogleAccountConnected,
    needsDriveAuth,
    isDriveSigningIn,
    signInWithGoogleDrive,
    realDeviceParameters,
    sqliteStatus,
    refreshSqliteStatus,
    setTab,
  } = useAudioSync();

  const [fileFilter, setFileFilter] = useState<SyncFilter>('ALL');
  const [cliCommand, setCliCommand] = useState(
    `rclone copy ./storage/ ${rcloneConfig.remoteName}:${rcloneConfig.remotePath} --progress`
  );

  const isFr = appLanguage === 'FRENCH';
  const syncedCount = recordings.filter((r) => r.isSynced).length;
  const pendingCount = recordings.length - syncedCount;
  const totalSizeMb = recordings.reduce((acc, r) => acc + r.fileSizeMb, 0);
  const activeRealCount = Object.values(realDeviceParameters).filter(Boolean).length;
  const totalRealCount = Object.keys(realDeviceParameters).length;

  const filteredRecordings = useMemo(() => {
    return recordings.filter((r) => {
      if (fileFilter === 'SYNCED') return r.isSynced;
      if (fileFilter === 'UNSYNCED') return !r.isSynced && r.syncStatus !== 'SYNCING';
      if (fileFilter === 'SYNCING') return r.syncStatus === 'SYNCING';
      return true;
    });
  }, [fileFilter, recordings]);

  const handleRunCli = (e: React.FormEvent) => {
    e.preventDefault();
    runCustomRcloneCommand(cliCommand);
  };

  const handleExportSqliteBackup = async () => {
    const snapshot = await fetchSqliteState();
    if (!snapshot) return;
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audio_sync_hub_sqlite3_${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Sync Dashboard Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {tr(appLanguage, 'Total Captures', 'Total Captures')}
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
            {recordings.length}
          </div>
        </div>
        <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            {tr(appLanguage, 'Synchronisés Cloud', 'Cloud Synced')}
          </div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {syncedCount}
          </div>
        </div>
        <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            {tr(appLanguage, 'En Attente Local', 'Pending Local')}
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
            {pendingCount}
          </div>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {tr(appLanguage, 'Volume Coffre', 'Vault Size')}
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
            {totalSizeMb.toFixed(1)} MB
          </div>
        </div>
      </div>

      {/* Real Hardware Mode Master Banner */}
      <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Cpu className="w-5 h-5 text-emerald-500 shrink-0" />
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {tr(
                appLanguage,
                `Mode Matériel Réel & Rclone Live (${activeRealCount}/${totalRealCount} actifs)`,
                `Real Hardware Mode & Live Rclone (${activeRealCount}/${totalRealCount} active)`
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {rcloneConfig.dryRun
                ? tr(
                    appLanguage,
                    'Dry-Run activé : simulation uniquement sans modification distante.',
                    'Dry-Run active: simulation only without remote writes.'
                  )
                : tr(
                    appLanguage,
                    'Mode Direct : transferts rclone actifs vers Google Drive.',
                    'Direct Mode: live rclone transfers to Google Drive.'
                  )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenRealMode}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
        >
          <Settings className="w-3.5 h-3.5" />
          {tr(appLanguage, 'Configurer 9 Modules', 'Configure 9 Modules')}
        </button>
      </div>

      <NetsecureProLicenseCard />

      {/* Google Account & Drive File Manager Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {tr(appLanguage, 'Compte Google Drive', 'Google Drive Account')}
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">
              {isGoogleAccountConnected && !needsDriveAuth
                ? userGoogleAccountEmail
                : tr(appLanguage, 'Non connecté', 'Not connected')}
            </div>
            <div
              className={`text-xs mt-0.5 ${
                isGoogleAccountConnected && !needsDriveAuth
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {isGoogleAccountConnected && !needsDriveAuth
                ? tr(appLanguage, 'Session OAuth2 active (Mode Réel)', 'Active OAuth2 Session (Real Mode)')
                : tr(appLanguage, 'Jeton OAuth2 Drive requis', 'Drive OAuth2 token required')}
            </div>
          </div>
          {isGoogleAccountConnected && !needsDriveAuth ? (
            <button
              type="button"
              onClick={() => setTab('LOGIN')}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {tr(appLanguage, 'Gérer Compte', 'Manage Account')}
            </button>
          ) : (
            <GoogleSignInButton
              onClick={() => signInWithGoogleDrive('1976ilies@gmail.com')}
              isLoading={isDriveSigningIn}
              label={tr(appLanguage, 'Connecter Google (MODE=REAL)', 'Connect Google (MODE=REAL)')}
            />
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {tr(appLanguage, 'Dépôt Google Drive Distant', 'Remote Google Drive Vault')}
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
              {isGoogleAccountConnected && !needsDriveAuth
                ? `${remoteDriveFiles.length} ${tr(appLanguage, 'fichier(s) indexé(s)', 'indexed file(s)')}`
                : tr(appLanguage, 'Connexion Drive requise', 'Drive sign-in required')}
            </div>
            <div className="text-xs text-slate-500 font-mono mt-0.5">
              {rcloneConfig.remoteName}:{rcloneConfig.remotePath}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isGoogleAccountConnected && !needsDriveAuth && (
              <button
                type="button"
                onClick={() => fetchRemoteDriveFiles()}
                className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                title={tr(appLanguage, 'Actualiser', 'Refresh')}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab('GOOGLE_DRIVE_SYNC')}
              className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {tr(appLanguage, 'Ouvrir Drive', 'Open Drive')}
            </button>
          </div>
        </div>
      </div>

      {/* SQLite3 Persistence Vault Card */}
      {sqliteStatus && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-500 shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  SQLite3 {sqliteStatus.version} ({sqliteStatus.journalMode})
                </span>
                <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 font-mono text-[10px] font-bold">
                  {sqliteStatus.dbFile}
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                <span>
                  {sqliteStatus.counts.recordings} {tr(appLanguage, 'audios', 'recordings')}
                </span>
                <span>
                  {sqliteStatus.counts.contacts} {tr(appLanguage, 'contacts', 'contacts')}
                </span>
                <span>
                  {sqliteStatus.counts.macros} {tr(appLanguage, 'macros', 'macros')}
                </span>
                <span>
                  {sqliteStatus.counts.syncLogs} {tr(appLanguage, 'journaux', 'logs')}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => refreshSqliteStatus()}
              className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              title={tr(appLanguage, 'Actualiser SQLite3', 'Refresh SQLite3')}
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void handleExportSqliteBackup()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-cyan-500/35 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 text-xs font-semibold hover:bg-cyan-500/20 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Exporter SQLite3 (.json)', 'Export SQLite3 (.json)')}
            </button>
          </div>
        </div>
      )}

      {/* Sync Progress Analytics Chart */}
      <SyncProgressDashboard syncLogs={syncLogs} isFr={isFr} />

      {/* Drive Sync Engine + Auto-Sync + Progress */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <FolderSync className="w-5 h-5 text-indigo-500" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {tr(appLanguage, 'Moteur de Synchronisation Drive & Rclone', 'Drive & Rclone Sync Engine')}
              </h3>
              <p className="text-xs text-slate-500">
                {tr(
                  appLanguage,
                  'Synchronisation incrémentale avec reprise exponentielle',
                  'Incremental sync with exponential backoff retry'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isAutoSyncEnabled}
                onChange={(e) => toggleAutoSync(e.target.checked)}
                className="rounded border-slate-400 text-indigo-600 focus:ring-indigo-500"
              />
              {tr(appLanguage, 'Auto-Sync Actif', 'Auto-Sync Active')}
            </label>

            <button
              type="button"
              onClick={triggerBackgroundSyncNow}
              disabled={isSyncingActive}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap shrink-0"
            >
              <CloudUpload className="w-4 h-4" />
              {isSyncingActive
                ? tr(appLanguage, 'Transfert en cours...', 'Transferring...')
                : tr(appLanguage, 'Synchroniser Maintenant', 'Sync Pending Now')}
            </button>
          </div>
        </div>

        {isSyncingActive && (
          <div className="space-y-1.5 p-3 rounded-xl border border-indigo-500/30 bg-indigo-500/10">
            <div className="flex items-center justify-between text-xs font-mono text-indigo-700 dark:text-indigo-300">
              <span className="truncate">{activeSyncCommand}</span>
              <span className="font-bold tabular-nums">{syncProgressPercent}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-indigo-500 transition-all duration-300"
                style={{ width: `${syncProgressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Rclone Configuration Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-cyan-500" />
          {tr(appLanguage, 'Configuration Rclone Avancée', 'Advanced Rclone Configuration')}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Remote Name
            </label>
            <input
              type="text"
              value={rcloneConfig.remoteName}
              onChange={(e) =>
                updateRcloneConfig({ ...rcloneConfig, remoteName: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Remote Path
            </label>
            <input
              type="text"
              value={rcloneConfig.remotePath}
              onChange={(e) =>
                updateRcloneConfig({ ...rcloneConfig, remotePath: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Bandwidth Limit (--bwlimit)
            </label>
            <input
              type="text"
              value={rcloneConfig.bandwidthLimit}
              onChange={(e) =>
                updateRcloneConfig({ ...rcloneConfig, bandwidthLimit: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Max Retries
            </label>
            <input
              type="number"
              min={1}
              max={10}
              value={rcloneConfig.maxRetries}
              onChange={(e) =>
                updateRcloneConfig({
                  ...rcloneConfig,
                  maxRetries: Math.max(1, Number(e.target.value) || 3),
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-slate-700 dark:text-slate-300">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={rcloneConfig.dryRun}
              onChange={(e) =>
                updateRcloneConfig({ ...rcloneConfig, dryRun: e.target.checked })
              }
            />
            <span>--dry-run</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={rcloneConfig.verboseLogging}
              onChange={(e) =>
                updateRcloneConfig({
                  ...rcloneConfig,
                  verboseLogging: e.target.checked,
                })
              }
            />
            <span>--verbose (-v)</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={rcloneConfig.requireWifi}
              onChange={(e) =>
                updateRcloneConfig({ ...rcloneConfig, requireWifi: e.target.checked })
              }
            />
            <span>{tr(appLanguage, 'Wi-Fi Uniquement', 'Require Wi-Fi')}</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={rcloneConfig.requireUnmeteredNetwork}
              onChange={(e) =>
                updateRcloneConfig({
                  ...rcloneConfig,
                  requireUnmeteredNetwork: e.target.checked,
                })
              }
            />
            <span>
              {tr(appLanguage, 'Réseau Non Facturé', 'Unmetered Network Only')}
            </span>
          </label>
        </div>
      </div>

      {/* Local Audio File Sync Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {tr(appLanguage, 'Fichiers Audio Locaux', 'Local Audio Sync Queue')}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'UNSYNCED', 'SYNCED', 'SYNCING'] as SyncFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFileFilter(f)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  fileFilter === f
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2 pr-3">{tr(appLanguage, 'Fichier', 'File')}</th>
                <th className="py-2 pr-3">{tr(appLanguage, 'Durée', 'Duration')}</th>
                <th className="py-2 pr-3">{tr(appLanguage, 'Taille', 'Size')}</th>
                <th className="py-2 pr-3">{tr(appLanguage, 'Statut', 'Status')}</th>
                <th className="py-2 text-right">{tr(appLanguage, 'Action', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredRecordings.map((rec) => (
                <tr key={rec.id}>
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {rec.title}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      {rec.fileName}
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {formatTimeMMSS(rec.durationSeconds)}
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {rec.fileSizeMb} MB
                  </td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                        rec.isSynced
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : rec.syncStatus === 'SYNCING'
                          ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {rec.isSynced && <CheckCircle2 className="w-3 h-3" />}
                      {rec.syncStatus}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => runRcloneSync(rec)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold whitespace-nowrap"
                    >
                      <UploadCloud className="w-3 h-3" />
                      Rclone
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rclone CLI Console */}
      <form
        onSubmit={handleRunCli}
        className="rounded-2xl border border-slate-800 bg-slate-950 p-4 space-y-3 text-slate-100"
      >
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
          <Terminal className="w-4 h-4" />
          <span>{tr(appLanguage, 'Console CLI Rclone Directe', 'Direct Rclone CLI Console')}</span>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={cliCommand}
            onChange={(e) => setCliCommand(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl border border-slate-800 bg-slate-900 font-mono text-xs text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            {tr(appLanguage, 'Exécuter', 'Execute')}
          </button>
        </div>
      </form>

      {/* Recent Cloud Transfer Logs */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          {tr(appLanguage, 'Journaux Récents de Transfert Cloud', 'Recent Cloud Transfer Logs')}
        </h3>
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {syncLogs.slice(0, 15).map((log) => (
            <div
              key={log.id}
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="font-mono text-xs text-slate-800 dark:text-slate-200 truncate">
                  {log.commandExecuted}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  {new Date(log.timestamp).toLocaleString()} • {log.bytesTransferred}
                  {log.errorMessage ? ` — ${log.errorMessage}` : ''}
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
    </div>
  );
};
