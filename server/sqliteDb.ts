import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AudioRecording,
  AuthenticatedAccountProfile,
  CapturedPhoto,
  CommandMacro,
  Contact,
  SqliteDetailedStatus,
  SqliteQueryResult,
  SqliteStatusInfo,
  SqliteTableColumn,
  SqliteTableInfo,
  SyncLog,
} from '../src/types/index';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const DB_PATH = path.resolve(DATA_DIR, 'audio_sync_hub.sqlite3');

if (!DB_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid SQLite3 database path outside confined data directory.');
}

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('synchronous = NORMAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS recordings (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    file_name TEXT NOT NULL,
    duration_seconds REAL NOT NULL DEFAULT 0,
    file_size_mb REAL NOT NULL DEFAULT 0,
    local_path TEXT NOT NULL,
    cloud_path TEXT NOT NULL,
    is_synced INTEGER NOT NULL DEFAULT 0,
    sync_status TEXT NOT NULL DEFAULT 'LOCAL_ONLY',
    source_stream TEXT NOT NULL DEFAULT '',
    timestamp INTEGER NOT NULL,
    transcription TEXT,
    ai_summary TEXT,
    waveform_data TEXT NOT NULL DEFAULT '',
    has_local_blob INTEGER NOT NULL DEFAULT 0,
    mime_type TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_recordings_timestamp ON recordings(timestamp DESC);

  CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY,
    first_name TEXT NOT NULL,
    middle_name TEXT,
    last_name TEXT NOT NULL DEFAULT '',
    organization TEXT NOT NULL DEFAULT '',
    phone_number TEXT NOT NULL DEFAULT '',
    phone_label TEXT NOT NULL DEFAULT 'Mobile',
    email TEXT NOT NULL DEFAULT '',
    address_formatted TEXT NOT NULL DEFAULT '',
    street TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    region TEXT NOT NULL DEFAULT '',
    postal_code TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT '',
    extended_address TEXT,
    notes TEXT NOT NULL DEFAULT '',
    profile_url TEXT NOT NULL DEFAULT '',
    labels TEXT NOT NULL DEFAULT '',
    is_starred INTEGER NOT NULL DEFAULT 0
  );

  CREATE INDEX IF NOT EXISTS idx_contacts_starred ON contacts(is_starred DESC, first_name ASC);

  CREATE TABLE IF NOT EXISTS macros (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'CUSTOM',
    command_text TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    requires_root INTEGER NOT NULL DEFAULT 0,
    is_favorite INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS sync_logs (
    id INTEGER PRIMARY KEY,
    recording_id INTEGER,
    command_executed TEXT NOT NULL,
    status TEXT NOT NULL,
    progress_percent INTEGER NOT NULL DEFAULT 0,
    bytes_transferred TEXT NOT NULL DEFAULT '0 KB',
    timestamp INTEGER NOT NULL,
    error_message TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_sync_logs_timestamp ON sync_logs(timestamp DESC);

  CREATE TABLE IF NOT EXISTS captured_photos (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    data_url TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    size_bytes INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_accounts (
    uid TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    display_name TEXT NOT NULL,
    photo_url TEXT,
    email_verified INTEGER NOT NULL DEFAULT 0,
    provider_id TEXT NOT NULL DEFAULT 'google.com',
    last_sign_in_at TEXT,
    updated_at INTEGER NOT NULL
  );
`);

export const ALLOWED_SETTING_KEYS = new Set([
  'themeMode',
  'appLanguage',
  'rcloneConfig',
  'realDeviceParameters',
  'ia22SessionStatus',
  'useForegroundServiceRecording',
  'db_seeded',
]);

function str(value: unknown, fallback = '', maxLen = 10000): string {
  if (typeof value !== 'string') return fallback;
  return value.slice(0, maxLen);
}

function nullableStr(value: unknown, maxLen = 20000): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') return null;
  return value.slice(0, maxLen);
}

function finiteNum(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function safeId(value: unknown): number {
  const num = Math.trunc(Number(value));
  if (!Number.isSafeInteger(num) || num <= 0) {
    throw new Error('Invalid positive integer ID.');
  }
  return num;
}

interface RecordingRow {
  id: number;
  title: string;
  file_name: string;
  duration_seconds: number;
  file_size_mb: number;
  local_path: string;
  cloud_path: string;
  is_synced: number;
  sync_status: AudioRecording['syncStatus'];
  source_stream: string;
  timestamp: number;
  transcription: string | null;
  ai_summary: string | null;
  waveform_data: string;
  has_local_blob: number;
  mime_type: string | null;
}

interface ContactRow {
  id: number;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  organization: string;
  phone_number: string;
  phone_label: string;
  email: string;
  address_formatted: string;
  street: string;
  city: string;
  region: string;
  postal_code: string;
  country: string;
  extended_address: string | null;
  notes: string;
  profile_url: string;
  labels: string;
  is_starred: number;
}

interface MacroRow {
  id: number;
  name: string;
  category: string;
  command_text: string;
  description: string;
  requires_root: number;
  is_favorite: number;
}

interface SyncLogRow {
  id: number;
  recording_id: number | null;
  command_executed: string;
  status: SyncLog['status'];
  progress_percent: number;
  bytes_transferred: string;
  timestamp: number;
  error_message: string | null;
}

interface PhotoRow {
  id: string;
  name: string;
  data_url: string;
  timestamp: string;
  size_bytes: number;
}

function mapRecordingRow(row: RecordingRow): AudioRecording {
  return {
    id: row.id,
    title: row.title,
    fileName: row.file_name,
    durationSeconds: row.duration_seconds,
    fileSizeMb: row.file_size_mb,
    localPath: row.local_path,
    cloudPath: row.cloud_path,
    isSynced: Boolean(row.is_synced),
    syncStatus: row.sync_status,
    sourceStream: row.source_stream,
    timestamp: row.timestamp,
    transcription: row.transcription,
    aiSummary: row.ai_summary,
    waveformData: row.waveform_data,
    hasLocalBlob: Boolean(row.has_local_blob),
    mimeType: row.mime_type || undefined,
  };
}

function mapContactRow(row: ContactRow): Contact {
  return {
    id: row.id,
    firstName: row.first_name,
    middleName: row.middle_name || undefined,
    lastName: row.last_name,
    organization: row.organization,
    phoneNumber: row.phone_number,
    phoneLabel: row.phone_label,
    email: row.email,
    addressFormatted: row.address_formatted,
    street: row.street,
    city: row.city,
    region: row.region,
    postalCode: row.postal_code,
    country: row.country,
    extendedAddress: row.extended_address || undefined,
    notes: row.notes,
    profileUrl: row.profile_url,
    labels: row.labels,
    isStarred: Boolean(row.is_starred),
  };
}

function mapMacroRow(row: MacroRow): CommandMacro {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    commandText: row.command_text,
    description: row.description,
    requiresRoot: Boolean(row.requires_root),
    isFavorite: Boolean(row.is_favorite),
  };
}

function mapSyncLogRow(row: SyncLogRow): SyncLog {
  return {
    id: row.id,
    recordingId: row.recording_id,
    commandExecuted: row.command_executed,
    status: row.status,
    progressPercent: row.progress_percent,
    bytesTransferred: row.bytes_transferred,
    timestamp: row.timestamp,
    errorMessage: row.error_message,
  };
}

function mapPhotoRow(row: PhotoRow): CapturedPhoto {
  return {
    id: row.id,
    name: row.name,
    dataUrl: row.data_url,
    timestamp: row.timestamp,
    sizeBytes: row.size_bytes,
  };
}

// Prepared statements (strictly parameterized)
const stmtVersion = db.prepare('SELECT sqlite_version() AS version');
const stmtJournal = db.prepare('PRAGMA journal_mode');
const stmtCountRecordings = db.prepare('SELECT COUNT(*) AS count FROM recordings');
const stmtCountContacts = db.prepare('SELECT COUNT(*) AS count FROM contacts');
const stmtCountMacros = db.prepare('SELECT COUNT(*) AS count FROM macros');
const stmtCountSyncLogs = db.prepare('SELECT COUNT(*) AS count FROM sync_logs');
const stmtCountPhotos = db.prepare('SELECT COUNT(*) AS count FROM captured_photos');
const stmtCountSettings = db.prepare('SELECT COUNT(*) AS count FROM app_settings');
const stmtCountAccounts = db.prepare('SELECT COUNT(*) AS count FROM user_accounts');

const stmtSelectRecordings = db.prepare('SELECT * FROM recordings ORDER BY timestamp DESC');
const stmtSelectContacts = db.prepare('SELECT * FROM contacts ORDER BY is_starred DESC, id ASC');
const stmtSelectMacros = db.prepare('SELECT * FROM macros ORDER BY is_favorite DESC, id ASC');
const stmtSelectSyncLogs = db.prepare('SELECT * FROM sync_logs ORDER BY timestamp DESC LIMIT 260');
const stmtSelectPhotos = db.prepare('SELECT * FROM captured_photos ORDER BY timestamp DESC LIMIT 100');
const stmtSelectSettings = db.prepare('SELECT key, value_json FROM app_settings');

const stmtUpsertRecording = db.prepare(`
  INSERT INTO recordings (
    id, title, file_name, duration_seconds, file_size_mb,
    local_path, cloud_path, is_synced, sync_status, source_stream,
    timestamp, transcription, ai_summary, waveform_data, has_local_blob, mime_type
  ) VALUES (
    @id, @title, @file_name, @duration_seconds, @file_size_mb,
    @local_path, @cloud_path, @is_synced, @sync_status, @source_stream,
    @timestamp, @transcription, @ai_summary, @waveform_data, @has_local_blob, @mime_type
  )
  ON CONFLICT(id) DO UPDATE SET
    title = excluded.title,
    file_name = excluded.file_name,
    duration_seconds = excluded.duration_seconds,
    file_size_mb = excluded.file_size_mb,
    local_path = excluded.local_path,
    cloud_path = excluded.cloud_path,
    is_synced = excluded.is_synced,
    sync_status = excluded.sync_status,
    source_stream = excluded.source_stream,
    timestamp = excluded.timestamp,
    transcription = excluded.transcription,
    ai_summary = excluded.ai_summary,
    waveform_data = excluded.waveform_data,
    has_local_blob = excluded.has_local_blob,
    mime_type = excluded.mime_type
`);

const stmtDeleteRecording = db.prepare('DELETE FROM recordings WHERE id = ?');

const stmtUpsertContact = db.prepare(`
  INSERT INTO contacts (
    id, first_name, middle_name, last_name, organization,
    phone_number, phone_label, email, address_formatted, street,
    city, region, postal_code, country, extended_address,
    notes, profile_url, labels, is_starred
  ) VALUES (
    @id, @first_name, @middle_name, @last_name, @organization,
    @phone_number, @phone_label, @email, @address_formatted, @street,
    @city, @region, @postal_code, @country, @extended_address,
    @notes, @profile_url, @labels, @is_starred
  )
  ON CONFLICT(id) DO UPDATE SET
    first_name = excluded.first_name,
    middle_name = excluded.middle_name,
    last_name = excluded.last_name,
    organization = excluded.organization,
    phone_number = excluded.phone_number,
    phone_label = excluded.phone_label,
    email = excluded.email,
    address_formatted = excluded.address_formatted,
    street = excluded.street,
    city = excluded.city,
    region = excluded.region,
    postal_code = excluded.postal_code,
    country = excluded.country,
    extended_address = excluded.extended_address,
    notes = excluded.notes,
    profile_url = excluded.profile_url,
    labels = excluded.labels,
    is_starred = excluded.is_starred
`);

const stmtDeleteContact = db.prepare('DELETE FROM contacts WHERE id = ?');

const stmtUpsertMacro = db.prepare(`
  INSERT INTO macros (
    id, name, category, command_text, description, requires_root, is_favorite
  ) VALUES (
    @id, @name, @category, @command_text, @description, @requires_root, @is_favorite
  )
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name,
    category = excluded.category,
    command_text = excluded.command_text,
    description = excluded.description,
    requires_root = excluded.requires_root,
    is_favorite = excluded.is_favorite
`);

const stmtDeleteMacro = db.prepare('DELETE FROM macros WHERE id = ?');

const stmtInsertSyncLog = db.prepare(`
  INSERT INTO sync_logs (
    id, recording_id, command_executed, status, progress_percent, bytes_transferred, timestamp, error_message
  ) VALUES (
    @id, @recording_id, @command_executed, @status, @progress_percent, @bytes_transferred, @timestamp, @error_message
  )
  ON CONFLICT(id) DO UPDATE SET
    status = excluded.status,
    progress_percent = excluded.progress_percent,
    bytes_transferred = excluded.bytes_transferred,
    error_message = excluded.error_message
`);

const stmtTrimSyncLogs = db.prepare(`
  DELETE FROM sync_logs
  WHERE id NOT IN (
    SELECT id FROM sync_logs ORDER BY timestamp DESC LIMIT 260
  )
`);

const stmtClearSyncLogs = db.prepare('DELETE FROM sync_logs');

const stmtUpsertPhoto = db.prepare(`
  INSERT INTO captured_photos (id, name, data_url, timestamp, size_bytes)
  VALUES (@id, @name, @data_url, @timestamp, @size_bytes)
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name,
    data_url = excluded.data_url,
    timestamp = excluded.timestamp,
    size_bytes = excluded.size_bytes
`);

const stmtDeletePhoto = db.prepare('DELETE FROM captured_photos WHERE id = ?');

const stmtUpsertSetting = db.prepare(`
  INSERT INTO app_settings (key, value_json, updated_at)
  VALUES (@key, @value_json, @updated_at)
  ON CONFLICT(key) DO UPDATE SET
    value_json = excluded.value_json,
    updated_at = excluded.updated_at
`);

const stmtUpsertAccount = db.prepare(`
  INSERT INTO user_accounts (
    uid, email, display_name, photo_url, email_verified, provider_id, last_sign_in_at, updated_at
  ) VALUES (
    @uid, @email, @display_name, @photo_url, @email_verified, @provider_id, @last_sign_in_at, @updated_at
  )
  ON CONFLICT(uid) DO UPDATE SET
    email = excluded.email,
    display_name = excluded.display_name,
    photo_url = excluded.photo_url,
    email_verified = excluded.email_verified,
    provider_id = excluded.provider_id,
    last_sign_in_at = excluded.last_sign_in_at,
    updated_at = excluded.updated_at
`);

export function getSqliteStatus(): SqliteStatusInfo {
  const versionRow = stmtVersion.get() as { version: string } | undefined;
  const journalRow = stmtJournal.get() as { journal_mode: string } | undefined;

  return {
    engine: 'SQLite3 (better-sqlite3)',
    version: versionRow?.version || '3.x',
    journalMode: String(journalRow?.journal_mode || 'wal').toUpperCase(),
    dbFile: 'data/audio_sync_hub.sqlite3',
    counts: {
      recordings: (stmtCountRecordings.get() as { count: number }).count,
      contacts: (stmtCountContacts.get() as { count: number }).count,
      macros: (stmtCountMacros.get() as { count: number }).count,
      syncLogs: (stmtCountSyncLogs.get() as { count: number }).count,
      capturedPhotos: (stmtCountPhotos.get() as { count: number }).count,
      settings: (stmtCountSettings.get() as { count: number }).count,
      userAccounts: (stmtCountAccounts.get() as { count: number }).count,
    },
  };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getDetailedSqliteStatus(): SqliteDetailedStatus {
  const base = getSqliteStatus();
  let fileSizeBytes = 0;
  let lastModified = new Date().toISOString();
  try {
    const stat = fs.statSync(DB_PATH);
    fileSizeBytes = stat.size;
    lastModified = stat.mtime.toISOString();
  } catch {
    // ignore
  }

  const pageSize = Number(db.pragma('page_size', { simple: true }) || 4096);
  const pageCount = Number(db.pragma('page_count', { simple: true }) || 0);

  return {
    ...base,
    fileSizeBytes,
    fileSizeFormatted: formatBytes(fileSizeBytes),
    pageSize,
    pageCount,
    lastModified,
  };
}

export function getTableSchemas(): SqliteTableInfo[] {
  const tableRows = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name ASC"
    )
    .all() as Array<{ name: string }>;

  const result: SqliteTableInfo[] = [];

  for (const { name } of tableRows) {
    if (!/^[a-zA-Z0-9_]+$/.test(name)) continue;
    const columns = db.pragma(`table_info(${name})`) as SqliteTableColumn[];
    let rowCount = 0;
    try {
      const countRow = db.prepare(`SELECT COUNT(*) AS c FROM ${name}`).get() as { c: number } | undefined;
      rowCount = countRow?.c ?? 0;
    } catch {
      rowCount = 0;
    }
    result.push({
      name,
      rowCount,
      columns,
    });
  }

  return result;
}

export function executeRawQuery(rawSql: string): SqliteQueryResult {
  const query = (rawSql || '').trim();
  const startTime = performance.now();

  if (!query) {
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      executionTimeMs: 0,
      query: '',
      error: 'La requête SQL est vide.',
    };
  }

  const sanitized = query.replace(/\/\*[\s\S]*?\*\/|--.*$/gm, '').trim();
  const upper = sanitized.toUpperCase();

  const forbiddenPatterns = [
    /\bATTACH\b/i,
    /\bDETACH\b/i,
    /\bLOAD_EXTENSION\b/i,
    /\bWRITEFILE\b/i,
    /\bREADFILE\b/i,
  ];

  for (const pattern of forbiddenPatterns) {
    if (pattern.test(upper)) {
      const executionTimeMs = Number((performance.now() - startTime).toFixed(2));
      return {
        columns: [],
        rows: [],
        rowCount: 0,
        executionTimeMs,
        query,
        error: `Instruction interdite par politique de sécurité (${pattern.source}).`,
      };
    }
  }

  const isAllowedVerb =
    upper.startsWith('SELECT') ||
    upper.startsWith('PRAGMA') ||
    upper.startsWith('EXPLAIN') ||
    upper.startsWith('WITH');

  if (!isAllowedVerb) {
    const executionTimeMs = Number((performance.now() - startTime).toFixed(2));
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      executionTimeMs,
      query,
      error: 'Seules les requêtes de consultation (SELECT, PRAGMA, EXPLAIN, WITH) sont autorisées dans la console.',
    };
  }

  try {
    const stmt = db.prepare(query);
    const rows = stmt.all() as Record<string, unknown>[];
    const executionTimeMs = Number((performance.now() - startTime).toFixed(2));

    const limitedRows = rows.slice(0, 300);
    const columns = limitedRows.length > 0
      ? Object.keys(limitedRows[0])
      : (stmt.columns ? stmt.columns().map((c) => c.name) : []);

    return {
      columns,
      rows: limitedRows,
      rowCount: rows.length,
      executionTimeMs,
      query,
    };
  } catch (err: unknown) {
    const executionTimeMs = Number((performance.now() - startTime).toFixed(2));
    const message = err instanceof Error ? err.message : String(err);
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      executionTimeMs,
      query,
      error: message,
    };
  }
}

export function vacuumDatabase(): SqliteDetailedStatus {
  try {
    db.exec('VACUUM');
    db.pragma('wal_checkpoint(TRUNCATE)');
  } catch (err) {
    console.error('SQLite vacuum error:', err);
  }
  return getDetailedSqliteStatus();
}

export function getDatabaseSnapshot() {
  const settingRows = stmtSelectSettings.all() as Array<{
    key: string;
    value_json: string;
  }>;

  const settings: Record<string, unknown> = {};
  for (const row of settingRows) {
    try {
      settings[row.key] = JSON.parse(row.value_json);
    } catch {
      // ignore malformed setting json
    }
  }

  const initialized = Boolean(settings.db_seeded);

  return {
    initialized,
    sqliteInfo: getSqliteStatus(),
    recordings: (stmtSelectRecordings.all() as RecordingRow[]).map(mapRecordingRow),
    contacts: (stmtSelectContacts.all() as ContactRow[]).map(mapContactRow),
    macros: (stmtSelectMacros.all() as MacroRow[]).map(mapMacroRow),
    syncLogs: (stmtSelectSyncLogs.all() as SyncLogRow[]).map(mapSyncLogRow),
    capturedPhotos: (stmtSelectPhotos.all() as PhotoRow[]).map(mapPhotoRow),
    settings,
  };
}

function toRecordingParams(rec: AudioRecording) {
  return {
    id: safeId(rec.id),
    title: str(rec.title, 'Untitled', 500),
    file_name: str(rec.fileName, 'audio.wav', 500),
    duration_seconds: Math.max(0, finiteNum(rec.durationSeconds, 0)),
    file_size_mb: Math.max(0, finiteNum(rec.fileSizeMb, 0)),
    local_path: str(rec.localPath, './storage/audio.wav', 1000),
    cloud_path: str(rec.cloudPath, '', 1000),
    is_synced: rec.isSynced ? 1 : 0,
    sync_status: str(rec.syncStatus, 'LOCAL_ONLY', 40),
    source_stream: str(rec.sourceStream, '', 300),
    timestamp: Math.trunc(finiteNum(rec.timestamp, Date.now())),
    transcription: nullableStr(rec.transcription, 50000),
    ai_summary: nullableStr(rec.aiSummary, 20000),
    waveform_data: str(rec.waveformData, '', 5000),
    has_local_blob: rec.hasLocalBlob ? 1 : 0,
    mime_type: nullableStr(rec.mimeType, 120),
  };
}

function toContactParams(contact: Contact) {
  return {
    id: safeId(contact.id),
    first_name: str(contact.firstName, 'Contact', 300),
    middle_name: nullableStr(contact.middleName, 200),
    last_name: str(contact.lastName, '', 300),
    organization: str(contact.organization, '', 300),
    phone_number: str(contact.phoneNumber, '', 120),
    phone_label: str(contact.phoneLabel, 'Mobile', 80),
    email: str(contact.email, '', 320),
    address_formatted: str(contact.addressFormatted, '', 1000),
    street: str(contact.street, '', 400),
    city: str(contact.city, '', 200),
    region: str(contact.region, '', 200),
    postal_code: str(contact.postalCode, '', 60),
    country: str(contact.country, '', 200),
    extended_address: nullableStr(contact.extendedAddress, 400),
    notes: str(contact.notes, '', 5000),
    profile_url: str(contact.profileUrl, '', 1000),
    labels: str(contact.labels, '', 500),
    is_starred: contact.isStarred ? 1 : 0,
  };
}

function toMacroParams(macro: CommandMacro) {
  return {
    id: safeId(macro.id),
    name: str(macro.name, 'Macro', 300),
    category: str(macro.category, 'CUSTOM', 80),
    command_text: str(macro.commandText, '', 4000),
    description: str(macro.description, '', 2000),
    requires_root: macro.requiresRoot ? 1 : 0,
    is_favorite: macro.isFavorite ? 1 : 0,
  };
}

function toSyncLogParams(log: SyncLog) {
  return {
    id: safeId(log.id),
    recording_id:
      log.recordingId !== null && log.recordingId !== undefined
        ? Math.trunc(finiteNum(log.recordingId, 0)) || null
        : null,
    command_executed: str(log.commandExecuted, '', 2000),
    status: str(log.status, 'PENDING', 40),
    progress_percent: Math.min(100, Math.max(0, Math.trunc(finiteNum(log.progressPercent, 0)))),
    bytes_transferred: str(log.bytesTransferred, '0 KB', 120),
    timestamp: Math.trunc(finiteNum(log.timestamp, Date.now())),
    error_message: nullableStr(log.errorMessage, 2000),
  };
}

export function upsertRecording(rec: AudioRecording): SqliteStatusInfo {
  stmtUpsertRecording.run(toRecordingParams(rec));
  return getSqliteStatus();
}

export function deleteRecordingById(id: number): SqliteStatusInfo {
  stmtDeleteRecording.run(safeId(id));
  return getSqliteStatus();
}

export function upsertContact(contact: Contact): SqliteStatusInfo {
  stmtUpsertContact.run(toContactParams(contact));
  return getSqliteStatus();
}

export function importContactsBatch(contacts: Contact[]): SqliteStatusInfo {
  const tx = db.transaction((items: Contact[]) => {
    for (const c of items.slice(0, 2000)) {
      stmtUpsertContact.run(toContactParams(c));
    }
  });
  tx(contacts);
  return getSqliteStatus();
}

export function deleteContactById(id: number): SqliteStatusInfo {
  stmtDeleteContact.run(safeId(id));
  return getSqliteStatus();
}

export function upsertMacro(macro: CommandMacro): SqliteStatusInfo {
  stmtUpsertMacro.run(toMacroParams(macro));
  return getSqliteStatus();
}

export function deleteMacroById(id: number): SqliteStatusInfo {
  stmtDeleteMacro.run(safeId(id));
  return getSqliteStatus();
}

export function appendSyncLog(log: SyncLog): SqliteStatusInfo {
  const tx = db.transaction((entry: SyncLog) => {
    stmtInsertSyncLog.run(toSyncLogParams(entry));
    stmtTrimSyncLogs.run();
  });
  tx(log);
  return getSqliteStatus();
}

export function clearSyncLogs(): SqliteStatusInfo {
  stmtClearSyncLogs.run();
  return getSqliteStatus();
}

export function upsertCapturedPhoto(photo: CapturedPhoto): SqliteStatusInfo {
  const id = str(photo.id, '', 200).trim();
  if (!id) throw new Error('Invalid photo ID.');
  stmtUpsertPhoto.run({
    id,
    name: str(photo.name, 'capture.png', 300),
    data_url: str(photo.dataUrl, '', 5_000_000),
    timestamp: str(photo.timestamp, new Date().toISOString(), 120),
    size_bytes: Math.max(0, Math.trunc(finiteNum(photo.sizeBytes, 0))),
  });
  return getSqliteStatus();
}

export function deleteCapturedPhotoById(id: string): SqliteStatusInfo {
  const cleanId = str(id, '', 200).trim();
  if (!cleanId) throw new Error('Invalid photo ID.');
  stmtDeletePhoto.run(cleanId);
  return getSqliteStatus();
}

export function upsertSetting(key: string, value: unknown): SqliteStatusInfo {
  if (!ALLOWED_SETTING_KEYS.has(key)) {
    throw new Error(`Unsupported setting key: ${key}`);
  }
  stmtUpsertSetting.run({
    key,
    value_json: JSON.stringify(value ?? null),
    updated_at: Date.now(),
  });
  return getSqliteStatus();
}

export function upsertUserAccount(account: AuthenticatedAccountProfile): SqliteStatusInfo {
  const uid = str(account.uid, '', 200).trim();
  if (!uid) throw new Error('Invalid account UID.');
  stmtUpsertAccount.run({
    uid,
    email: str(account.email, '', 320),
    display_name: str(account.displayName, '', 300),
    photo_url: nullableStr(account.photoURL, 2000),
    email_verified: account.emailVerified ? 1 : 0,
    provider_id: str(account.providerId, 'google.com', 120),
    last_sign_in_at: nullableStr(account.lastSignInTime, 120),
    updated_at: Date.now(),
  });
  return getSqliteStatus();
}

export interface BootstrapPayload {
  recordings?: AudioRecording[];
  contacts?: Contact[];
  macros?: CommandMacro[];
  syncLogs?: SyncLog[];
  capturedPhotos?: CapturedPhoto[];
  settings?: Record<string, unknown>;
}

export function bootstrapDatabase(payload: BootstrapPayload) {
  const tx = db.transaction((data: BootstrapPayload) => {
    const existingFlag = db
      .prepare("SELECT value_json FROM app_settings WHERE key = 'db_seeded'")
      .get() as { value_json: string } | undefined;

    if (existingFlag?.value_json === 'true') {
      return;
    }

    if (Array.isArray(data.recordings)) {
      for (const rec of data.recordings.slice(0, 500)) {
        stmtUpsertRecording.run(toRecordingParams(rec));
      }
    }
    if (Array.isArray(data.contacts)) {
      for (const c of data.contacts.slice(0, 2000)) {
        stmtUpsertContact.run(toContactParams(c));
      }
    }
    if (Array.isArray(data.macros)) {
      for (const m of data.macros.slice(0, 500)) {
        stmtUpsertMacro.run(toMacroParams(m));
      }
    }
    if (Array.isArray(data.syncLogs)) {
      for (const log of data.syncLogs.slice(0, 260)) {
        stmtInsertSyncLog.run(toSyncLogParams(log));
      }
    }
    if (Array.isArray(data.capturedPhotos)) {
      for (const photo of data.capturedPhotos.slice(0, 100)) {
        const id = str(photo.id, '', 200).trim();
        if (!id) continue;
        stmtUpsertPhoto.run({
          id,
          name: str(photo.name, 'capture.png', 300),
          data_url: str(photo.dataUrl, '', 5_000_000),
          timestamp: str(photo.timestamp, new Date().toISOString(), 120),
          size_bytes: Math.max(0, Math.trunc(finiteNum(photo.sizeBytes, 0))),
        });
      }
    }
    if (data.settings && typeof data.settings === 'object') {
      for (const [k, v] of Object.entries(data.settings)) {
        if (ALLOWED_SETTING_KEYS.has(k) && k !== 'db_seeded') {
          stmtUpsertSetting.run({
            key: k,
            value_json: JSON.stringify(v ?? null),
            updated_at: Date.now(),
          });
        }
      }
    }

    stmtUpsertSetting.run({
      key: 'db_seeded',
      value_json: 'true',
      updated_at: Date.now(),
    });
  });

  tx(payload);
  return getDatabaseSnapshot();
}
