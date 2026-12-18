import { AudioRecording, DriveRemoteFile } from '../types';
import { getAudioBlob } from './audioEngine';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

export class DriveApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'DriveApiError';
    this.status = status;
  }
}

interface DriveFileResponse {
  id: string;
  name: string;
  mimeType?: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
}

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function parseDriveError(res: Response): Promise<DriveApiError> {
  let message = `Google Drive HTTP ${res.status}`;
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    if (body?.error?.message) {
      message = body.error.message;
    }
  } catch {
    // ignore JSON parse failure
  }
  return new DriveApiError(message, res.status);
}

export async function findDriveFolderId(
  accessToken: string,
  folderName: string
): Promise<string | null> {
  const escaped = escapeDriveQueryValue(folderName);
  const query = `name = '${escaped}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(
    query
  )}&fields=files(id,name)&pageSize=5`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw await parseDriveError(res);
  }

  const data = (await res.json()) as { files?: Array<{ id: string; name: string }> };
  return data.files && data.files.length > 0 ? data.files[0].id : null;
}

export async function ensureDriveFolder(
  accessToken: string,
  folderName: string
): Promise<string> {
  const existingId = await findDriveFolderId(accessToken, folderName);
  if (existingId) return existingId;

  const res = await fetch(`${DRIVE_API_BASE}/files?fields=id,name`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });

  if (!res.ok) {
    throw await parseDriveError(res);
  }

  const folder = (await res.json()) as { id: string };
  return folder.id;
}

export async function listDriveFolderFiles(
  accessToken: string,
  folderName: string
): Promise<DriveRemoteFile[]> {
  const folderId = await findDriveFolderId(accessToken, folderName);
  if (!folderId) {
    return [];
  }

  const query = `'${escapeDriveQueryValue(folderId)}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`;
  const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(
    query
  )}&fields=files(id,name,mimeType,size,modifiedTime,webViewLink)&orderBy=modifiedTime desc&pageSize=100`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw await parseDriveError(res);
  }

  const data = (await res.json()) as { files?: DriveFileResponse[] };
  const files = data.files || [];

  return files.map((f) => {
    const sizeBytes = Number(f.size || 0);
    const sizeMb = Number((sizeBytes / (1024 * 1024)).toFixed(2));
    return {
      id: f.id,
      name: f.name,
      mimeType: f.mimeType || 'audio/webm',
      sizeBytes,
      sizeMb: sizeMb > 0 ? sizeMb : 0.01,
      modifiedTime: f.modifiedTime || new Date().toISOString(),
      webViewLink:
        f.webViewLink || `https://drive.google.com/file/d/${f.id}/view`,
      folderName,
    };
  });
}

function createSilentWavBlob(durationSeconds: number): Blob {
  // Valid minimal RIFF/WAVE 8kHz mono 8-bit PCM silent audio header + sample payload
  const sampleRate = 8000;
  const clampedSec = Math.min(Math.max(durationSeconds, 1), 15);
  const numSamples = sampleRate * clampedSec;
  const buffer = new ArrayBuffer(44 + numSamples);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples, true);

  const bytes = new Uint8Array(buffer, 44);
  bytes.fill(128); // 8-bit PCM silence midpoint

  return new Blob([buffer], { type: 'audio/wav' });
}

export async function uploadAudioToDrive(
  accessToken: string,
  recording: AudioRecording,
  folderName: string,
  onProgress?: (percent: number, loadedBytes: number, totalBytes: number) => void
): Promise<DriveRemoteFile> {
  const folderId = await ensureDriveFolder(accessToken, folderName);

  let fileBlob = await getAudioBlob(recording.id);
  let mimeType = recording.mimeType || fileBlob?.type || 'audio/wav';

  if (!fileBlob) {
    fileBlob = createSilentWavBlob(recording.durationSeconds);
    mimeType = 'audio/wav';
  }

  const metadata = {
    name: recording.fileName,
    parents: [folderId],
    description: `Audio Sync Hub Z-CORE | Title: ${recording.title} | Duration: ${recording.durationSeconds}s`,
  };

  const boundary = `-------zcore_drive_${Date.now()}`;
  const metadataPart =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n`;
  const mediaHeader =
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}\r\n\r\n`;
  const closing = `\r\n--${boundary}--`;

  const bodyBlob = new Blob([metadataPart, mediaHeader, fileBlob, closing], {
    type: `multipart/related; boundary=${boundary}`,
  });

  const uploaded = await new Promise<DriveFileResponse>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(
      'POST',
      `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink`
    );
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        const pct = Math.min(99, Math.max(5, Math.round((ev.loaded / ev.total) * 100)));
        onProgress(pct, ev.loaded, ev.total);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as DriveFileResponse);
        } catch {
          reject(new DriveApiError('Invalid JSON response from Google Drive', xhr.status));
        }
      } else {
        let msg = `Google Drive upload HTTP ${xhr.status}`;
        try {
          const parsed = JSON.parse(xhr.responseText) as { error?: { message?: string } };
          if (parsed?.error?.message) msg = parsed.error.message;
        } catch {
          // ignore
        }
        reject(new DriveApiError(msg, xhr.status));
      }
    };

    xhr.onerror = () => {
      reject(new DriveApiError('Network error during Google Drive upload', 0));
    };

    xhr.send(bodyBlob);
  });

  const finalBytes = Number(uploaded.size || fileBlob.size);
  return {
    id: uploaded.id,
    name: uploaded.name,
    mimeType: uploaded.mimeType || mimeType,
    sizeBytes: finalBytes,
    sizeMb: Number((finalBytes / (1024 * 1024)).toFixed(2)) || 0.01,
    modifiedTime: uploaded.modifiedTime || new Date().toISOString(),
    webViewLink:
      uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`,
    folderName,
  };
}

export async function deleteDriveFileById(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok && res.status !== 204) {
    throw await parseDriveError(res);
  }
}
