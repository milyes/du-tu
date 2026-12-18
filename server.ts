import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  ALLOWED_SETTING_KEYS,
  DB_PATH,
  appendSyncLog,
  bootstrapDatabase,
  clearSyncLogs,
  deleteCapturedPhotoById,
  deleteContactById,
  deleteMacroById,
  deleteRecordingById,
  executeRawQuery,
  getDatabaseSnapshot,
  getDetailedSqliteStatus,
  getSqliteStatus,
  getTableSchemas,
  importContactsBatch,
  upsertCapturedPhoto,
  upsertContact,
  upsertMacro,
  upsertRecording,
  upsertSetting,
  upsertUserAccount,
  vacuumDatabase,
} from './server/sqliteDb';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function isValidExternalHttpUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '0.0.0.0' ||
      hostname.startsWith('169.254.') ||
      hostname.startsWith('10.') ||
      hostname.startsWith('192.168.')
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    const sqlite = getSqliteStatus();
    res.json({
      status: 'ok',
      service: 'Audio Sync Hub',
      sqlite: {
        engine: sqlite.engine,
        version: sqlite.version,
        journalMode: sqlite.journalMode,
      },
    });
  });

  // SQLite3 Database API
  app.get('/api/db/status', (_req, res) => {
    try {
      res.json(getSqliteStatus());
    } catch (err) {
      console.error('SQLite status error:', err);
      res.status(500).json({ error: 'Failed to inspect SQLite3 database.' });
    }
  });

  app.get('/api/db/details', (_req, res) => {
    try {
      res.json(getDetailedSqliteStatus());
    } catch (err) {
      console.error('SQLite details error:', err);
      res.status(500).json({ error: 'Failed to inspect detailed SQLite3 status.' });
    }
  });

  app.get('/api/db/tables', (_req, res) => {
    try {
      res.json(getTableSchemas());
    } catch (err) {
      console.error('SQLite tables error:', err);
      res.status(500).json({ error: 'Failed to load SQLite3 table schemas.' });
    }
  });

  app.post('/api/db/query', (req, res) => {
    try {
      const { query } = req.body as { query?: string };
      if (!query || typeof query !== 'string') {
        res.status(400).json({ error: 'Missing SQL query parameter.' });
        return;
      }
      const result = executeRawQuery(query);
      res.json(result);
    } catch (err) {
      console.error('SQLite query execution error:', err);
      res.status(500).json({ error: 'Failed to execute SQLite query.' });
    }
  });

  app.post('/api/db/vacuum', (_req, res) => {
    try {
      const stats = vacuumDatabase();
      res.json(stats);
    } catch (err) {
      console.error('SQLite vacuum error:', err);
      res.status(500).json({ error: 'Failed to vacuum SQLite database.' });
    }
  });

  app.get('/api/db/download', (_req, res) => {
    try {
      res.download(DB_PATH, 'audio_sync_hub.sqlite3');
    } catch (err) {
      console.error('SQLite download error:', err);
      res.status(500).json({ error: 'Failed to download SQLite3 database file.' });
    }
  });

  app.get('/api/db/state', (_req, res) => {
    try {
      res.json(getDatabaseSnapshot());
    } catch (err) {
      console.error('SQLite state load error:', err);
      res.status(500).json({ error: 'Failed to load SQLite3 state.' });
    }
  });

  app.post('/api/db/bootstrap', (req, res) => {
    try {
      const body = req.body;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid bootstrap payload.' });
        return;
      }
      const snapshot = bootstrapDatabase(body);
      res.json(snapshot);
    } catch (err) {
      console.error('SQLite bootstrap error:', err);
      res.status(400).json({ error: 'Failed to bootstrap SQLite3 database.' });
    }
  });

  app.post('/api/db/recordings', (req, res) => {
    try {
      const rec = req.body;
      if (!rec || typeof rec !== 'object' || !Number.isSafeInteger(Number(rec.id))) {
        res.status(400).json({ error: 'Invalid recording payload.' });
        return;
      }
      res.json({ sqliteInfo: upsertRecording(rec) });
    } catch (err) {
      console.error('SQLite recording upsert error:', err);
      res.status(400).json({ error: 'Failed to save recording to SQLite3.' });
    }
  });

  app.delete('/api/db/recordings/:id', (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isSafeInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid recording ID.' });
        return;
      }
      res.json({ sqliteInfo: deleteRecordingById(id) });
    } catch (err) {
      console.error('SQLite recording delete error:', err);
      res.status(400).json({ error: 'Failed to delete recording from SQLite3.' });
    }
  });

  app.post('/api/db/contacts', (req, res) => {
    try {
      const contact = req.body;
      if (!contact || typeof contact !== 'object' || !Number.isSafeInteger(Number(contact.id))) {
        res.status(400).json({ error: 'Invalid contact payload.' });
        return;
      }
      res.json({ sqliteInfo: upsertContact(contact) });
    } catch (err) {
      console.error('SQLite contact upsert error:', err);
      res.status(400).json({ error: 'Failed to save contact to SQLite3.' });
    }
  });

  app.post('/api/db/contacts/import', (req, res) => {
    try {
      const { contacts } = req.body as { contacts?: unknown };
      if (!Array.isArray(contacts)) {
        res.status(400).json({ error: 'Invalid contacts batch payload.' });
        return;
      }
      res.json({ sqliteInfo: importContactsBatch(contacts) });
    } catch (err) {
      console.error('SQLite contact batch import error:', err);
      res.status(400).json({ error: 'Failed to import contacts into SQLite3.' });
    }
  });

  app.delete('/api/db/contacts/:id', (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isSafeInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid contact ID.' });
        return;
      }
      res.json({ sqliteInfo: deleteContactById(id) });
    } catch (err) {
      console.error('SQLite contact delete error:', err);
      res.status(400).json({ error: 'Failed to delete contact from SQLite3.' });
    }
  });

  app.post('/api/db/macros', (req, res) => {
    try {
      const macro = req.body;
      if (!macro || typeof macro !== 'object' || !Number.isSafeInteger(Number(macro.id))) {
        res.status(400).json({ error: 'Invalid macro payload.' });
        return;
      }
      res.json({ sqliteInfo: upsertMacro(macro) });
    } catch (err) {
      console.error('SQLite macro upsert error:', err);
      res.status(400).json({ error: 'Failed to save macro to SQLite3.' });
    }
  });

  app.delete('/api/db/macros/:id', (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isSafeInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid macro ID.' });
        return;
      }
      res.json({ sqliteInfo: deleteMacroById(id) });
    } catch (err) {
      console.error('SQLite macro delete error:', err);
      res.status(400).json({ error: 'Failed to delete macro from SQLite3.' });
    }
  });

  app.post('/api/db/logs', (req, res) => {
    try {
      const log = req.body;
      if (!log || typeof log !== 'object' || !Number.isSafeInteger(Number(log.id))) {
        res.status(400).json({ error: 'Invalid sync log payload.' });
        return;
      }
      res.json({ sqliteInfo: appendSyncLog(log) });
    } catch (err) {
      console.error('SQLite sync log insert error:', err);
      res.status(400).json({ error: 'Failed to save sync log to SQLite3.' });
    }
  });

  app.delete('/api/db/logs', (_req, res) => {
    try {
      res.json({ sqliteInfo: clearSyncLogs() });
    } catch (err) {
      console.error('SQLite sync log clear error:', err);
      res.status(500).json({ error: 'Failed to clear sync logs in SQLite3.' });
    }
  });

  app.post('/api/db/photos', (req, res) => {
    try {
      const photo = req.body;
      if (!photo || typeof photo !== 'object' || typeof photo.id !== 'string') {
        res.status(400).json({ error: 'Invalid photo payload.' });
        return;
      }
      res.json({ sqliteInfo: upsertCapturedPhoto(photo) });
    } catch (err) {
      console.error('SQLite photo upsert error:', err);
      res.status(400).json({ error: 'Failed to save photo to SQLite3.' });
    }
  });

  app.delete('/api/db/photos/:id', (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id) {
        res.status(400).json({ error: 'Invalid photo ID.' });
        return;
      }
      res.json({ sqliteInfo: deleteCapturedPhotoById(id) });
    } catch (err) {
      console.error('SQLite photo delete error:', err);
      res.status(400).json({ error: 'Failed to delete photo from SQLite3.' });
    }
  });

  app.put('/api/db/settings', (req, res) => {
    try {
      const { key, value } = req.body as { key?: unknown; value?: unknown };
      if (typeof key !== 'string' || !ALLOWED_SETTING_KEYS.has(key)) {
        res.status(400).json({ error: 'Invalid or unsupported setting key.' });
        return;
      }
      res.json({ sqliteInfo: upsertSetting(key, value) });
    } catch (err) {
      console.error('SQLite setting upsert error:', err);
      res.status(400).json({ error: 'Failed to save setting to SQLite3.' });
    }
  });

  app.post('/api/db/account', (req, res) => {
    try {
      const account = req.body;
      if (!account || typeof account !== 'object' || typeof account.uid !== 'string' || !account.uid.trim()) {
        res.status(400).json({ error: 'Invalid account payload.' });
        return;
      }
      res.json({ sqliteInfo: upsertUserAccount(account) });
    } catch (err) {
      console.error('SQLite account upsert error:', err);
      res.status(400).json({ error: 'Failed to save account record to SQLite3.' });
    }
  });

  // Server-side Gemini AI Audio & Transcript Analysis
  app.post('/api/gemini/analyze', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    try {
      const {
        title,
        fileName,
        durationSeconds,
        fileSizeMb,
        sourceStream,
        existingTranscription,
        customPrompt,
        audioBase64,
        mimeType,
        language,
      } = req.body as {
        title?: string;
        fileName?: string;
        durationSeconds?: number;
        fileSizeMb?: number;
        sourceStream?: string;
        existingTranscription?: string;
        customPrompt?: string;
        audioBase64?: string;
        mimeType?: string;
        language?: 'FRENCH' | 'ENGLISH';
      };

      const isFr = language !== 'ENGLISH';

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const promptInstruction = isFr
        ? `Tu es l'assistant IA Gemini intégré à Audio Sync Hub (Z-CORE).
Analyse cet enregistrement audio et ses métadonnées :
- Titre : ${title || 'Sans titre'}
- Fichier : ${fileName || 'audio.webm'}
- Durée : ${durationSeconds ?? 0} secondes
- Taille : ${fileSizeMb ?? 0} MB
- Flux Source : ${sourceStream || 'Micro Local'}
${existingTranscription ? `- Transcription / Notes existantes : "${existingTranscription}"` : ''}
${customPrompt ? `- Consigne utilisateur prioritaire : "${customPrompt}"` : ''}

Fournis une réponse JSON structurée en français avec :
1. "summary" : Synthèse exécutive claire et concise (2 à 4 phrases).
2. "transcription" : Transcription textuelle exacte et épurée de l'audio (si un fichier audio est joint, transcris-le fidèlement ; sinon améliore/nettoie la transcription existante ou résume le contenu vocal connu).
3. "keyPoints" : Liste de 3 à 5 points clés et actions recommandées.`
        : `You are the Gemini AI assistant integrated into Audio Sync Hub (Z-CORE).
Analyze this audio recording and its metadata:
- Title: ${title || 'Untitled'}
- File: ${fileName || 'audio.webm'}
- Duration: ${durationSeconds ?? 0} seconds
- Size: ${fileSizeMb ?? 0} MB
- Source Stream: ${sourceStream || 'Local Mic'}
${existingTranscription ? `- Existing Transcription / Notes: "${existingTranscription}"` : ''}
${customPrompt ? `- Priority User Prompt: "${customPrompt}"` : ''}

Return a structured JSON response in English with:
1. "summary": Clear and concise executive summary (2 to 4 sentences).
2. "transcription": Accurate, cleaned-up verbatim transcription of the audio (if audio is attached, transcribe it faithfully; otherwise refine existing transcription/notes).
3. "keyPoints": List of 3 to 5 key takeaways and recommended actions.`;

      const parts: Array<
        | { text: string }
        | { inlineData: { data: string; mimeType: string } }
      > = [];

      if (audioBase64 && mimeType) {
        parts.push({
          inlineData: {
            data: audioBase64,
            mimeType,
          },
        });
      }
      parts.push({ text: promptInstruction });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [{ role: 'user', parts }],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              transcription: { type: Type.STRING },
              keyPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['summary', 'transcription', 'keyPoints'],
          },
        },
      });

      const rawText = response.text || '{}';
      const parsed = JSON.parse(rawText) as {
        summary?: string;
        transcription?: string;
        keyPoints?: string[];
      };

      res.json({
        summary: parsed.summary || '',
        transcription: parsed.transcription || existingTranscription || '',
        keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
        rawResponse: rawText,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gemini API error';
      console.error('Gemini analyze error:', error);
      res.status(502).json({ error: message });
    }
  });

  // Server-side AI Prompt Runner for IA22 BIN_LANCER.HTML (Interactions API)
  app.post('/api/ai/ask', async (req, res) => {
    const body = req.body as { prompt?: unknown; includeRepoContext?: unknown } | null;
    const rawPrompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    const includeRepoContext = Boolean(body?.includeRepoContext);

    if (!rawPrompt) {
      res.status(400).json({ error: 'Veuillez saisir un prompt non vide.' });
      return;
    }

    if (rawPrompt.length > 16000) {
      res.status(400).json({ error: 'Le prompt dépasse la limite maximale autorisée (16 000 caractères).' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    try {
      const model = 'gemini-helium';
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const systemInstruction = includeRepoContext
        ? [
            'Tu es le moteur IA de IA22 — BIN_LANCER.HTML intégré à Audio Sync Hub (Z-CORE).',
            'Principe directeur : 0 AUTO · 1 clic = 1 action (exécution strictement manuelle, aucune action autonome non demandée).',
            'Contexte dépôt : https://github.com/milyes/repo (ORCID 0009-0007-7571-3178).',
            'Composants de référence : IA22 RECO V7 (capture audio manuelle), Mode HTML Direct (tu.html), IA22 Vision AI23N, console Termux/rclone, stockage SQLite3.',
            'Réponds de façon claire, concise, structurée et actionnable en français (ou dans la langue du prompt).',
          ].join(' ')
        : 'Tu es un assistant technique concis et précis. Réponds dans la langue du prompt avec des points clairs et des actions concrètes.';

      const interaction = await ai.interactions.create({
        model,
        input: rawPrompt,
        system_instruction: systemInstruction,
        store: false,
      });

      const answer = interaction.output_text?.trim() || '';
      if (!answer) {
        res.status(502).json({ error: 'Réponse vide renvoyée par le modèle.' });
        return;
      }

      res.json({
        answer,
        model,
      });
    } catch (error) {
      const errObj = error as { status?: number; message?: string };
      const status =
        typeof errObj?.status === 'number' && errObj.status >= 400 && errObj.status < 600
          ? errObj.status
          : 502;
      const message =
        error instanceof Error ? error.message : 'Erreur serveur lors de la requête IA.';
      console.error('AI ask error:', error);
      res.status(status).json({ error: message });
    }
  });

  // Validate external Live Stream URL reachability without browser CORS issues
  app.get('/api/stream/check', async (req, res) => {
    const rawUrl = String(req.query.url || '');
    const parsedUrl = isValidExternalHttpUrl(rawUrl);
    if (!parsedUrl) {
      res.status(400).json({
        reachable: false,
        reason: 'Invalid or disallowed stream URL.',
      });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    try {
      const response = await fetch(parsedUrl.toString(), {
        method: 'HEAD',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (AudioSyncHub/1.0)',
        },
      });
      clearTimeout(timeout);

      if (response.status >= 200 && response.status < 300) {
        res.json({ reachable: true, status: response.status });
        return;
      }

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location') || '';
        if (
          location.includes('error.tvnow.best') ||
          location.includes('/error') ||
          location.includes('e01.mp4')
        ) {
          res.json({
            reachable: false,
            status: response.status,
            reason:
              'Le fournisseur de flux (tvnow.best) a expiré et redirige vers une page d’erreur.',
          });
          return;
        }
        res.json({ reachable: true, status: response.status, location });
        return;
      }

      res.json({
        reachable: false,
        status: response.status,
        reason: `HTTP ${response.status} from stream server`,
      });
    } catch (err) {
      clearTimeout(timeout);
      res.json({
        reachable: false,
        reason:
          err instanceof Error
            ? err.message
            : 'Connection failed or timed out',
      });
    }
  });

  // Ping IA22 Cloudflare Tunnel URL
  app.get('/api/ia22/ping', async (req, res) => {
    const rawUrl = String(req.query.url || '');
    const parsedUrl = isValidExternalHttpUrl(rawUrl);
    if (!parsedUrl) {
      res.status(400).json({
        success: false,
        statusCode: -1,
        latencyMs: 0,
        error: 'Invalid or disallowed tunnel URL.',
      });
      return;
    }

    const startTime = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);

    try {
      const response = await fetch(parsedUrl.toString(), {
        method: 'HEAD',
        redirect: 'follow',
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const latencyMs = Date.now() - startTime;
      const success = response.status >= 200 && response.status < 400;
      res.json({
        success,
        statusCode: response.status,
        latencyMs,
      });
    } catch (err) {
      clearTimeout(timeout);
      const latencyMs = Date.now() - startTime;
      res.json({
        success: false,
        statusCode: -1,
        latencyMs,
        error: err instanceof Error ? err.message : 'Timeout',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Audio Sync Hub server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
