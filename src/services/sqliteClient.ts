import type {
  AudioRecording,
  AuthenticatedAccountProfile,
  CapturedPhoto,
  CommandMacro,
  Contact,
  SqliteDetailedStatus,
  SqliteQueryResult,
  SqliteStatusInfo,
  SqliteTableInfo,
  SyncLog,
} from '../types';

export interface SqliteStateSnapshot {
  initialized: boolean;
  sqliteInfo: SqliteStatusInfo;
  recordings: AudioRecording[];
  contacts: Contact[];
  macros: CommandMacro[];
  syncLogs: SyncLog[];
  capturedPhotos: CapturedPhoto[];
  settings: Record<string, unknown>;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
      ...init,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchSqliteState(): Promise<SqliteStateSnapshot | null> {
  return requestJson<SqliteStateSnapshot>('/api/db/state');
}

export async function fetchSqliteStatus(): Promise<SqliteStatusInfo | null> {
  return requestJson<SqliteStatusInfo>('/api/db/status');
}

export async function bootstrapSqliteDb(payload: {
  recordings: AudioRecording[];
  contacts: Contact[];
  macros: CommandMacro[];
  syncLogs: SyncLog[];
  capturedPhotos: CapturedPhoto[];
  settings: Record<string, unknown>;
}): Promise<SqliteStateSnapshot | null> {
  return requestJson<SqliteStateSnapshot>('/api/db/bootstrap', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function syncRecordingToDb(
  rec: AudioRecording
): Promise<SqliteStatusInfo | null> {
  const res = await requestJson<{ sqliteInfo: SqliteStatusInfo }>(
    '/api/db/recordings',
    {
      method: 'POST',
      body: JSON.stringify(rec),
    }
  );
  return res?.sqliteInfo ?? null;
}

export async function deleteRecordingFromDb(
  id: number
): Promise<SqliteStatusInfo | null> {
  const res = await requestJson<{ sqliteInfo: SqliteStatusInfo }>(
    `/api/db/recordings/${encodeURIComponent(String(id))}`,
    { method: 'DELETE' }
  );
  return res?.sqliteInfo ?? null;
}

export async function syncContactToDb(
  contact: Contact
): Promise<SqliteStatusInfo | null> {
  const res = await requestJson<{ sqliteInfo: SqliteStatusInfo }>(
    '/api/db/contacts',
    {
      method: 'POST',
      body: JSON.stringify(contact),
    }
  );
  return res?.sqliteInfo ?? null;
}

export async function importContactsToDb(
  contacts: Contact[]
): Promise<SqliteStatusInfo | null> {
  const res = await requestJson<{ sqliteInfo: SqliteStatusInfo }>(
    '/api/db/contacts/import',
    {
      method: 'POST',
      body: JSON.stringify({ contacts }),
    }
  );
  return res?.sqliteInfo ?? null;
}

export async function deleteContactFromDb(
  id: number
): Promise<SqliteStatusInfo | null> {
  const res = await requestJson<{ sqliteInfo: SqliteStatusInfo }>(
    `/api/db/contacts/${encodeURIComponent(String(id))}`,
    { method: 'DELETE' }
  );
  return res?.sqliteInfo ?? null;
}

export async function syncMacroToDb(
  macro: CommandMacro
): Promise<SqliteStatusInfo | null> {
  const res = await requestJson<{ sqliteInfo: SqliteStatusInfo }>(
    '/api/db/macros',
    {
      method: 'POST',
      body: JSON.stringify(macro),
    }
  );
  return res?.sqliteInfo ?? null;
}

export async function deleteMacroFromDb(
  id: number
): Promise<SqliteStatusInfo | null> {
  const res = await requestJson<{ sqliteInfo: SqliteStatusInfo }>(
    `/api/db/macros/${encodeURIComponent(String(id))}`,
    { method: 'DELETE' }
  );
  return res?.sqliteInfo ?? null;
}

export async function appendLogToDb(
  log: SyncLog
): Promise<SqliteStatusInfo | null> {
  const res = await requestJson<{ sqliteInfo: SqliteStatusInfo }>(
    '/api/db/logs',
    {
      method: 'POST',
      body: JSON.stringify(log),
    }
  );
  return res?.sqliteInfo ?? null;
}

export async function clearLogsFromDb(): Promise<SqliteStatusInfo | null> {
  const res = await requestJson<{ sqliteInfo: SqliteStatusInfo }>(
    '/api/db/logs',
    { method: 'DELETE' }
  );
  return res?.sqliteInfo ?? null;
}

export async function syncPhotoToDb(
  photo: CapturedPhoto
): Promise<SqliteStatusInfo | null> {
  const res = await requestJson<{ sqliteInfo: SqliteStatusInfo }>(
    '/api/db/photos',
    {
      method: 'POST',
      body: JSON.stringify(photo),
    }
  );
  return res?.sqliteInfo ?? null;
}

export async function deletePhotoFromDb(
  id: string
): Promise<SqliteStatusInfo | null> {
  const res = await requestJson<{ sqliteInfo: SqliteStatusInfo }>(
    `/api/db/photos/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
  return res?.sqliteInfo ?? null;
}

export async function saveSettingToDb(
  key: string,
  value: unknown
): Promise<SqliteStatusInfo | null> {
  const res = await requestJson<{ sqliteInfo: SqliteStatusInfo }>(
    '/api/db/settings',
    {
      method: 'PUT',
      body: JSON.stringify({ key, value }),
    }
  );
  return res?.sqliteInfo ?? null;
}

export async function syncAccountToDb(
  account: AuthenticatedAccountProfile
): Promise<SqliteStatusInfo | null> {
  const res = await requestJson<{ sqliteInfo: SqliteStatusInfo }>(
    '/api/db/account',
    {
      method: 'POST',
      body: JSON.stringify(account),
    }
  );
  return res?.sqliteInfo ?? null;
}

export async function fetchSqliteDetails(): Promise<SqliteDetailedStatus | null> {
  return requestJson<SqliteDetailedStatus>('/api/db/details');
}

export async function fetchSqliteTables(): Promise<SqliteTableInfo[]> {
  const res = await requestJson<SqliteTableInfo[]>('/api/db/tables');
  return res || [];
}

export async function runSqliteQuery(
  query: string
): Promise<SqliteQueryResult | null> {
  return requestJson<SqliteQueryResult>('/api/db/query', {
    method: 'POST',
    body: JSON.stringify({ query }),
  });
}

export async function runSqliteVacuum(): Promise<SqliteDetailedStatus | null> {
  return requestJson<SqliteDetailedStatus>('/api/db/vacuum', {
    method: 'POST',
  });
}

export function getSqliteDownloadUrl(): string {
  return '/api/db/download';
}
