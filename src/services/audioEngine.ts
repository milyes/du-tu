// Web Audio + MediaRecorder + IndexedDB Blob persistence & HTMLAudioElement playback engine

const DB_NAME = 'audio_sync_hub_blobs';
const STORE_NAME = 'audio_blobs';

function openBlobDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveAudioBlob(id: number, blob: Blob): Promise<void> {
  try {
    const db = await openBlobDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // IndexedDB unavailable in private browsing; ignore gracefully
  }
}

export async function getAudioBlob(id: number): Promise<Blob | null> {
  try {
    const db = await openBlobDb();
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as Blob) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteAudioBlob(id: number): Promise<void> {
  try {
    const db = await openBlobDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export interface LiveRecorderSession {
  stop: () => Promise<{ blob: Blob | null; mimeType: string }>;
  pause: () => void;
  resume: () => void;
  getAmplitude: () => number;
  isRealHardware: boolean;
}

export async function startBrowserAudioRecording(): Promise<LiveRecorderSession> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === 'function' &&
    typeof MediaRecorder !== 'undefined'
  ) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const mimeType =
        preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };
      recorder.start(250);

      return {
        isRealHardware: true,
        getAmplitude: () => {
          analyser.getByteTimeDomainData(dataArray);
          let sumSq = 0;
          for (let i = 0; i < dataArray.length; i++) {
            const v = (dataArray[i] - 128) / 128;
            sumSq += v * v;
          }
          const rms = Math.sqrt(sumSq / dataArray.length);
          return Math.min(100, Math.max(4, Math.round(rms * 350)));
        },
        pause: () => {
          if (recorder.state === 'recording') {
            recorder.pause();
          }
        },
        resume: () => {
          if (recorder.state === 'paused') {
            recorder.resume();
          }
        },
        stop: () =>
          new Promise((resolve) => {
            recorder.onstop = () => {
              stream.getTracks().forEach((t) => t.stop());
              audioCtx.close().catch(() => {});
              const finalType = recorder.mimeType || mimeType || 'audio/webm';
              const blob = chunks.length > 0 ? new Blob(chunks, { type: finalType }) : null;
              resolve({ blob, mimeType: finalType });
            };
            if (recorder.state !== 'inactive') {
              recorder.stop();
            } else {
              stream.getTracks().forEach((t) => t.stop());
              audioCtx.close().catch(() => {});
              resolve({ blob: null, mimeType: 'audio/webm' });
            }
          }),
      };
    } catch {
      // Fall through to simulated amplitude session if mic permission denied/unavailable
    }
  }

  let paused = false;
  return {
    isRealHardware: false,
    getAmplitude: () => {
      if (paused) return 5;
      return Math.floor(20 + Math.random() * 68);
    },
    pause: () => {
      paused = true;
    },
    resume: () => {
      paused = false;
    },
    stop: async () => ({ blob: null, mimeType: 'audio/wav' }),
  };
}
