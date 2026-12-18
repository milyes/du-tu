# Audio Sync Hub (Z-CORE Edition)

**Audio Sync Hub** is a full-stack React, TypeScript, Tailwind CSS, and Express web application for live voice recording, automated Rclone & Google Drive cloud synchronization, contact & recipient management, Termux / IA22 macro orchestration, live HLS stream playback, and server-side Gemini AI audio analysis.

---

## Key Features

- **Live Voice Studio & Audio Vault**: Real-time WebAudio microphone capture (`getUserMedia` + `AnalyserNode`), 5-second Voice Activity Detection (VAD) auto-pause/auto-resume, IndexedDB binary audio storage, variable-speed playback, interactive waveform scrubbing, and batch Rclone sync.
- **Cloud Sync, Rclone & Google Drive**: Interactive Rclone configuration (`--dry-run`, `--bwlimit`, `--verbose`, Wi-Fi/unmetered constraints), Recharts transfer analytics (`7J` / `14J` / `30J`), Drive file index, upload progress tracking, and a direct Rclone CLI console.
- **Contacts & Recipients Directory**: Full contact CRUD, Google Contacts CSV import, starred filtering, quick `tel:` / `sms:` / Google Maps links, and audio memo sharing.
- **Termux, IA22 & Windows S24 Console**: 15 parameterized Termux scripts, custom macro CRUD, shell runner, and IA22 Cloudflare tunnel ping / ADB session management.
- **Live Stream Player**: Supports `.m3u8` HLS streams via `hls.js`, WebView `<iframe>` mode for Z-CORE endpoints, and server-side stream reachability checks (`/api/stream/check`).
- **Gemini AI Studio**: Server-side audio analysis and transcription synthesis via `@google/genai` (`POST /api/gemini/analyze`).
- **Camera Snapshot Vault & Device Profiles**: Live browser camera capture (`getUserMedia`) with Rclone sync and Galaxy S22 (`SM-S901W`) configuration reference viewer.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide React, Recharts, `hls.js`
- **Backend**: Node.js, Express (`server.ts`), `@google/genai`
- **Storage**: Browser `IndexedDB` (audio blobs) & `localStorage` (settings, logs, contacts, macros)

---

## Getting Started

1. **Configure Environment Variables**:
   Copy `.env.example` to `.env` and set your Gemini API key:
   ```bash
   GEMINI_API_KEY=your_api_key_here
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Run in Development** (Express + Vite middleware on port `3000`):
   ```bash
   npm run dev
   ```

4. **Type-Check & Build for Production**:
   ```bash
   npm run lint
   npm run build
   npm start
   ```

---

## License & Signature

- **License**: `NETSECUREPRO.CA` — Loi 25 Local-First Architecture
- **Core**: `GEMIN CORE V7 PRO FINAL`
- **IA Logic Signature**: `ZOUBIROU-IA-2025`
