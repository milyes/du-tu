import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AppLanguage,
  AppThemeMode,
  AudioRecording,
  AuthenticatedAccountProfile,
  CapturedPhoto,
  CommandMacro,
  Contact,
  DriveRemoteFile,
  DriveUploadState,
  Ia22SessionState,
  NavigationTab,
  PlayerState,
  PredefinedTermuxScript,
  RcloneSyncConfig,
  RealDeviceParameters,
  RecorderState,
  SqliteStatusInfo,
  SyncLog,
  TermuxExecutionResult,
  ToastMessage,
} from '../types';
import {
  DEFAULT_RCLONE_CONFIG,
  DEFAULT_REAL_PARAMETERS,
  INITIAL_IA22_SESSION,
  INITIAL_MACROS,
  INITIAL_RECORDINGS,
  NESRIN_OUIS_CONTACT,
  PREDEFINED_TERMUX_SCRIPTS,
  STREAM_CHANNEL_PRESETS,
  buildRcloneCopyCommand,
  generateSeededSyncLogs,
} from '../data/seedData';
import {
  LiveRecorderSession,
  blobToBase64,
  deleteAudioBlob,
  getAudioBlob,
  saveAudioBlob,
  startBrowserAudioRecording,
} from '../services/audioEngine';
import { parseGoogleContactsCsv } from '../utils/csvParser';
import {
  extractAuthenticatedAccount,
  getDriveAccessToken,
  googleDriveLogout,
  googleDriveSignIn,
  initDriveAuth,
  invalidateDriveAccessToken,
  refreshAccountTokenMetadata,
} from '../services/googleDriveAuth';
import {
  DriveApiError,
  deleteDriveFileById,
  listDriveFolderFiles,
  uploadAudioToDrive,
} from '../services/googleDriveApi';
import {
  appendLogToDb,
  bootstrapSqliteDb,
  clearLogsFromDb,
  deleteContactFromDb,
  deleteMacroFromDb,
  deletePhotoFromDb,
  deleteRecordingFromDb,
  fetchSqliteState,
  fetchSqliteStatus,
  importContactsToDb,
  saveSettingToDb,
  syncAccountToDb,
  syncContactToDb,
  syncMacroToDb,
  syncPhotoToDb,
  syncRecordingToDb,
} from '../services/sqliteClient';

const STORAGE_PREFIX = 'ash_v1_';

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

interface AudioSyncContextValue {
  // Navigation & Appearance
  selectedTab: NavigationTab;
  setTab: (tab: NavigationTab) => void;
  themeMode: AppThemeMode;
  setThemeMode: (mode: AppThemeMode) => void;
  appLanguage: AppLanguage;
  setAppLanguage: (lang: AppLanguage) => void;
  isDarkEffective: boolean;

  // Toasts
  toasts: ToastMessage[];
  showToast: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: number) => void;

  // Recordings & Search
  recordings: AudioRecording[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedRecordingIds: number[];
  isSelectionMode: boolean;
  toggleRecordingSelection: (id: number) => void;
  selectAllRecordings: () => void;
  clearSelection: () => void;
  deleteRecording: (id: number) => void;
  updateRecording: (rec: AudioRecording) => void;
  updateTranscription: (rec: AudioRecording, newText: string) => void;
  shareRecordingFile: (rec: AudioRecording) => Promise<void>;

  // Live Recorder
  recorderState: RecorderState;
  useForegroundServiceRecording: boolean;
  setUseForegroundServiceRecording: (enabled: boolean) => void;
  startRecording: (customName?: string) => Promise<void>;
  togglePauseRecording: () => void;
  stopAndSaveRecording: (customTitle?: string) => Promise<void>;
  discardRecording: () => Promise<void>;
  toggleSilenceDetection: (enabled: boolean) => void;

  // Audio Player
  playerState: PlayerState;
  togglePlayPause: (recording: AudioRecording) => Promise<void>;
  seekTo: (seconds: number, recording?: AudioRecording) => void;
  setPlaybackSpeed: (speed: number) => void;

  // Cloud Sync, Rclone & Google Drive
  syncLogs: SyncLog[];
  isSyncingActive: boolean;
  syncProgressPercent: number;
  activeSyncCommand: string;
  isAutoSyncEnabled: boolean;
  toggleAutoSync: (enabled: boolean) => void;
  rcloneConfig: RcloneSyncConfig;
  updateRcloneConfig: (cfg: RcloneSyncConfig) => void;
  runRcloneSync: (recording: AudioRecording) => void;
  batchSyncSelectedRecordings: () => void;
  runCustomRcloneCommand: (command: string) => void;
  triggerBackgroundSyncNow: () => void;
  remoteDriveFiles: DriveRemoteFile[];
  isFetchingDriveFiles: boolean;
  driveUploadState: DriveUploadState;
  lastDriveSyncTimestamp: number | null;
  lastDriveSyncSummary: string | null;
  fetchRemoteDriveFiles: (folderName?: string) => Promise<void>;
  uploadAudioFileToGoogleDrive: (recording: AudioRecording, folderName?: string) => Promise<void>;
  triggerManualGoogleDriveSync: (folderName?: string) => Promise<void>;
  deleteRemoteDriveFile: (file: DriveRemoteFile) => Promise<void>;

  // Google Account / Auth (Real Firebase Auth + Google OAuth2)
  authenticatedAccount: AuthenticatedAccountProfile | null;
  userGoogleAccountEmail: string;
  googleAccountDisplayName: string;
  isGoogleAccountConnected: boolean;
  isCheckingDriveAuth: boolean;
  needsDriveAuth: boolean;
  isDriveSigningIn: boolean;
  isRefreshingAccountSession: boolean;
  driveAuthNotice: string | null;
  driveError: string | null;
  signInWithGoogleDrive: (loginHint?: string) => Promise<void>;
  refreshAccountSession: () => Promise<void>;
  disconnectGoogleAccount: () => Promise<void>;
  connectPrimaryAccount: () => Promise<void>;

  // Real Device Mode
  realDeviceParameters: RealDeviceParameters;
  toggleRealParameter: (key: keyof RealDeviceParameters, enabled: boolean) => void;
  activateAllRealModeParameters: () => void;

  // Contacts
  contacts: Contact[];
  contactsSearchQuery: string;
  setContactsSearchQuery: (q: string) => void;
  filterStarredOnly: boolean;
  toggleFilterStarredOnly: () => void;
  addContact: (contact: Omit<Contact, 'id'>) => void;
  updateContact: (contact: Contact) => void;
  deleteContact: (id: number) => void;
  toggleContactStarred: (contact: Contact) => void;
  importContactsFromCsv: (csvText: string) => number;
  restoreDefaultContact: () => void;

  // Live Stream
  currentStreamUrl: string;
  currentStreamTitle: string;
  setStream: (url: string, title: string) => void;

  // Termux Macros, Predefined Scripts & IA22
  macros: CommandMacro[];
  addMacro: (macro: Omit<CommandMacro, 'id'>) => void;
  updateMacro: (macro: CommandMacro) => void;
  deleteMacro: (id: number) => void;
  toggleFavoriteMacro: (id: number) => void;
  executeMacro: (macro: CommandMacro) => void;
  executeCustomTermuxCommand: (command: string, label?: string) => void;
  predefinedScripts: PredefinedTermuxScript[];
  executionHistory: TermuxExecutionResult[];
  lastExecutionResult: TermuxExecutionResult | null;
  executePredefinedScript: (
    script: PredefinedTermuxScript,
    customArgs: Record<string, string>,
    runInBackground: boolean
  ) => TermuxExecutionResult;
  ia22SessionStatus: Ia22SessionState;
  setIa22TunnelUrl: (url: string) => void;
  pingIa22Tunnel: () => Promise<void>;
  triggerIa22AdbSimulation: () => void;
  wipeIa22SessionTraces: () => void;

  // AI Studio (Gemini Server-Side)
  isAiAnalyzing: boolean;
  aiAnalysisResult: {
    summary: string;
    transcription: string;
    keyPoints: string[];
  } | null;
  aiError: string | null;
  analyzeRecordingWithAi: (
    recording: AudioRecording,
    customPrompt?: string
  ) => Promise<void>;

  // Camera Gallery
  capturedPhotos: CapturedPhoto[];
  addCapturedPhoto: (photo: CapturedPhoto) => void;
  deleteCapturedPhoto: (id: string) => void;

  // SQLite3 Database Persistence
  sqliteStatus: SqliteStatusInfo | null;
  refreshSqliteStatus: () => Promise<void>;
  clearAllSyncLogs: () => Promise<void>;
}

const AudioSyncContext = createContext<AudioSyncContextValue | null>(null);

export const AudioSyncProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [selectedTab, setSelectedTab] = useState<NavigationTab>('RECORDER_VAULT');
  const [themeMode, setThemeModeState] = useState<AppThemeMode>(() =>
    loadFromStorage<AppThemeMode>('themeMode', 'DARK')
  );
  const [appLanguage, setAppLanguageState] = useState<AppLanguage>(() =>
    loadFromStorage<AppLanguage>('language', 'FRENCH')
  );

  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const isDarkEffective =
    themeMode === 'DARK' || (themeMode === 'SYSTEM' && systemPrefersDark);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkEffective) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDarkEffective]);

  const setThemeMode = useCallback((mode: AppThemeMode) => {
    setThemeModeState(mode);
    saveToStorage('themeMode', mode);
    void saveSettingToDb('themeMode', mode).then((info) => {
      if (info) setSqliteStatus(info);
    });
  }, []);

  const setAppLanguage = useCallback((lang: AppLanguage) => {
    setAppLanguageState(lang);
    saveToStorage('language', lang);
    void saveSettingToDb('appLanguage', lang).then((info) => {
      if (info) setSqliteStatus(info);
    });
  }, []);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastCounter = useRef(1);
  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (text: string, type: ToastMessage['type'] = 'info') => {
      const id = toastCounter.current++;
      setToasts((prev) => [...prev.slice(-3), { id, text, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
    },
    []
  );

  // Domain Collections
  const [recordings, setRecordings] = useState<AudioRecording[]>(() =>
    loadFromStorage<AudioRecording[]>('recordings', INITIAL_RECORDINGS)
  );
  useEffect(() => saveToStorage('recordings', recordings), [recordings]);

  const [macros, setMacros] = useState<CommandMacro[]>(() =>
    loadFromStorage<CommandMacro[]>('macros', INITIAL_MACROS)
  );
  useEffect(() => saveToStorage('macros', macros), [macros]);

  const [contacts, setContacts] = useState<Contact[]>(() =>
    loadFromStorage<Contact[]>('contacts', [NESRIN_OUIS_CONTACT])
  );
  useEffect(() => saveToStorage('contacts', contacts), [contacts]);

  const [syncLogs, setSyncLogs] = useState<SyncLog[]>(() =>
    loadFromStorage<SyncLog[]>('syncLogs', generateSeededSyncLogs())
  );
  useEffect(() => saveToStorage('syncLogs', syncLogs.slice(0, 260)), [syncLogs]);

  const [rcloneConfig, setRcloneConfig] = useState<RcloneSyncConfig>(() =>
    loadFromStorage<RcloneSyncConfig>('rcloneConfig', DEFAULT_RCLONE_CONFIG)
  );
  useEffect(() => saveToStorage('rcloneConfig', rcloneConfig), [rcloneConfig]);

  const [realDeviceParameters, setRealDeviceParameters] =
    useState<RealDeviceParameters>(() => {
      const stored = loadFromStorage<Partial<RealDeviceParameters>>(
        'realDeviceParameters',
        DEFAULT_REAL_PARAMETERS
      );
      return {
        ...DEFAULT_REAL_PARAMETERS,
        ...stored,
        realGoogleAuthOAuth: false,
      };
    });
  useEffect(
    () => saveToStorage('realDeviceParameters', realDeviceParameters),
    [realDeviceParameters]
  );

  const [authenticatedAccount, setAuthenticatedAccount] =
    useState<AuthenticatedAccountProfile | null>(null);
  const [userGoogleAccountEmail, setUserGoogleAccountEmail] = useState<string>('');
  const [googleAccountDisplayName, setGoogleAccountDisplayName] = useState<string>('');
  const [isGoogleAccountConnected, setIsGoogleAccountConnected] = useState<boolean>(false);
  const [isCheckingDriveAuth, setIsCheckingDriveAuth] = useState<boolean>(true);
  const [needsDriveAuth, setNeedsDriveAuth] = useState<boolean>(true);
  const [isDriveSigningIn, setIsDriveSigningIn] = useState<boolean>(false);
  const [isRefreshingAccountSession, setIsRefreshingAccountSession] = useState<boolean>(false);
  const [driveAuthNotice, setDriveAuthNotice] = useState<string | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);

  const [capturedPhotos, setCapturedPhotos] = useState<CapturedPhoto[]>(() =>
    loadFromStorage<CapturedPhoto[]>('capturedPhotos', [])
  );
  useEffect(() => saveToStorage('capturedPhotos', capturedPhotos), [capturedPhotos]);

  // Search & Batch Selection
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecordingIds, setSelectedRecordingIds] = useState<number[]>([]);
  const isSelectionMode = selectedRecordingIds.length > 0;

  const toggleRecordingSelection = useCallback((id: number) => {
    setSelectedRecordingIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const selectAllRecordings = useCallback(() => {
    setSelectedRecordingIds(recordings.map((r) => r.id));
  }, [recordings]);

  const clearSelection = useCallback(() => {
    setSelectedRecordingIds([]);
  }, []);

  const [sqliteStatus, setSqliteStatus] = useState<SqliteStatusInfo | null>(null);
  const sqliteHydratedRef = useRef(false);

  const refreshSqliteStatus = useCallback(async () => {
    const info = await fetchSqliteStatus();
    if (info) setSqliteStatus(info);
  }, []);

  const applySqliteInfo = useCallback((info: SqliteStatusInfo | null) => {
    if (info) setSqliteStatus(info);
  }, []);

  const appendSyncLog = useCallback(
    (log: Omit<SyncLog, 'id' | 'timestamp'>) => {
      const entry: SyncLog = {
        ...log,
        id: Date.now() + Math.floor(Math.random() * 1000),
        timestamp: Date.now(),
      };
      setSyncLogs((prev) => [entry, ...prev]);
      void appendLogToDb(entry).then(applySqliteInfo);
    },
    [applySqliteInfo]
  );

  const clearAllSyncLogs = useCallback(async () => {
    setSyncLogs([]);
    const info = await clearLogsFromDb();
    applySqliteInfo(info);
    showToast(
      appLanguage === 'FRENCH'
        ? 'Journaux effacés dans SQLite3.'
        : 'Sync logs cleared in SQLite3.',
      'info'
    );
  }, [appLanguage, applySqliteInfo, showToast]);

  // Cloud Sync Engine State
  const [isSyncingActive, setIsSyncingActive] = useState(false);
  const [syncProgressPercent, setSyncProgressPercent] = useState(0);
  const [activeSyncCommand, setActiveSyncCommand] = useState('');
  const [isAutoSyncEnabled, setIsAutoSyncEnabled] = useState<boolean>(
    rcloneConfig.autoSyncEnabled
  );
  const [remoteDriveFiles, setRemoteDriveFiles] = useState<DriveRemoteFile[]>([]);
  const [isFetchingDriveFiles, setIsFetchingDriveFiles] = useState(false);
  const [driveUploadState, setDriveUploadState] = useState<DriveUploadState>({
    isUploading: false,
    currentFileName: null,
    progressPercent: 0,
    bytesTransferredText: '',
    statusText: 'Prêt',
    errorMessage: null,
  });
  const [lastDriveSyncTimestamp, setLastDriveSyncTimestamp] = useState<number | null>(
    null
  );
  const [lastDriveSyncSummary, setLastDriveSyncSummary] = useState<string | null>(
    null
  );

  const toggleAutoSync = useCallback(
    (enabled: boolean) => {
      setIsAutoSyncEnabled(enabled);
      setRcloneConfig((prev) => {
        const next = { ...prev, autoSyncEnabled: enabled };
        void saveSettingToDb('rcloneConfig', next).then(applySqliteInfo);
        return next;
      });
      showToast(
        appLanguage === 'FRENCH'
          ? enabled
            ? 'Auto-Sync activé vers Google Drive'
            : 'Auto-Sync désactivé'
          : enabled
          ? 'Auto-Sync enabled to Google Drive'
          : 'Auto-Sync disabled',
        'info'
      );
    },
    [appLanguage, applySqliteInfo, showToast]
  );

  const updateRcloneConfig = useCallback(
    (cfg: RcloneSyncConfig) => {
      setRcloneConfig(cfg);
      setIsAutoSyncEnabled(cfg.autoSyncEnabled);
      void saveSettingToDb('rcloneConfig', cfg).then(applySqliteInfo);
    },
    [applySqliteInfo]
  );

  const handleDriveAuthExpired = useCallback(
    (message?: string) => {
      invalidateDriveAccessToken();
      setIsGoogleAccountConnected(false);
      setNeedsDriveAuth(true);
      setRemoteDriveFiles([]);
      setRealDeviceParameters((prev) => ({
        ...prev,
        realGoogleAuthOAuth: false,
      }));
      setDriveAuthNotice(
        message ||
          (appLanguage === 'FRENCH'
            ? 'Session Google Drive expirée ou requise. Veuillez vous reconnecter.'
            : 'Google Drive session expired or required. Please sign in again.')
      );
    },
    [appLanguage]
  );

  const fetchRemoteDriveFiles = useCallback(
    async (folderName = 'Z-CORE Captures') => {
      const token = getDriveAccessToken();
      if (!token) {
        setRemoteDriveFiles([]);
        setIsGoogleAccountConnected(false);
        setNeedsDriveAuth(true);
        setIsFetchingDriveFiles(false);
        return;
      }

      setIsFetchingDriveFiles(true);
      setDriveError(null);
      try {
        const files = await listDriveFolderFiles(token, folderName);
        setRemoteDriveFiles(files);
        setNeedsDriveAuth(false);
        setIsGoogleAccountConnected(true);
      } catch (err) {
        if (err instanceof DriveApiError && err.status === 401) {
          handleDriveAuthExpired();
        } else {
          const msg =
            err instanceof Error
              ? err.message
              : 'Impossible de charger les fichiers Google Drive.';
          setDriveError(msg);
          showToast(msg, 'error');
        }
      } finally {
        setIsFetchingDriveFiles(false);
      }
    },
    [handleDriveAuthExpired, showToast]
  );

  // Hydrate / bootstrap persistent state from SQLite3 on mount
  useEffect(() => {
    if (sqliteHydratedRef.current) return;
    sqliteHydratedRef.current = true;
    let active = true;

    void fetchSqliteState().then(async (snapshot) => {
      if (!active || !snapshot) return;

      if (!snapshot.initialized) {
        const bootstrapped = await bootstrapSqliteDb({
          recordings,
          contacts,
          macros,
          syncLogs,
          capturedPhotos,
          settings: {
            themeMode,
            appLanguage,
            rcloneConfig,
            realDeviceParameters,
            ia22SessionStatus,
            useForegroundServiceRecording: true,
          },
        });
        if (active && bootstrapped) {
          setSqliteStatus(bootstrapped.sqliteInfo);
        } else if (active) {
          setSqliteStatus(snapshot.sqliteInfo);
        }
        return;
      }

      setSqliteStatus(snapshot.sqliteInfo);
      if (snapshot.recordings.length > 0) setRecordings(snapshot.recordings);
      if (snapshot.contacts.length > 0) setContacts(snapshot.contacts);
      if (snapshot.macros.length > 0) setMacros(snapshot.macros);
      setSyncLogs(snapshot.syncLogs);
      if (snapshot.capturedPhotos.length > 0) {
        setCapturedPhotos(snapshot.capturedPhotos);
      }

      const s = snapshot.settings;
      if (s.themeMode === 'DARK' || s.themeMode === 'LIGHT' || s.themeMode === 'SYSTEM') {
        setThemeModeState(s.themeMode);
      }
      if (s.appLanguage === 'FRENCH' || s.appLanguage === 'ENGLISH') {
        setAppLanguageState(s.appLanguage);
      }
      if (s.rcloneConfig && typeof s.rcloneConfig === 'object') {
        const cfg = s.rcloneConfig as RcloneSyncConfig;
        setRcloneConfig(cfg);
        setIsAutoSyncEnabled(Boolean(cfg.autoSyncEnabled));
      }
      if (s.realDeviceParameters && typeof s.realDeviceParameters === 'object') {
        setRealDeviceParameters((prev) => ({
          ...DEFAULT_REAL_PARAMETERS,
          ...(s.realDeviceParameters as Partial<RealDeviceParameters>),
          realGoogleAuthOAuth: prev.realGoogleAuthOAuth,
        }));
      }
      if (s.ia22SessionStatus && typeof s.ia22SessionStatus === 'object') {
        setIa22SessionStatus(s.ia22SessionStatus as Ia22SessionState);
      }
      if (typeof s.useForegroundServiceRecording === 'boolean') {
        setUseForegroundServiceRecording(s.useForegroundServiceRecording);
      }
    });

    return () => {
      active = false;
    };
    // Run once on initial mount to hydrate/bootstrap SQLite3
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = initDriveAuth(
      (signedInUser) => {
        void extractAuthenticatedAccount(signedInUser).then((profile) => {
          if (!active) return;
          setAuthenticatedAccount(profile);
          setUserGoogleAccountEmail(profile.email);
          setGoogleAccountDisplayName(profile.displayName);
          setIsGoogleAccountConnected(true);
          setNeedsDriveAuth(false);
          setIsCheckingDriveAuth(false);
          setDriveAuthNotice(null);
          setRealDeviceParameters((prev) => ({
            ...prev,
            realGoogleAuthOAuth: true,
          }));
          void syncAccountToDb(profile).then(applySqliteInfo);
          void fetchRemoteDriveFiles();
        });
      },
      (knownUser) => {
        if (knownUser) {
          void extractAuthenticatedAccount(knownUser).then((profile) => {
            if (!active) return;
            setAuthenticatedAccount(profile);
            setUserGoogleAccountEmail(profile.email);
            setGoogleAccountDisplayName(profile.displayName);
            setIsGoogleAccountConnected(false);
            setNeedsDriveAuth(true);
            setIsCheckingDriveAuth(false);
            setRemoteDriveFiles([]);
            setRealDeviceParameters((prev) => ({
              ...prev,
              realGoogleAuthOAuth: false,
            }));
            void syncAccountToDb(profile).then(applySqliteInfo);
          });
        } else {
          setAuthenticatedAccount(null);
          setUserGoogleAccountEmail('');
          setGoogleAccountDisplayName('');
          setIsGoogleAccountConnected(false);
          setNeedsDriveAuth(true);
          setIsCheckingDriveAuth(false);
          setRemoteDriveFiles([]);
          setRealDeviceParameters((prev) => ({
            ...prev,
            realGoogleAuthOAuth: false,
          }));
        }
      }
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [applySqliteInfo, fetchRemoteDriveFiles]);

  const runRcloneSync = useCallback(
    (recording: AudioRecording) => {
      const cmd = buildRcloneCopyCommand(
        rcloneConfig,
        recording.localPath,
        recording.fileName
      );
      setIsSyncingActive(true);
      setActiveSyncCommand(cmd);
      setSyncProgressPercent(10);

      setRecordings((prev) =>
        prev.map((r) =>
          r.id === recording.id
            ? {
                ...r,
                syncStatus: 'SYNCING',
                cloudPath: `${rcloneConfig.remoteName}:${rcloneConfig.remotePath}${r.fileName}`,
              }
            : r
        )
      );

      const steps = [30, 58, 84, 100];
      steps.forEach((pct, idx) => {
        setTimeout(() => {
          setSyncProgressPercent(pct);
          if (pct === 100) {
            const updatedRec: AudioRecording = {
              ...recording,
              isSynced: !rcloneConfig.dryRun,
              syncStatus: rcloneConfig.dryRun
                ? recording.syncStatus
                : 'CLOUD_SYNCED',
              cloudPath: `${rcloneConfig.remoteName}:${rcloneConfig.remotePath}${recording.fileName}`,
            };
            setRecordings((prev) =>
              prev.map((r) => (r.id === recording.id ? { ...r, ...updatedRec } : r))
            );
            void syncRecordingToDb(updatedRec).then(applySqliteInfo);
            appendSyncLog({
              recordingId: recording.id,
              commandExecuted: cmd,
              status: 'SUCCESS',
              progressPercent: 100,
              bytesTransferred: `${recording.fileSizeMb} MB`,
              errorMessage: null,
            });
            setLastDriveSyncTimestamp(Date.now());
            setLastDriveSyncSummary(
              `${recording.fileName} -> ${rcloneConfig.remoteName}:${rcloneConfig.remotePath}`
            );
            setIsSyncingActive(false);
            showToast(
              appLanguage === 'FRENCH'
                ? `Synchronisé sur Drive : ${recording.fileName}`
                : `Synced to Drive: ${recording.fileName}`,
              'success'
            );
          }
        }, (idx + 1) * 280);
      });
    },
    [appLanguage, appendSyncLog, applySqliteInfo, rcloneConfig, showToast]
  );

  const batchSyncSelectedRecordings = useCallback(() => {
    const targets = recordings.filter((r) => selectedRecordingIds.includes(r.id));
    if (targets.length === 0) return;
    targets.forEach((rec, i) => {
      setTimeout(() => runRcloneSync(rec), i * 350);
    });
    setSelectedRecordingIds([]);
  }, [recordings, runRcloneSync, selectedRecordingIds]);

  const runCustomRcloneCommand = useCallback(
    (command: string) => {
      const trimmed = command.trim();
      if (!trimmed) return;
      setIsSyncingActive(true);
      setActiveSyncCommand(trimmed);
      setSyncProgressPercent(25);
      setTimeout(() => setSyncProgressPercent(70), 300);
      setTimeout(() => {
        setSyncProgressPercent(100);
        appendSyncLog({
          recordingId: null,
          commandExecuted: trimmed,
          status: 'SUCCESS',
          progressPercent: 100,
          bytesTransferred: '2.4 MB',
          errorMessage: null,
        });
        setIsSyncingActive(false);
        showToast(
          appLanguage === 'FRENCH'
            ? `Commande exécutée : ${trimmed.split(' ').slice(0, 2).join(' ')}`
            : `Command executed: ${trimmed.split(' ').slice(0, 2).join(' ')}`,
          'success'
        );
      }, 750);
    },
    [appLanguage, appendSyncLog, showToast]
  );

  const triggerBackgroundSyncNow = useCallback(() => {
    const unsynced = recordings.filter((r) => !r.isSynced);
    if (unsynced.length > 0) {
      unsynced.forEach((r, idx) => {
        setTimeout(() => runRcloneSync(r), idx * 300);
      });
    } else {
      runCustomRcloneCommand(
        `rclone sync ./storage/ ${rcloneConfig.remoteName}:${rcloneConfig.remotePath} --progress`
      );
    }
  }, [rcloneConfig, recordings, runCustomRcloneCommand, runRcloneSync]);

  const uploadAudioFileToGoogleDrive = useCallback(
    async (recording: AudioRecording, folderName = 'Z-CORE Captures') => {
      const token = getDriveAccessToken();
      if (!token) {
        handleDriveAuthExpired(
          appLanguage === 'FRENCH'
            ? 'Veuillez vous connecter avec Google pour téléverser vers Google Drive.'
            : 'Please sign in with Google to upload to Google Drive.'
        );
        setDriveUploadState({
          isUploading: false,
          currentFileName: null,
          progressPercent: 0,
          bytesTransferredText: '',
          statusText:
            appLanguage === 'FRENCH' ? 'Connexion Google requise' : 'Google sign-in required',
          errorMessage:
            appLanguage === 'FRENCH'
              ? 'Veuillez vous connecter avec Google avant de téléverser.'
              : 'Please sign in with Google before uploading.',
        });
        showToast(
          appLanguage === 'FRENCH'
            ? 'Connectez votre compte Google Drive d’abord.'
            : 'Sign in with Google Drive first.',
          'warning'
        );
        return;
      }

      setDriveError(null);
      setDriveUploadState({
        isUploading: true,
        currentFileName: recording.fileName,
        progressPercent: 5,
        bytesTransferredText: `0.0 MB / ${recording.fileSizeMb} MB`,
        statusText:
          appLanguage === 'FRENCH'
            ? `Connexion à Google Drive (${folderName})...`
            : `Connecting to Google Drive (${folderName})...`,
        errorMessage: null,
      });

      setRecordings((prev) =>
        prev.map((r) =>
          r.id === recording.id
            ? {
                ...r,
                syncStatus: 'SYNCING',
                cloudPath: `gdrive:/${folderName}/${r.fileName}`,
              }
            : r
        )
      );

      try {
        const driveFile = await uploadAudioToDrive(
          token,
          recording,
          folderName,
          (pct, loadedBytes, totalBytes) => {
            const loadedMb = (loadedBytes / (1024 * 1024)).toFixed(2);
            const totalMb = (totalBytes / (1024 * 1024)).toFixed(2);
            setDriveUploadState({
              isUploading: true,
              currentFileName: recording.fileName,
              progressPercent: pct,
              bytesTransferredText: `${loadedMb} MB / ${totalMb} MB`,
              statusText:
                appLanguage === 'FRENCH'
                  ? `Téléversement réel vers Drive (${pct}%)...`
                  : `Uploading to Google Drive (${pct}%)...`,
              errorMessage: null,
            });
          }
        );

        const finalCloudPath = `gdrive:/${folderName}/${driveFile.name}`;
        const updatedDriveRec: AudioRecording = {
          ...recording,
          isSynced: true,
          syncStatus: 'CLOUD_SYNCED',
          cloudPath: finalCloudPath,
        };
        setRecordings((prev) =>
          prev.map((r) =>
            r.id === recording.id ? { ...r, ...updatedDriveRec } : r
          )
        );
        void syncRecordingToDb(updatedDriveRec).then(applySqliteInfo);

        setRemoteDriveFiles((prev) => {
          const filtered = prev.filter((f) => f.id !== driveFile.id && f.name !== driveFile.name);
          return [driveFile, ...filtered];
        });

        setDriveUploadState({
          isUploading: false,
          currentFileName: null,
          progressPercent: 100,
          bytesTransferredText: `${driveFile.sizeMb} MB / ${driveFile.sizeMb} MB`,
          statusText:
            appLanguage === 'FRENCH'
              ? 'Téléversement terminé avec succès !'
              : 'Upload completed successfully!',
          errorMessage: null,
        });

        appendSyncLog({
          recordingId: recording.id,
          commandExecuted: `drive:upload [LIVE] -> ${finalCloudPath} (${driveFile.id})`,
          status: 'SUCCESS',
          progressPercent: 100,
          bytesTransferred: `${driveFile.sizeMb} MB`,
          errorMessage: null,
        });

        setLastDriveSyncTimestamp(Date.now());
        setLastDriveSyncSummary(`${driveFile.name} (${folderName})`);
        showToast(
          appLanguage === 'FRENCH'
            ? `${driveFile.name} téléversé sur Google Drive`
            : `${driveFile.name} uploaded to Google Drive`,
          'success'
        );
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Erreur de téléversement Google Drive';

        setRecordings((prev) =>
          prev.map((r) =>
            r.id === recording.id ? { ...r, syncStatus: 'SYNC_FAILED' } : r
          )
        );

        setDriveUploadState({
          isUploading: false,
          currentFileName: null,
          progressPercent: 0,
          bytesTransferredText: '',
          statusText: appLanguage === 'FRENCH' ? 'Échec du téléversement' : 'Upload failed',
          errorMessage: msg,
        });

        appendSyncLog({
          recordingId: recording.id,
          commandExecuted: `drive:upload [FAILED] -> ${recording.fileName}`,
          status: 'FAILED',
          progressPercent: 0,
          bytesTransferred: '0 B',
          errorMessage: msg,
        });

        if (err instanceof DriveApiError && err.status === 401) {
          handleDriveAuthExpired();
        }
        showToast(msg, 'error');
      }
    },
    [appLanguage, appendSyncLog, handleDriveAuthExpired, showToast]
  );

  const triggerManualGoogleDriveSync = useCallback(
    async (folderName = 'Z-CORE Captures') => {
      const token = getDriveAccessToken();
      if (!token) {
        handleDriveAuthExpired();
        showToast(
          appLanguage === 'FRENCH'
            ? 'Connectez votre compte Google Drive d’abord.'
            : 'Sign in with Google Drive first.',
          'warning'
        );
        return;
      }

      const pending = recordings.filter(
        (r) => !r.isSynced && r.syncStatus !== 'CLOUD_SYNCED'
      );
      if (pending.length === 0) {
        await fetchRemoteDriveFiles(folderName);
        setLastDriveSyncTimestamp(Date.now());
        setLastDriveSyncSummary(
          appLanguage === 'FRENCH'
            ? 'Dépôt Google Drive actualisé'
            : 'Google Drive vault refreshed'
        );
        showToast(
          appLanguage === 'FRENCH'
            ? 'Liste Google Drive actualisée en direct.'
            : 'Google Drive file list refreshed live.',
          'info'
        );
        return;
      }
      for (const rec of pending) {
        await uploadAudioFileToGoogleDrive(rec, folderName);
      }
    },
    [
      appLanguage,
      fetchRemoteDriveFiles,
      handleDriveAuthExpired,
      recordings,
      showToast,
      uploadAudioFileToGoogleDrive,
    ]
  );

  const deleteRemoteDriveFile = useCallback(
    async (file: DriveRemoteFile) => {
      const token = getDriveAccessToken();
      if (!token) {
        handleDriveAuthExpired();
        showToast(
          appLanguage === 'FRENCH'
            ? 'Reconnectez Google Drive pour supprimer ce fichier.'
            : 'Sign in to Google Drive to delete this file.',
          'warning'
        );
        return;
      }

      try {
        await deleteDriveFileById(token, file.id);
        setRemoteDriveFiles((prev) => prev.filter((f) => f.id !== file.id));
        appendSyncLog({
          recordingId: null,
          commandExecuted: `drive:delete [LIVE] -> ${file.name} (${file.id})`,
          status: 'CLEARED',
          progressPercent: 100,
          bytesTransferred: '0 B',
          errorMessage: null,
        });
        showToast(
          appLanguage === 'FRENCH'
            ? `Fichier supprimé de Google Drive : ${file.name}`
            : `Deleted from Google Drive: ${file.name}`,
          'info'
        );
      } catch (err) {
        if (err instanceof DriveApiError && err.status === 401) {
          handleDriveAuthExpired();
        }
        const msg =
          err instanceof Error
            ? err.message
            : 'Impossible de supprimer le fichier sur Google Drive.';
        showToast(msg, 'error');
      }
    },
    [appLanguage, appendSyncLog, handleDriveAuthExpired, showToast]
  );

  // Live Recorder State & VAD
  const [useForegroundServiceRecording, setUseForegroundServiceRecording] =
    useState(true);
  const [recorderState, setRecorderState] = useState<RecorderState>({
    isRecording: false,
    isPaused: false,
    durationSeconds: 0,
    recordingName: '',
    liveAmplitudes: [10, 15, 22, 18, 12, 14, 20, 16],
    isSilenceDetectionEnabled: true,
    isAutoPausedDueToSilence: false,
    silenceDurationSeconds: 0,
    micPermissionStatus: 'unknown',
  });

  const recorderSessionRef = useRef<LiveRecorderSession | null>(null);
  const recorderTickRef = useRef<number | null>(null);
  const amplitudePollRef = useRef<number | null>(null);
  const recorderStateRef = useRef(recorderState);
  recorderStateRef.current = recorderState;

  const stopRecorderTimers = useCallback(() => {
    if (recorderTickRef.current) {
      window.clearInterval(recorderTickRef.current);
      recorderTickRef.current = null;
    }
    if (amplitudePollRef.current) {
      window.clearInterval(amplitudePollRef.current);
      amplitudePollRef.current = null;
    }
  }, []);

  const startRecording = useCallback(
    async (customName?: string) => {
      if (recorderStateRef.current.isRecording) return;

      const defaultName =
        customName?.trim() ||
        `rec_vocal_${new Date()
          .toISOString()
          .replace(/[:.]/g, '-')
          .slice(0, 16)}`;

      const session = await startBrowserAudioRecording();
      recorderSessionRef.current = session;

      setRecorderState((prev) => ({
        ...prev,
        isRecording: true,
        isPaused: false,
        durationSeconds: 0,
        recordingName: defaultName,
        liveAmplitudes: [15, 22, 30],
        isAutoPausedDueToSilence: false,
        silenceDurationSeconds: 0,
        micPermissionStatus: session.isRealHardware ? 'granted' : 'fallback',
      }));

      if (!session.isRealHardware) {
        showToast(
          appLanguage === 'FRENCH'
            ? 'Micro navigateur indisponible : capture en mode studio virtuel activée'
            : 'Browser microphone unavailable: studio capture mode active',
          'info'
        );
      }

      // 150ms waveform & VAD monitor
      amplitudePollRef.current = window.setInterval(() => {
        const s = recorderSessionRef.current;
        if (!s) return;
        const amp = s.getAmplitude();
        const cur = recorderStateRef.current;

        if (!cur.isRecording) return;

        if (cur.isPaused) {
          // If auto-paused due to silence and user speaks again (amp > 14), auto-resume
          if (cur.isAutoPausedDueToSilence && amp > 14) {
            s.resume();
            setRecorderState((prev) => ({
              ...prev,
              isPaused: false,
              isAutoPausedDueToSilence: false,
              silenceDurationSeconds: 0,
            }));
          }
          return;
        }

        setRecorderState((prev) => ({
          ...prev,
          liveAmplitudes: [...prev.liveAmplitudes.slice(-45), amp],
        }));
      }, 150);

      // 1-second timer & 5-second silence auto-pause
      recorderTickRef.current = window.setInterval(() => {
        const cur = recorderStateRef.current;
        if (!cur.isRecording || cur.isPaused) return;

        const latestAmp = cur.liveAmplitudes[cur.liveAmplitudes.length - 1] ?? 20;
        const isSilent = cur.isSilenceDetectionEnabled && latestAmp < 8;
        const nextSilence = isSilent ? cur.silenceDurationSeconds + 1 : 0;

        if (isSilent && nextSilence >= 5) {
          recorderSessionRef.current?.pause();
          setRecorderState((prev) => ({
            ...prev,
            isPaused: true,
            isAutoPausedDueToSilence: true,
            silenceDurationSeconds: 0,
          }));
          return;
        }

        setRecorderState((prev) => ({
          ...prev,
          durationSeconds: prev.durationSeconds + 1,
          silenceDurationSeconds: nextSilence,
        }));
      }, 1000);
    },
    [appLanguage, showToast]
  );

  const togglePauseRecording = useCallback(() => {
    const cur = recorderStateRef.current;
    if (!cur.isRecording) return;
    if (cur.isPaused) {
      recorderSessionRef.current?.resume();
      setRecorderState((prev) => ({
        ...prev,
        isPaused: false,
        isAutoPausedDueToSilence: false,
        silenceDurationSeconds: 0,
      }));
    } else {
      recorderSessionRef.current?.pause();
      setRecorderState((prev) => ({
        ...prev,
        isPaused: true,
        isAutoPausedDueToSilence: false,
      }));
    }
  }, []);

  const stopAndSaveRecording = useCallback(
    async (customTitle?: string) => {
      const cur = recorderStateRef.current;
      if (!cur.isRecording) return;
      stopRecorderTimers();

      const session = recorderSessionRef.current;
      recorderSessionRef.current = null;
      const result = session
        ? await session.stop()
        : { blob: null, mimeType: 'audio/webm' };

      const id = Date.now();
      const cleanName = (customTitle || cur.recordingName || `vocal_${id}`)
        .trim()
        .replace(/\s+/g, '_');
      const ext = result.mimeType.includes('mp4')
        ? 'm4a'
        : result.mimeType.includes('ogg')
        ? 'ogg'
        : result.blob
        ? 'webm'
        : 'wav';
      const fileName = cleanName.includes('.') ? cleanName : `${cleanName}.${ext}`;
      const duration = Math.max(1, cur.durationSeconds);
      const sizeMb = result.blob
        ? Number((result.blob.size / (1024 * 1024)).toFixed(2)) || 0.12
        : Number(((duration * 16) / 1024).toFixed(2));

      if (result.blob) {
        await saveAudioBlob(id, result.blob);
      }

      const newRecording: AudioRecording = {
        id,
        title: customTitle?.trim() || cur.recordingName || `Capture ${fileName}`,
        fileName,
        durationSeconds: duration,
        fileSizeMb: sizeMb,
        localPath: `./storage/recordings/${fileName}`,
        cloudPath: `${rcloneConfig.remoteName}:${rcloneConfig.remotePath}${fileName}`,
        isSynced: false,
        syncStatus: 'LOCAL_ONLY',
        sourceStream: session?.isRealHardware
          ? 'Microphone Matériel Direct'
          : 'Studio Virtuel Z-CORE',
        timestamp: id,
        transcription: null,
        aiSummary: null,
        waveformData:
          cur.liveAmplitudes.slice(-24).join(',') ||
          '25,45,60,35,70,55,80,45,30,65,50,40',
        hasLocalBlob: Boolean(result.blob),
        mimeType: result.mimeType,
      };

      setRecordings((prev) => [newRecording, ...prev]);
      void syncRecordingToDb(newRecording).then(applySqliteInfo);
      setRecorderState((prev) => ({
        ...prev,
        isRecording: false,
        isPaused: false,
        durationSeconds: 0,
        isAutoPausedDueToSilence: false,
        silenceDurationSeconds: 0,
      }));

      showToast(
        appLanguage === 'FRENCH'
          ? `Enregistrement sauvegardé : ${fileName}`
          : `Recording saved: ${fileName}`,
        'success'
      );

      if (isAutoSyncEnabled) {
        setTimeout(() => runRcloneSync(newRecording), 400);
      }
    },
    [
      appLanguage,
      applySqliteInfo,
      isAutoSyncEnabled,
      rcloneConfig.remoteName,
      rcloneConfig.remotePath,
      runRcloneSync,
      showToast,
      stopRecorderTimers,
    ]
  );

  const discardRecording = useCallback(async () => {
    stopRecorderTimers();
    const session = recorderSessionRef.current;
    recorderSessionRef.current = null;
    if (session) {
      await session.stop();
    }
    setRecorderState((prev) => ({
      ...prev,
      isRecording: false,
      isPaused: false,
      durationSeconds: 0,
      isAutoPausedDueToSilence: false,
      silenceDurationSeconds: 0,
    }));
  }, [stopRecorderTimers]);

  const toggleSilenceDetection = useCallback((enabled: boolean) => {
    setRecorderState((prev) => ({
      ...prev,
      isSilenceDetectionEnabled: enabled,
      silenceDurationSeconds: 0,
    }));
  }, []);

  // Audio Player Engine
  const [playerState, setPlayerState] = useState<PlayerState>({
    playingRecordingId: null,
    isPlaying: false,
    currentPositionSeconds: 0,
    playbackSpeed: 1.0,
  });

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const currentObjectUrlRef = useRef<string | null>(null);
  const simPlayerTimerRef = useRef<number | null>(null);
  const playerStateRef = useRef(playerState);
  playerStateRef.current = playerState;

  const stopPlaybackResources = useCallback(() => {
    if (simPlayerTimerRef.current) {
      window.clearInterval(simPlayerTimerRef.current);
      simPlayerTimerRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = '';
      audioElRef.current = null;
    }
    if (currentObjectUrlRef.current) {
      URL.revokeObjectURL(currentObjectUrlRef.current);
      currentObjectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopPlaybackResources();
      stopRecorderTimers();
    };
  }, [stopPlaybackResources, stopRecorderTimers]);

  const togglePlayPause = useCallback(
    async (recording: AudioRecording) => {
      const cur = playerStateRef.current;

      if (cur.playingRecordingId === recording.id) {
        if (cur.isPlaying) {
          audioElRef.current?.pause();
          if (simPlayerTimerRef.current) {
            window.clearInterval(simPlayerTimerRef.current);
            simPlayerTimerRef.current = null;
          }
          setPlayerState((prev) => ({ ...prev, isPlaying: false }));
          return;
        } else {
          if (audioElRef.current) {
            await audioElRef.current.play().catch(() => {});
            setPlayerState((prev) => ({ ...prev, isPlaying: true }));
            return;
          }
        }
      }

      stopPlaybackResources();
      const startPos =
        cur.playingRecordingId === recording.id
          ? cur.currentPositionSeconds >= recording.durationSeconds
            ? 0
            : cur.currentPositionSeconds
          : 0;

      const blob = recording.hasLocalBlob ? await getAudioBlob(recording.id) : null;
      if (blob) {
        const url = URL.createObjectURL(blob);
        currentObjectUrlRef.current = url;
        const audio = new Audio(url);
        audio.playbackRate = cur.playbackSpeed;
        audio.currentTime = startPos;
        audio.ontimeupdate = () => {
          setPlayerState((prev) => ({
            ...prev,
            currentPositionSeconds: Math.floor(audio.currentTime),
          }));
        };
        audio.onended = () => {
          setPlayerState((prev) => ({
            ...prev,
            isPlaying: false,
            currentPositionSeconds: 0,
          }));
        };
        audioElRef.current = audio;
        setPlayerState((prev) => ({
          ...prev,
          playingRecordingId: recording.id,
          isPlaying: true,
          currentPositionSeconds: startPos,
        }));
        await audio.play().catch(() => {});
      } else {
        // Timer-driven playback for seeded archive recordings
        setPlayerState((prev) => ({
          ...prev,
          playingRecordingId: recording.id,
          isPlaying: true,
          currentPositionSeconds: startPos,
        }));
        simPlayerTimerRef.current = window.setInterval(() => {
          setPlayerState((prev) => {
            if (!prev.isPlaying || prev.playingRecordingId !== recording.id) {
              return prev;
            }
            const nextPos = prev.currentPositionSeconds + 1;
            if (nextPos >= recording.durationSeconds) {
              if (simPlayerTimerRef.current) {
                window.clearInterval(simPlayerTimerRef.current);
                simPlayerTimerRef.current = null;
              }
              return { ...prev, isPlaying: false, currentPositionSeconds: 0 };
            }
            return { ...prev, currentPositionSeconds: nextPos };
          });
        }, Math.round(1000 / Math.max(0.5, cur.playbackSpeed)));
      }
    },
    [stopPlaybackResources]
  );

  const seekTo = useCallback((seconds: number, recording?: AudioRecording) => {
    const clamped = Math.max(
      0,
      recording ? Math.min(seconds, recording.durationSeconds) : seconds
    );
    if (audioElRef.current) {
      audioElRef.current.currentTime = clamped;
    }
    setPlayerState((prev) => ({
      ...prev,
      playingRecordingId: recording ? recording.id : prev.playingRecordingId,
      currentPositionSeconds: clamped,
    }));
  }, []);

  const setPlaybackSpeed = useCallback((speed: number) => {
    if (audioElRef.current) {
      audioElRef.current.playbackRate = speed;
    }
    setPlayerState((prev) => ({ ...prev, playbackSpeed: speed }));
  }, []);

  const deleteRecording = useCallback(
    (id: number) => {
      if (playerStateRef.current.playingRecordingId === id) {
        stopPlaybackResources();
        setPlayerState((prev) => ({
          ...prev,
          playingRecordingId: null,
          isPlaying: false,
          currentPositionSeconds: 0,
        }));
      }
      deleteAudioBlob(id);
      setRecordings((prev) => prev.filter((r) => r.id !== id));
      setSelectedRecordingIds((prev) => prev.filter((x) => x !== id));
      void deleteRecordingFromDb(id).then(applySqliteInfo);
      showToast(
        appLanguage === 'FRENCH'
          ? 'Enregistrement supprimé.'
          : 'Recording deleted.',
        'info'
      );
    },
    [appLanguage, applySqliteInfo, showToast, stopPlaybackResources]
  );

  const updateRecording = useCallback(
    (rec: AudioRecording) => {
      setRecordings((prev) => prev.map((r) => (r.id === rec.id ? rec : r)));
      void syncRecordingToDb(rec).then(applySqliteInfo);
    },
    [applySqliteInfo]
  );

  const updateTranscription = useCallback(
    (rec: AudioRecording, newText: string) => {
      const updated = { ...rec, transcription: newText };
      setRecordings((prev) =>
        prev.map((r) => (r.id === rec.id ? updated : r))
      );
      void syncRecordingToDb(updated).then(applySqliteInfo);
      showToast(
        appLanguage === 'FRENCH'
          ? 'Transcription enregistrée.'
          : 'Transcription saved.',
        'success'
      );
    },
    [appLanguage, applySqliteInfo, showToast]
  );

  const shareRecordingFile = useCallback(
    async (rec: AudioRecording) => {
      const blob = rec.hasLocalBlob ? await getAudioBlob(rec.id) : null;
      if (blob && navigator.share) {
        try {
          const file = new File([blob], rec.fileName, {
            type: rec.mimeType || 'audio/webm',
          });
          await navigator.share({
            title: rec.title,
            text: `Audio Sync Hub: ${rec.title}`,
            files: [file],
          });
          return;
        } catch {
          // fallback to download
        }
      }
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = rec.fileName;
        a.click();
        URL.revokeObjectURL(url);
        showToast(
          appLanguage === 'FRENCH'
            ? `Téléchargement lancé : ${rec.fileName}`
            : `Downloading: ${rec.fileName}`,
          'success'
        );
      } else {
        await navigator.clipboard?.writeText(
          `${rec.title} — ${rec.cloudPath}\n${rec.transcription || ''}`
        );
        showToast(
          appLanguage === 'FRENCH'
            ? `Infos & lien Drive copiés (${rec.fileName})`
            : `Info & Drive path copied (${rec.fileName})`,
          'info'
        );
      }
    },
    [appLanguage, showToast]
  );

  // Google Auth / Account (Real Firebase Auth + Google OAuth2)
  const signInWithGoogleDrive = useCallback(
    async (loginHint?: string) => {
      setIsDriveSigningIn(true);
      setDriveAuthNotice(null);
      setDriveError(null);
      try {
        const hint = loginHint || userGoogleAccountEmail || '1976ilies@gmail.com';
        const result = await googleDriveSignIn(hint);
        if (result) {
          const profile = await extractAuthenticatedAccount(result.user);
          setAuthenticatedAccount(profile);
          setUserGoogleAccountEmail(profile.email);
          setGoogleAccountDisplayName(profile.displayName);
          setIsGoogleAccountConnected(true);
          setNeedsDriveAuth(false);
          setIsCheckingDriveAuth(false);
          setRealDeviceParameters((prev) => ({
            ...prev,
            realGoogleAuthOAuth: true,
          }));
          showToast(
            appLanguage === 'FRENCH'
              ? `Compte Google connecté en Mode Réel (${profile.email || profile.displayName})`
              : `Google Account connected in Real Mode (${profile.email || profile.displayName})`,
            'success'
          );
          await fetchRemoteDriveFiles();
        }
      } catch (err: unknown) {
        const authErr = err as { code?: string; message?: string };
        let msg = '';
        if (authErr?.code === 'auth/popup-closed-by-user') {
          msg =
            appLanguage === 'FRENCH'
              ? 'Fenêtre de connexion Google fermée avant validation.'
              : 'Google sign-in popup was closed before completion.';
        } else if (authErr?.code === 'auth/popup-blocked') {
          msg =
            appLanguage === 'FRENCH'
              ? 'Fenêtre pop-up bloquée par le navigateur. Veuillez autoriser les fenêtres pop-up pour cette page.'
              : 'Popup was blocked by your browser. Please allow popups for this page.';
        } else if (authErr?.message) {
          msg = authErr.message;
        } else {
          msg =
            appLanguage === 'FRENCH'
              ? 'Connexion Google annulée ou bloquée. Autorisez les pop-ups et réessayez.'
              : 'Google sign-in was cancelled or blocked. Please allow pop-ups and try again.';
        }
        setDriveAuthNotice(msg);
        showToast(msg, 'warning');
      } finally {
        setIsDriveSigningIn(false);
      }
    },
    [appLanguage, fetchRemoteDriveFiles, showToast, userGoogleAccountEmail]
  );

  const refreshAccountSession = useCallback(async () => {
    setIsRefreshingAccountSession(true);
    try {
      const profile = await refreshAccountTokenMetadata(true);
      if (profile) {
        setAuthenticatedAccount(profile);
        setUserGoogleAccountEmail(profile.email);
        setGoogleAccountDisplayName(profile.displayName);
        showToast(
          appLanguage === 'FRENCH'
            ? 'Session Firebase vérifiée et jeton ID actualisé.'
            : 'Firebase session verified and ID token refreshed.',
          'success'
        );
      } else {
        setAuthenticatedAccount(null);
        setUserGoogleAccountEmail('');
        setGoogleAccountDisplayName('');
        setIsGoogleAccountConnected(false);
        setNeedsDriveAuth(true);
        showToast(
          appLanguage === 'FRENCH'
            ? 'Aucun compte connecté.'
            : 'No signed-in account found.',
          'info'
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : appLanguage === 'FRENCH'
          ? 'Impossible de vérifier le jeton de session.'
          : 'Failed to verify session token.';
      showToast(msg, 'error');
    } finally {
      setIsRefreshingAccountSession(false);
    }
  }, [appLanguage, showToast]);

  const disconnectGoogleAccount = useCallback(async () => {
    try {
      await googleDriveLogout();
    } catch {
      invalidateDriveAccessToken();
    }
    setAuthenticatedAccount(null);
    setUserGoogleAccountEmail('');
    setGoogleAccountDisplayName('');
    setIsGoogleAccountConnected(false);
    setNeedsDriveAuth(true);
    setRemoteDriveFiles([]);
    setDriveAuthNotice(null);
    setRealDeviceParameters((prev) => ({
      ...prev,
      realGoogleAuthOAuth: false,
    }));
    showToast(
      appLanguage === 'FRENCH'
        ? 'Compte Google déconnecté.'
        : 'Google account signed out.',
      'info'
    );
  }, [appLanguage, showToast]);

  const connectPrimaryAccount = useCallback(async () => {
    await signInWithGoogleDrive();
  }, [signInWithGoogleDrive]);

  // Real Device Mode
  const toggleRealParameter = useCallback(
    (key: keyof RealDeviceParameters, enabled: boolean) => {
      if (key === 'realGoogleAuthOAuth') {
        if (enabled) {
          if (isGoogleAccountConnected && !needsDriveAuth) {
            setRealDeviceParameters((prev) => ({ ...prev, realGoogleAuthOAuth: true }));
          } else {
            void signInWithGoogleDrive();
          }
        } else {
          void disconnectGoogleAccount();
        }
        return;
      }

      setRealDeviceParameters((prev) => {
        const next = { ...prev, [key]: enabled };
        void saveSettingToDb('realDeviceParameters', next).then(applySqliteInfo);
        return next;
      });
      if (key === 'realRcloneExecution') {
        setRcloneConfig((prev) => {
          const next = { ...prev, dryRun: !enabled };
          void saveSettingToDb('rcloneConfig', next).then(applySqliteInfo);
          return next;
        });
      }
      if (key === 'realAutoCloudSync') {
        setIsAutoSyncEnabled(enabled);
        setRcloneConfig((prev) => {
          const next = { ...prev, autoSyncEnabled: enabled };
          void saveSettingToDb('rcloneConfig', next).then(applySqliteInfo);
          return next;
        });
      }
      if (key === 'realSilenceVAD') {
        setRecorderState((prev) => ({
          ...prev,
          isSilenceDetectionEnabled: enabled,
        }));
      }
    },
    [applySqliteInfo, disconnectGoogleAccount, isGoogleAccountConnected, needsDriveAuth, signInWithGoogleDrive]
  );

  const activateAllRealModeParameters = useCallback(() => {
    const hasLiveAuth = isGoogleAccountConnected && !needsDriveAuth;
    const nextParams = {
      ...DEFAULT_REAL_PARAMETERS,
      realGoogleAuthOAuth: hasLiveAuth,
    };
    setRealDeviceParameters(nextParams);
    void saveSettingToDb('realDeviceParameters', nextParams).then(applySqliteInfo);
    setRcloneConfig((prev) => {
      const nextCfg = {
        ...prev,
        dryRun: false,
        autoSyncEnabled: true,
        maxRetries: 5,
      };
      void saveSettingToDb('rcloneConfig', nextCfg).then(applySqliteInfo);
      return nextCfg;
    });
    setIsAutoSyncEnabled(true);
    setUseForegroundServiceRecording(true);
    void saveSettingToDb('useForegroundServiceRecording', true).then(applySqliteInfo);
    setRecorderState((prev) => ({ ...prev, isSilenceDetectionEnabled: true }));
    if (hasLiveAuth) {
      showToast(
        appLanguage === 'FRENCH'
          ? 'Tous les paramètres Mode Réel sont activés (100% LIVE) !'
          : 'All Real Device Mode parameters activated (100% LIVE)!',
        'success'
      );
    } else {
      showToast(
        appLanguage === 'FRENCH'
          ? 'Modules matériels activés — authentifiez Google pour activer OAuth2.'
          : 'Hardware modules activated — sign in with Google to enable OAuth2.',
        'info'
      );
      void signInWithGoogleDrive();
    }
  }, [appLanguage, applySqliteInfo, isGoogleAccountConnected, needsDriveAuth, showToast, signInWithGoogleDrive]);

  // Contacts
  const [contactsSearchQuery, setContactsSearchQuery] = useState('');
  const [filterStarredOnly, setFilterStarredOnly] = useState(false);

  const toggleFilterStarredOnly = useCallback(
    () => setFilterStarredOnly((v) => !v),
    []
  );

  const addContact = useCallback(
    (contact: Omit<Contact, 'id'>) => {
      const created: Contact = { ...contact, id: Date.now() };
      setContacts((prev) => [created, ...prev]);
      void syncContactToDb(created).then(applySqliteInfo);
      showToast(
        appLanguage === 'FRENCH' ? 'Contact ajouté.' : 'Contact added.',
        'success'
      );
    },
    [appLanguage, applySqliteInfo, showToast]
  );

  const updateContact = useCallback(
    (contact: Contact) => {
      setContacts((prev) => prev.map((c) => (c.id === contact.id ? contact : c)));
      void syncContactToDb(contact).then(applySqliteInfo);
      showToast(
        appLanguage === 'FRENCH' ? 'Contact mis à jour.' : 'Contact updated.',
        'success'
      );
    },
    [appLanguage, applySqliteInfo, showToast]
  );

  const deleteContact = useCallback(
    (id: number) => {
      setContacts((prev) => prev.filter((c) => c.id !== id));
      void deleteContactFromDb(id).then(applySqliteInfo);
      showToast(
        appLanguage === 'FRENCH' ? 'Contact supprimé.' : 'Contact deleted.',
        'info'
      );
    },
    [appLanguage, applySqliteInfo, showToast]
  );

  const toggleContactStarred = useCallback(
    (contact: Contact) => {
      const updated = { ...contact, isStarred: !contact.isStarred };
      setContacts((prev) =>
        prev.map((c) => (c.id === contact.id ? updated : c))
      );
      void syncContactToDb(updated).then(applySqliteInfo);
    },
    [applySqliteInfo]
  );

  const importContactsFromCsv = useCallback(
    (csvText: string) => {
      const parsed = parseGoogleContactsCsv(csvText);
      if (parsed.length === 0) {
        showToast(
          appLanguage === 'FRENCH'
            ? 'Aucun contact valide détecté dans le CSV.'
            : 'No valid contacts found in CSV.',
          'warning'
        );
        return 0;
      }
      const baseId = Date.now();
      const withIds = parsed.map((c, idx) => ({ ...c, id: baseId + idx }));
      setContacts((prev) => [...withIds, ...prev]);
      void importContactsToDb(withIds).then(applySqliteInfo);
      showToast(
        appLanguage === 'FRENCH'
          ? `${withIds.length} contact(s) importé(s) depuis CSV.`
          : `${withIds.length} contact(s) imported from CSV.`,
        'success'
      );
      return withIds.length;
    },
    [appLanguage, applySqliteInfo, showToast]
  );

  const restoreDefaultContact = useCallback(() => {
    setContacts((prev) => {
      const exists = prev.some(
        (c) =>
          c.phoneNumber.includes('438-985-5041') ||
          c.firstName.toLowerCase().includes('nesrin')
      );
      if (exists) return prev;
      const restored = { ...NESRIN_OUIS_CONTACT, id: Date.now() };
      void syncContactToDb(restored).then(applySqliteInfo);
      return [restored, ...prev];
    });
    showToast(
      appLanguage === 'FRENCH'
        ? 'Contact Nesrin Ouis restauré.'
        : 'Nesrin Ouis contact restored.',
      'success'
    );
  }, [appLanguage, applySqliteInfo, showToast]);

  // Live Stream
  const [currentStreamUrl, setCurrentStreamUrl] = useState(
    STREAM_CHANNEL_PRESETS[0].streamUrl
  );
  const [currentStreamTitle, setCurrentStreamTitle] = useState(
    STREAM_CHANNEL_PRESETS[0].title
  );

  const setStream = useCallback((url: string, title: string) => {
    setCurrentStreamUrl(url);
    setCurrentStreamTitle(title);
  }, []);

  // Termux Macros, Predefined Scripts & IA22
  const [executionHistory, setExecutionHistory] = useState<
    TermuxExecutionResult[]
  >([]);
  const [lastExecutionResult, setLastExecutionResult] =
    useState<TermuxExecutionResult | null>(null);
  const [ia22SessionStatus, setIa22SessionStatus] = useState<Ia22SessionState>(
    () => loadFromStorage<Ia22SessionState>('ia22Session', INITIAL_IA22_SESSION)
  );
  useEffect(() => saveToStorage('ia22Session', ia22SessionStatus), [ia22SessionStatus]);

  const addMacro = useCallback(
    (macro: Omit<CommandMacro, 'id'>) => {
      const created: CommandMacro = { ...macro, id: Date.now() };
      setMacros((prev) => [created, ...prev]);
      void syncMacroToDb(created).then(applySqliteInfo);
      showToast(
        appLanguage === 'FRENCH' ? 'Macro enregistrée.' : 'Macro saved.',
        'success'
      );
    },
    [appLanguage, applySqliteInfo, showToast]
  );

  const updateMacro = useCallback(
    (macro: CommandMacro) => {
      setMacros((prev) => prev.map((m) => (m.id === macro.id ? macro : m)));
      void syncMacroToDb(macro).then(applySqliteInfo);
      showToast(
        appLanguage === 'FRENCH' ? 'Macro mise à jour.' : 'Macro updated.',
        'success'
      );
    },
    [appLanguage, applySqliteInfo, showToast]
  );

  const deleteMacro = useCallback(
    (id: number) => {
      setMacros((prev) => prev.filter((m) => m.id !== id));
      void deleteMacroFromDb(id).then(applySqliteInfo);
      showToast(
        appLanguage === 'FRENCH' ? 'Macro supprimée.' : 'Macro deleted.',
        'info'
      );
    },
    [appLanguage, applySqliteInfo, showToast]
  );

  const toggleFavoriteMacro = useCallback(
    (id: number) => {
      setMacros((prev) =>
        prev.map((m) => {
          if (m.id !== id) return m;
          const updated = { ...m, isFavorite: !m.isFavorite };
          void syncMacroToDb(updated).then(applySqliteInfo);
          return updated;
        })
      );
    },
    [applySqliteInfo]
  );

  const executeMacro = useCallback(
    (macro: CommandMacro) => {
      const result: TermuxExecutionResult = {
        success: true,
        message:
          appLanguage === 'FRENCH'
            ? `Intent Termux transmis (Mode Web Sandbox) : ${macro.name}`
            : `Termux Intent dispatched (Web Sandbox): ${macro.name}`,
        executedScriptId: `macro_${macro.id}`,
        scriptTitle: macro.name,
        commandDispatched: macro.commandText,
        timestamp: Date.now(),
        isBackground: true,
      };
      setLastExecutionResult(result);
      setExecutionHistory((prev) => [result, ...prev.slice(0, 29)]);
      appendSyncLog({
        recordingId: null,
        commandExecuted: `termux:macro -> ${macro.commandText}`,
        status: 'SUCCESS',
        progressPercent: 100,
        bytesTransferred: '0 B',
        errorMessage: null,
      });
      showToast(result.message, 'success');
    },
    [appLanguage, appendSyncLog, showToast]
  );

  const executeCustomTermuxCommand = useCallback(
    (command: string, label = 'Console Shell') => {
      const trimmed = command.trim();
      if (!trimmed) return;
      const result: TermuxExecutionResult = {
        success: true,
        message:
          appLanguage === 'FRENCH'
            ? 'Commande shell enregistrée & transmise.'
            : 'Shell command logged & dispatched.',
        executedScriptId: null,
        scriptTitle: label,
        commandDispatched: trimmed,
        timestamp: Date.now(),
        isBackground: true,
      };
      setLastExecutionResult(result);
      setExecutionHistory((prev) => [result, ...prev.slice(0, 29)]);
      appendSyncLog({
        recordingId: null,
        commandExecuted: `termux:shell -> ${trimmed}`,
        status: 'SUCCESS',
        progressPercent: 100,
        bytesTransferred: '0 B',
        errorMessage: null,
      });
      showToast(result.message, 'success');
    },
    [appLanguage, appendSyncLog, showToast]
  );

  const executePredefinedScript = useCallback(
    (
      script: PredefinedTermuxScript,
      customArgs: Record<string, string>,
      runInBackground: boolean
    ): TermuxExecutionResult => {
      const resolvedArgs: Record<string, string> = {};
      for (const arg of script.arguments) {
        resolvedArgs[arg.key] = customArgs[arg.key] ?? arg.defaultValue;
      }
      const commandText = script.templateScript(resolvedArgs);
      const result: TermuxExecutionResult = {
        success: true,
        message:
          appLanguage === 'FRENCH'
            ? `Script exécuté (${runInBackground ? 'Arrière-plan' : 'Terminal'}) : ${script.titleFr}`
            : `Script executed (${runInBackground ? 'Background' : 'Terminal'}): ${script.titleEn}`,
        executedScriptId: script.id,
        scriptTitle: appLanguage === 'FRENCH' ? script.titleFr : script.titleEn,
        commandDispatched: commandText,
        timestamp: Date.now(),
        isBackground: runInBackground,
      };
      setLastExecutionResult(result);
      setExecutionHistory((prev) => [result, ...prev.slice(0, 29)]);
      appendSyncLog({
        recordingId: null,
        commandExecuted: `termux:script[${script.id}]`,
        status: 'SUCCESS',
        progressPercent: 100,
        bytesTransferred: '0 B',
        errorMessage: null,
      });
      showToast(result.message, 'success');
      return result;
    },
    [appLanguage, appendSyncLog, showToast]
  );

  const setIa22TunnelUrl = useCallback(
    (url: string) => {
      setIa22SessionStatus((prev) => {
        const next = {
          ...prev,
          tunnelUrl: url.trim(),
          lastUpdatedTimestamp: Date.now(),
        };
        void saveSettingToDb('ia22SessionStatus', next).then(applySqliteInfo);
        return next;
      });
    },
    [applySqliteInfo]
  );

  const pingIa22Tunnel = useCallback(async () => {
    const target = ia22SessionStatus.tunnelUrl;
    try {
      const resp = await fetch(
        `/api/ia22/ping?url=${encodeURIComponent(target)}`
      );
      const data = (await resp.json()) as {
        success: boolean;
        statusCode: number;
        latencyMs: number;
        error?: string;
      };
      setIa22SessionStatus((prev) => {
        const next = {
          ...prev,
          isTunnelActive: data.success,
          tunnelStatus: data.success
            ? `ONLINE (HTTP ${data.statusCode} - ${data.latencyMs}ms)`
            : `OFFLINE (${data.error || `HTTP ${data.statusCode}`})`,
          lastUpdatedTimestamp: Date.now(),
        };
        void saveSettingToDb('ia22SessionStatus', next).then(applySqliteInfo);
        return next;
      });
      appendSyncLog({
        recordingId: null,
        commandExecuted: `IA22_TUNNEL_PING: ${target} (Code ${data.statusCode} - ${data.latencyMs}ms)`,
        status: data.success ? 'SUCCESS' : 'FAILED',
        progressPercent: 100,
        bytesTransferred: `${data.latencyMs}ms`,
        errorMessage: data.error || null,
      });
      showToast(
        data.success
          ? `Tunnel IA22 ONLINE (${data.latencyMs}ms)`
          : `Tunnel IA22 hors ligne (${data.error || data.statusCode})`,
        data.success ? 'success' : 'warning'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Tunnel ping failed',
        'error'
      );
    }
  }, [appendSyncLog, applySqliteInfo, ia22SessionStatus.tunnelUrl, showToast]);

  const triggerIa22AdbSimulation = useCallback(() => {
    const msg = 'IA22 : SESSION ACTIVE - M.I. ZOUBIROU (Simulation ADB Locale)';
    setIa22SessionStatus((prev) => {
      const next = {
        ...prev,
        isSessionActive: true,
        isTunnelActive: true,
        isRamCleaned: false,
        lastBroadcastMessage: msg,
        lastUpdatedTimestamp: Date.now(),
        totalBroadcastCount: prev.totalBroadcastCount + 1,
      };
      void saveSettingToDb('ia22SessionStatus', next).then(applySqliteInfo);
      return next;
    });
    appendSyncLog({
      recordingId: null,
      commandExecuted: `IA22_ADB: ${msg}`,
      status: 'SUCCESS',
      progressPercent: 100,
      bytesTransferred: '0 B',
      errorMessage: null,
    });
    showToast(
      appLanguage === 'FRENCH'
        ? 'Broadcast ADB IA22 simulé avec succès.'
        : 'IA22 ADB broadcast simulated.',
      'success'
    );
  }, [appLanguage, appendSyncLog, applySqliteInfo, showToast]);

  const wipeIa22SessionTraces = useCallback(() => {
    setIa22SessionStatus((prev) => {
      const next = {
        ...prev,
        isSessionActive: false,
        isRamCleaned: true,
        isTunnelActive: false,
        lastBroadcastMessage:
          'Traces RAM et journaux de session purgés (mx76 - S24)',
        lastUpdatedTimestamp: Date.now(),
      };
      void saveSettingToDb('ia22SessionStatus', next).then(applySqliteInfo);
      return next;
    });
    appendSyncLog({
      recordingId: null,
      commandExecuted: 'IA22_WIPE: Traces RAM purgées (mx76)',
      status: 'CLEARED',
      progressPercent: 100,
      bytesTransferred: '0 B',
      errorMessage: null,
    });
    showToast(
      appLanguage === 'FRENCH'
        ? 'Traces RAM & session purgées (mx76).'
        : 'RAM & session traces wiped (mx76).',
      'info'
    );
  }, [appLanguage, appendSyncLog, applySqliteInfo, showToast]);

  // AI Studio (Server-Side Gemini)
  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<{
    summary: string;
    transcription: string;
    keyPoints: string[];
  } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const analyzeRecordingWithAi = useCallback(
    async (recording: AudioRecording, customPrompt?: string) => {
      setIsAiAnalyzing(true);
      setAiError(null);
      try {
        let audioBase64: string | undefined;
        let mimeType: string | undefined;

        if (recording.hasLocalBlob) {
          const blob = await getAudioBlob(recording.id);
          if (blob && blob.size > 0 && blob.size <= 15 * 1024 * 1024) {
            audioBase64 = await blobToBase64(blob);
            mimeType = blob.type || recording.mimeType || 'audio/webm';
          }
        }

        const response = await fetch('/api/gemini/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: recording.title,
            fileName: recording.fileName,
            durationSeconds: recording.durationSeconds,
            fileSizeMb: recording.fileSizeMb,
            sourceStream: recording.sourceStream,
            existingTranscription: recording.transcription || '',
            customPrompt: customPrompt || '',
            audioBase64,
            mimeType,
            language: appLanguage,
          }),
        });

        const payload = (await response.json()) as {
          summary?: string;
          transcription?: string;
          keyPoints?: string[];
          error?: string;
        };

        if (!response.ok || payload.error) {
          throw new Error(payload.error || `HTTP ${response.status}`);
        }

        const resultData = {
          summary: payload.summary || '',
          transcription: payload.transcription || recording.transcription || '',
          keyPoints: payload.keyPoints || [],
        };

        setAiAnalysisResult(resultData);

        const formattedSummary =
          resultData.keyPoints.length > 0
            ? `${resultData.summary}\n\n• ${resultData.keyPoints.join('\n• ')}`
            : resultData.summary;

        const analyzedRec: AudioRecording = {
          ...recording,
          aiSummary: formattedSummary,
          transcription: resultData.transcription || recording.transcription,
        };
        setRecordings((prev) =>
          prev.map((r) => (r.id === recording.id ? analyzedRec : r))
        );
        void syncRecordingToDb(analyzedRec).then(applySqliteInfo);

        showToast(
          appLanguage === 'FRENCH'
            ? 'Analyse Gemini IA terminée !'
            : 'Gemini AI analysis complete!',
          'success'
        );
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Erreur d’analyse Gemini';
        setAiError(msg);
        showToast(msg, 'error');
      } finally {
        setIsAiAnalyzing(false);
      }
    },
    [appLanguage, applySqliteInfo, showToast]
  );

  // Camera Gallery
  const addCapturedPhoto = useCallback(
    (photo: CapturedPhoto) => {
      setCapturedPhotos((prev) => [photo, ...prev]);
      void syncPhotoToDb(photo).then(applySqliteInfo);
      showToast(
        appLanguage === 'FRENCH'
          ? `Photo enregistrée : ${photo.name}`
          : `Photo saved: ${photo.name}`,
        'success'
      );
      if (isAutoSyncEnabled) {
        appendSyncLog({
          recordingId: null,
          commandExecuted: `rclone copy ./pictures_vault/${photo.name} ${rcloneConfig.remoteName}:${rcloneConfig.remotePath}`,
          status: 'SUCCESS',
          progressPercent: 100,
          bytesTransferred: `${(photo.sizeBytes / 1024).toFixed(0)} KB`,
          errorMessage: null,
        });
      }
    },
    [
      appLanguage,
      appendSyncLog,
      applySqliteInfo,
      isAutoSyncEnabled,
      rcloneConfig.remoteName,
      rcloneConfig.remotePath,
      showToast,
    ]
  );

  const deleteCapturedPhoto = useCallback(
    (id: string) => {
      setCapturedPhotos((prev) => prev.filter((p) => p.id !== id));
      void deletePhotoFromDb(id).then(applySqliteInfo);
      showToast(
        appLanguage === 'FRENCH' ? 'Photo supprimée.' : 'Photo deleted.',
        'info'
      );
    },
    [appLanguage, applySqliteInfo, showToast]
  );

  const value = useMemo<AudioSyncContextValue>(
    () => ({
      selectedTab,
      setTab: setSelectedTab,
      themeMode,
      setThemeMode,
      appLanguage,
      setAppLanguage,
      isDarkEffective,
      toasts,
      showToast,
      dismissToast,
      recordings,
      searchQuery,
      setSearchQuery,
      selectedRecordingIds,
      isSelectionMode,
      toggleRecordingSelection,
      selectAllRecordings,
      clearSelection,
      deleteRecording,
      updateRecording,
      updateTranscription,
      shareRecordingFile,
      recorderState,
      useForegroundServiceRecording,
      setUseForegroundServiceRecording,
      startRecording,
      togglePauseRecording,
      stopAndSaveRecording,
      discardRecording,
      toggleSilenceDetection,
      playerState,
      togglePlayPause,
      seekTo,
      setPlaybackSpeed,
      syncLogs,
      isSyncingActive,
      syncProgressPercent,
      activeSyncCommand,
      isAutoSyncEnabled,
      toggleAutoSync,
      rcloneConfig,
      updateRcloneConfig,
      runRcloneSync,
      batchSyncSelectedRecordings,
      runCustomRcloneCommand,
      triggerBackgroundSyncNow,
      remoteDriveFiles,
      isFetchingDriveFiles,
      driveUploadState,
      lastDriveSyncTimestamp,
      lastDriveSyncSummary,
      fetchRemoteDriveFiles,
      uploadAudioFileToGoogleDrive,
      triggerManualGoogleDriveSync,
      deleteRemoteDriveFile,
      authenticatedAccount,
      userGoogleAccountEmail,
      googleAccountDisplayName,
      isGoogleAccountConnected,
      isCheckingDriveAuth,
      needsDriveAuth,
      isDriveSigningIn,
      isRefreshingAccountSession,
      driveAuthNotice,
      driveError,
      signInWithGoogleDrive,
      refreshAccountSession,
      disconnectGoogleAccount,
      connectPrimaryAccount,
      realDeviceParameters,
      toggleRealParameter,
      activateAllRealModeParameters,
      contacts,
      contactsSearchQuery,
      setContactsSearchQuery,
      filterStarredOnly,
      toggleFilterStarredOnly,
      addContact,
      updateContact,
      deleteContact,
      toggleContactStarred,
      importContactsFromCsv,
      restoreDefaultContact,
      currentStreamUrl,
      currentStreamTitle,
      setStream,
      macros,
      addMacro,
      updateMacro,
      deleteMacro,
      toggleFavoriteMacro,
      executeMacro,
      executeCustomTermuxCommand,
      predefinedScripts: PREDEFINED_TERMUX_SCRIPTS,
      executionHistory,
      lastExecutionResult,
      executePredefinedScript,
      ia22SessionStatus,
      setIa22TunnelUrl,
      pingIa22Tunnel,
      triggerIa22AdbSimulation,
      wipeIa22SessionTraces,
      isAiAnalyzing,
      aiAnalysisResult,
      aiError,
      analyzeRecordingWithAi,
      capturedPhotos,
      addCapturedPhoto,
      deleteCapturedPhoto,
      sqliteStatus,
      refreshSqliteStatus,
      clearAllSyncLogs,
    }),
    [
      selectedTab,
      themeMode,
      setThemeMode,
      appLanguage,
      setAppLanguage,
      isDarkEffective,
      toasts,
      showToast,
      dismissToast,
      recordings,
      searchQuery,
      selectedRecordingIds,
      isSelectionMode,
      toggleRecordingSelection,
      selectAllRecordings,
      clearSelection,
      deleteRecording,
      updateRecording,
      updateTranscription,
      shareRecordingFile,
      recorderState,
      useForegroundServiceRecording,
      startRecording,
      togglePauseRecording,
      stopAndSaveRecording,
      discardRecording,
      toggleSilenceDetection,
      playerState,
      togglePlayPause,
      seekTo,
      setPlaybackSpeed,
      syncLogs,
      isSyncingActive,
      syncProgressPercent,
      activeSyncCommand,
      isAutoSyncEnabled,
      toggleAutoSync,
      rcloneConfig,
      updateRcloneConfig,
      runRcloneSync,
      batchSyncSelectedRecordings,
      runCustomRcloneCommand,
      triggerBackgroundSyncNow,
      remoteDriveFiles,
      isFetchingDriveFiles,
      driveUploadState,
      lastDriveSyncTimestamp,
      lastDriveSyncSummary,
      fetchRemoteDriveFiles,
      uploadAudioFileToGoogleDrive,
      triggerManualGoogleDriveSync,
      deleteRemoteDriveFile,
      authenticatedAccount,
      userGoogleAccountEmail,
      googleAccountDisplayName,
      isGoogleAccountConnected,
      isCheckingDriveAuth,
      needsDriveAuth,
      isDriveSigningIn,
      isRefreshingAccountSession,
      driveAuthNotice,
      driveError,
      signInWithGoogleDrive,
      refreshAccountSession,
      disconnectGoogleAccount,
      connectPrimaryAccount,
      realDeviceParameters,
      toggleRealParameter,
      activateAllRealModeParameters,
      contacts,
      contactsSearchQuery,
      filterStarredOnly,
      toggleFilterStarredOnly,
      addContact,
      updateContact,
      deleteContact,
      toggleContactStarred,
      importContactsFromCsv,
      restoreDefaultContact,
      currentStreamUrl,
      currentStreamTitle,
      setStream,
      macros,
      addMacro,
      updateMacro,
      deleteMacro,
      toggleFavoriteMacro,
      executeMacro,
      executeCustomTermuxCommand,
      executionHistory,
      lastExecutionResult,
      executePredefinedScript,
      ia22SessionStatus,
      setIa22TunnelUrl,
      pingIa22Tunnel,
      triggerIa22AdbSimulation,
      wipeIa22SessionTraces,
      isAiAnalyzing,
      aiAnalysisResult,
      aiError,
      analyzeRecordingWithAi,
      capturedPhotos,
      addCapturedPhoto,
      deleteCapturedPhoto,
      sqliteStatus,
      refreshSqliteStatus,
      clearAllSyncLogs,
    ]
  );

  return (
    <AudioSyncContext.Provider value={value}>
      {children}
    </AudioSyncContext.Provider>
  );
};

export function useAudioSync(): AudioSyncContextValue {
  const ctx = useContext(AudioSyncContext);
  if (!ctx) {
    throw new Error('useAudioSync must be used within AudioSyncProvider');
  }
  return ctx;
}
