export type NavigationTab =
  | 'RECORDER_VAULT'
  | 'VOICE_RECORDER'
  | 'CLOUD_SYNC'
  | 'GOOGLE_DRIVE_SYNC'
  | 'CONTACTS'
  | 'LIVE_STREAM'
  | 'TERMUX_MACROS'
  | 'TRACE_MOBILE'
  | 'AI_STUDIO'
  | 'SQLITE_DB'
  | 'LOGIN'
  | 'IA22_VISION'
  | 'BIN_LANCER';

export type AppThemeMode = 'DARK' | 'LIGHT' | 'SYSTEM';
export type AppLanguage = 'FRENCH' | 'ENGLISH';

export interface AudioRecording {
  id: number;
  title: string;
  fileName: string;
  durationSeconds: number;
  fileSizeMb: number;
  localPath: string;
  cloudPath: string;
  isSynced: boolean;
  syncStatus: 'LOCAL_ONLY' | 'SYNCING' | 'CLOUD_SYNCED' | 'SYNC_FAILED' | 'ERROR';
  sourceStream: string;
  timestamp: number;
  transcription: string | null;
  aiSummary: string | null;
  waveformData: string;
  hasLocalBlob?: boolean;
  mimeType?: string;
}

export interface CommandMacro {
  id: number;
  name: string;
  category: 'RCLONE' | 'TERMUX' | 'ADB' | 'Z_GHOST' | 'IA22' | 'CUSTOM' | string;
  commandText: string;
  description: string;
  requiresRoot?: boolean;
  isFavorite: boolean;
}

export interface Contact {
  id: number;
  firstName: string;
  middleName?: string;
  lastName: string;
  organization: string;
  phoneNumber: string;
  phoneLabel: string;
  email: string;
  addressFormatted: string;
  street: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  extendedAddress?: string;
  notes: string;
  profileUrl: string;
  labels: string;
  isStarred: boolean;
}

export interface SyncLog {
  id: number;
  recordingId: number | null;
  commandExecuted: string;
  status: 'SUCCESS' | 'FAILED' | 'IN_PROGRESS' | 'PENDING' | 'CLEARED';
  progressPercent: number;
  bytesTransferred: string;
  timestamp: number;
  errorMessage?: string | null;
}

export interface RcloneSyncConfig {
  remoteName: string;
  remotePath: string;
  maxRetries: number;
  initialRetryDelayMs: number;
  maxRetryDelayMs: number;
  bandwidthLimit: string;
  chunkSize: string;
  transfers: number;
  requireUnmeteredNetwork: boolean;
  requireWifi: boolean;
  autoSyncEnabled: boolean;
  dryRun: boolean;
  verboseLogging: boolean;
  logFilePath: string;
}

export interface DriveRemoteFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  sizeMb: number;
  modifiedTime: string;
  webViewLink?: string;
  folderName: string;
}

export interface DriveUploadState {
  isUploading: boolean;
  currentFileName: string | null;
  progressPercent: number;
  bytesTransferredText: string;
  statusText: string;
  errorMessage: string | null;
}

export interface RecorderState {
  isRecording: boolean;
  isPaused: boolean;
  durationSeconds: number;
  recordingName: string;
  liveAmplitudes: number[];
  isSilenceDetectionEnabled: boolean;
  isAutoPausedDueToSilence: boolean;
  silenceDurationSeconds: number;
  micPermissionStatus: 'unknown' | 'granted' | 'denied' | 'fallback';
}

export interface PlayerState {
  playingRecordingId: number | null;
  isPlaying: boolean;
  currentPositionSeconds: number;
  playbackSpeed: number;
}

export interface RealDeviceParameters {
  realMicrophoneDirect: boolean;
  realHardwareDac: boolean;
  realSilenceVAD: boolean;
  realRcloneExecution: boolean;
  realGoogleAuthOAuth: boolean;
  realAutoCloudSync: boolean;
  realTermuxSocket: boolean;
  realExponentialRetry: boolean;
  realStorageAccess: boolean;
  realIa22VisionCamera: boolean;
}

export interface Ia22SessionState {
  isSessionActive: boolean;
  masterNode: string;
  operatorName: string;
  lastBroadcastMessage: string;
  lastUpdatedTimestamp: number;
  isTunnelActive: boolean;
  tunnelUrl: string;
  tunnelStatus: string;
  isRamCleaned: boolean;
  totalBroadcastCount: number;
}

export interface ScriptArgument {
  key: string;
  labelFr: string;
  labelEn: string;
  defaultValue: string;
  descriptionFr: string;
  descriptionEn: string;
  isSecret?: boolean;
  options?: string[];
}

export type TermuxScriptCategory =
  | 'RCLONE_CLOUD'
  | 'AUDIO_PROCESSING'
  | 'STORAGE_SYSTEM'
  | 'TELEMETRY_GHOST'
  | 'DIAGNOSTICS'
  | 'TERMUX_API';

export interface PredefinedTermuxScript {
  id: string;
  titleFr: string;
  titleEn: string;
  category: TermuxScriptCategory;
  descriptionFr: string;
  descriptionEn: string;
  executablePath: string;
  workDir: string;
  templateScript: (args: Record<string, string>) => string;
  arguments: ScriptArgument[];
  defaultRunInBackground: boolean;
  requiresApiPlugin?: boolean;
  requiresStorageSetup?: boolean;
}

export interface TermuxExecutionResult {
  success: boolean;
  message: string;
  executedScriptId: string | null;
  scriptTitle: string;
  commandDispatched: string;
  timestamp: number;
  isBackground: boolean;
}

export interface StreamChannelPreset {
  id: string;
  title: string;
  category: string;
  streamUrl: string;
  resolution: string;
}

export interface CapturedPhoto {
  id: string;
  name: string;
  dataUrl: string;
  timestamp: string;
  sizeBytes: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export interface AuthenticatedAccountProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  emailVerified: boolean;
  providerId: string;
  creationTime: string | null;
  lastSignInTime: string | null;
  idTokenIssuedAt: string | null;
  idTokenExpiresAt: string | null;
}

export interface SqliteStatusInfo {
  engine: string;
  version: string;
  journalMode: string;
  dbFile: string;
  counts: {
    recordings: number;
    contacts: number;
    macros: number;
    syncLogs: number;
    capturedPhotos: number;
    settings: number;
    userAccounts: number;
  };
}

export interface SqliteQueryResult {
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
  executionTimeMs: number;
  query: string;
  error?: string;
}

export interface SqliteTableColumn {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
  pk: number;
}

export interface SqliteTableInfo {
  name: string;
  rowCount: number;
  columns: SqliteTableColumn[];
}

export interface SqliteDetailedStatus extends SqliteStatusInfo {
  fileSizeBytes: number;
  fileSizeFormatted: string;
  pageSize: number;
  pageCount: number;
  lastModified: string;
}


