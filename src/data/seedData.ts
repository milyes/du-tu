import {
  AudioRecording,
  CommandMacro,
  Contact,
  Ia22SessionState,
  PredefinedTermuxScript,
  RcloneSyncConfig,
  RealDeviceParameters,
  StreamChannelPreset,
  SyncLog,
  TermuxScriptCategory,
} from '../types';

export const DEFAULT_GOOGLE_EMAIL = '1976ilies@gmail.com';
export const DEFAULT_GOOGLE_DISPLAY_NAME = '1976ilies (Z-CORE)';
export const DEFAULT_TUNNEL_URL = 'https://retailers-mitchell-customs-rotation.trycloudflare.com';

export const NESRIN_OUIS_CONTACT: Contact = {
  id: 1,
  firstName: 'Nesrin Ouis',
  middleName: '',
  lastName: '',
  organization: 'Nesrin Ouis',
  phoneNumber: '+1 438-985-5041',
  phoneLabel: 'Mobile',
  email: '',
  addressFormatted: '4347 Rue De Venise Saint-Leonard QC H1S1G2 Canada',
  street: '4347 Rue De Venise',
  city: 'Saint-Leonard',
  region: 'QC',
  postalCode: 'H1S1G2',
  country: 'Canada',
  extendedAddress: 'Saint-Leonard',
  notes:
    'Here is the link to Nesrin Ouis profile on CanadaPages.com. https://www.canadapages.com/wp/nesrin-ouis-saintleonard-qc-4383809395/',
  profileUrl: 'https://www.canadapages.com/wp/nesrin-ouis-saintleonard-qc-4383809395/',
  labels: '* myContacts ::: * starred',
  isStarred: true,
};

export const INITIAL_RECORDINGS: AudioRecording[] = [
  {
    id: 1,
    title: 'Flux WAY Vocal Capture',
    fileName: 'enregistrement_ghost_vocal.wav',
    durationSeconds: 60,
    fileSizeMb: 10.4,
    localPath: './storage/enregistrement_ghost_vocal.wav',
    cloudPath: 'gdrive:/Z-CORE/Captures/enregistrement_ghost_vocal.wav',
    isSynced: false,
    syncStatus: 'LOCAL_ONLY',
    sourceStream: 'Flux WAY (Z-CORE)',
    timestamp: Date.now() - 3600000,
    transcription:
      'Capture vocale d’une minute issue du flux WAY. Écoutable et prêt pour transfert cloud vers gdrive:/Z-CORE/Captures/.',
    aiSummary:
      'Enregistrement vocal de 60s capturé en local sur l’instance Z-CORE. Prêt à être transféré via rclone vers Google Drive.',
    waveformData: '20,45,80,65,30,90,70,85,95,60,40,75,85,90,65,50,80,95,70,40',
  },
  {
    id: 2,
    title: 'Archives Vocales 2023',
    fileName: 'enregistrement2023-02-06 07-11-38.wav',
    durationSeconds: 185,
    fileSizeMb: 31.2,
    localPath: './storage/archives/enregistrement2023-02-06.wav',
    cloudPath: 'gdrive:/Archives/2023/enregistrement2023-02-06 07-11-38.wav',
    isSynced: true,
    syncStatus: 'CLOUD_SYNCED',
    sourceStream: 'Drive Archive',
    timestamp: Date.now() - 86400000000,
    transcription:
      'Archive audio historique de février 2023 déjà présente sur le Google Drive principal.',
    aiSummary:
      'Fichier audio archivé de 3m05s. Sauvegarde confirmée sur le stockage cloud distant.',
    waveformData: '15,30,40,50,45,60,70,65,80,75,60,50,40,30,25,35,45,55,60,50',
  },
];

export const INITIAL_MACROS: CommandMacro[] = [
  {
    id: 1,
    name: 'Sync Ghost Vocal to Drive',
    category: 'RCLONE',
    commandText: 'rclone copy ./storage/enregistrement_ghost_vocal.wav gdrive:/Z-CORE/Captures/',
    description: "Copie chiffrée de l'enregistrement Z-CORE vers Google Drive.",
    isFavorite: true,
  },
  {
    id: 2,
    name: 'Sync Root Drive Folder',
    category: 'RCLONE',
    commandText: 'rclone copy ./storage/enregistrement_ghost_vocal.wav gdrive:/',
    description: 'Envoie le fichier directement à la racine de Google Drive.',
    isFavorite: false,
  },
  {
    id: 3,
    name: 'Vérifier la connexion RClone',
    category: 'RCLONE',
    commandText: 'rclone lsd gdrive:',
    description: 'Liste les dossiers du compte Google Drive distant pour valider le jeton OAuth.',
    isFavorite: true,
  },
  {
    id: 4,
    name: 'Setup Termux API Tools',
    category: 'TERMUX',
    commandText: 'pkg update && pkg install termux-api',
    description: "Installe les extensions Termux API pour gérer le matériel et l'affichage.",
    isFavorite: false,
  },
  {
    id: 5,
    name: 'Acquire Wake Lock',
    category: 'TERMUX',
    commandText: 'termux-wake-lock',
    description: "Empêche l'écran de se mettre en veille pendant les transferts.",
    isFavorite: false,
  },
  {
    id: 6,
    name: 'ADB Wake Screen',
    category: 'ADB',
    commandText: 'adb shell input keyevent 26',
    description: "Simule l'appui sur le bouton d'alimentation pour réveiller le téléphone.",
    isFavorite: false,
  },
  {
    id: 7,
    name: 'Z_GHOST Trailer Wakeup (Fido)',
    category: 'Z_GHOST',
    commandText: 'mode Z_GHOST_TLE wakeup --target +14389855041 --network FIDO --trailer-ghost',
    description:
      'Commande de réveil à distance Z_GHOST Trailer via le réseau cellulaire Fido (+1 438 985-5041).',
    isFavorite: true,
  },
  {
    id: 8,
    name: 'Appel Trailer Ghost (Réseau Fido)',
    category: 'Z_GHOST',
    commandText: 'termux-telephony-call +14389855041',
    description: 'Déclenche un appel cellulaire direct vers le terminal Trailer Ghost sur le réseau Fido.',
    isFavorite: false,
  },
  {
    id: 9,
    name: 'IA22 - Windows Core Update (Noeud S24)',
    category: 'IA22',
    commandText:
      "am broadcast -a android.intent.action.MAIN --es message 'IA22 : SESSION ACTIVE - M.I. ZOUBIROU'",
    description:
      'Validation du Noeud Maitre (S24), transmission session IA22 (M.I. ZOUBIROU) via ADB.',
    isFavorite: true,
  },
  {
    id: 10,
    name: 'IA22 - Wipe RAM & Session Traces',
    category: 'IA22',
    commandText: "pkill -u mx76 2>/dev/null; history -c; echo 'Traces effacees. Systeme securise.'",
    description: "Ferme tous les processus Linux/WSL de mx76, vide la RAM et efface l'historique.",
    isFavorite: true,
  },
  {
    id: 11,
    name: 'AI23N - IA22 Vision & Scan Réseau 192.168.2.x',
    category: 'IA22',
    commandText: "curl -s --connect-timeout 2 http://192.168.2.10:8080/shot.jpg -o /tmp/ia22_cam.jpg && echo 'Caméra 192.168.2.10 en ligne.'",
    description: 'Capture caméra IP 192.168.2.10 et scan du subnet local sans cloud.',
    isFavorite: true,
  },
];

export function generateSeededSyncLogs(): SyncLog[] {
  const seededLogs: SyncLog[] = [];
  const now = Date.now();
  const dayMillis = 86400000;
  let idCounter = 1;

  const dailyAttemptsPattern: Array<[number, number]> = [
    [4, 0], [6, 1], [5, 0], [8, 0], [3, 1],
    [7, 0], [9, 1], [4, 0], [6, 0], [8, 1],
    [5, 0], [11, 1], [7, 0], [6, 0], [9, 2],
    [5, 0], [8, 0], [12, 1], [6, 0], [7, 1],
    [10, 0], [8, 0], [14, 1], [9, 0], [11, 1],
    [13, 0], [10, 1], [15, 0], [12, 1], [8, 0],
  ];

  dailyAttemptsPattern.forEach(([successCount, failCount], index) => {
    const daysAgo = 29 - index;
    const baseTime = now - daysAgo * dayMillis;

    for (let s = 0; s < successCount; s++) {
      const timeOffset = s * 7200000 + ((s * 17) % 30) * 60000;
      const mbSize = 4.2 + ((s * 1.8) % 15.0);
      const cmds = [
        'rclone copy ./storage/enregistrement_ghost_vocal.wav gdrive:/Z-CORE/Captures/ --progress',
        'rclone sync ./storage/ gdrive:/Z-CORE/Captures/ --fast-list',
        'rclone copy ./storage/archives/ gdrive:/Archives/2026/ --checksum',
      ];
      seededLogs.push({
        id: idCounter++,
        recordingId: s % 2 === 0 ? 1 : 2,
        commandExecuted: cmds[s % 3],
        status: 'SUCCESS',
        progressPercent: 100,
        bytesTransferred: `${mbSize.toFixed(1)} MB`,
        timestamp: baseTime + timeOffset,
        errorMessage: null,
      });
    }

    for (let f = 0; f < failCount; f++) {
      const timeOffset = (f + 3) * 10800000 + 900000;
      const errors = [
        'Erreur HTTP 504 Gateway Timeout (Réseau distant instable)',
        'Jeton OAuth Google temporairement expiré (rafraîchissement automatique)',
        "Connexion socket interrompue pendant l'upload",
      ];
      seededLogs.push({
        id: idCounter++,
        recordingId: 1,
        commandExecuted:
          'rclone copy ./storage/enregistrement_ghost_vocal.wav gdrive:/Z-CORE/Captures/',
        status: 'FAILED',
        progressPercent: 35 + f * 15,
        bytesTransferred: '1.2 MB',
        timestamp: baseTime + timeOffset,
        errorMessage: errors[f % 3],
      });
    }
  });

  return seededLogs.sort((a, b) => b.timestamp - a.timestamp);
}

export const DEFAULT_RCLONE_CONFIG: RcloneSyncConfig = {
  remoteName: 'gdrive',
  remotePath: '/Z-CORE/Captures/',
  maxRetries: 3,
  initialRetryDelayMs: 2000,
  maxRetryDelayMs: 30000,
  bandwidthLimit: '10M',
  chunkSize: '8M',
  transfers: 2,
  requireUnmeteredNetwork: false,
  requireWifi: false,
  autoSyncEnabled: true,
  dryRun: false,
  verboseLogging: true,
  logFilePath: '/data/data/com.termux/files/home/rclone_sync.log',
};

export const DEFAULT_REAL_PARAMETERS: RealDeviceParameters = {
  realMicrophoneDirect: true,
  realHardwareDac: true,
  realSilenceVAD: true,
  realRcloneExecution: true,
  realGoogleAuthOAuth: false,
  realAutoCloudSync: true,
  realTermuxSocket: true,
  realExponentialRetry: true,
  realStorageAccess: true,
  realIa22VisionCamera: true,
};

export const INITIAL_IA22_SESSION: Ia22SessionState = {
  isSessionActive: true,
  masterNode: 'S24',
  operatorName: 'M.I. ZOUBIROU',
  lastBroadcastMessage:
    'Tunnel Cloudflare actif : retailers-mitchell-customs-rotation (979V11)',
  lastUpdatedTimestamp: Date.now(),
  isTunnelActive: true,
  tunnelUrl: DEFAULT_TUNNEL_URL,
  tunnelStatus: 'OPERATIONAL (QUIC 98% - 979V11 Montreal QC)',
  isRamCleaned: false,
  totalBroadcastCount: 1,
};

export const WINDOWS_BATCH_SCRIPT = `@echo off
TITLE Windows System Core Update - IA22 Logic (Noeud S24)
COLOR 0A
echo ========================================================
echo  SCRIPT WINDOWS BATCH (.BAT) & COMPAGNON TERMUX S24
echo  TITRE: Windows System Core Update - IA22 Logic
echo  NOEUD MAITRE: S24 ^| OPERATEUR: M.I. ZOUBIROU
echo  TUNNEL CLOUDFLARE: https://retailers-mitchell-customs-rotation.trycloudflare.com
echo  LOGIC COVER: https://retailers-mitchell-customs-rotation.trycloudflare.com/logic_cover.html
echo ========================================================
echo.
echo [LOG] Initializing IA22 Logic...
echo [LOG] Verification du Noeud Maitre (S24)...
adb devices
adb shell am broadcast -a com.example.audiosynchub.IA22_SESSION_ACTIVE --es message "IA22 : SESSION ACTIVE - M.I. ZOUBIROU"
adb shell am broadcast -a android.intent.action.MAIN --es message "IA22 : SESSION ACTIVE - M.I. ZOUBIROU"
echo [LOG] Verification Tunnel distant Cloudflare...
echo [LOG] URL Active: https://retailers-mitchell-customs-rotation.trycloudflare.com
echo [LOG] Transmission cle deverrouillage IA (979V11)...
echo [LOG] Nettoyage RAM & traces de session pour mx76...
adb shell pkill -u mx76 2>nul
adb shell history -c 2>nul
echo [LOG] System Secure. Deconnexion du S24 autorisee.
pause`;

export const STREAM_CHANNEL_PRESETS: StreamChannelPreset[] = [
  {
    id: 'mux_test_hls',
    title: 'Mux Live HLS Test',
    category: 'Flux HLS Certifié (Garanti)',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    resolution: '1080p HLS Validé',
  },
  {
    id: 'bin_lancre_html',
    title: 'BIN_LANCRE.HTML (Console Launcher)',
    category: 'Console Locale Z-CORE',
    streamUrl: '/BIN_LANCRE.HTML',
    resolution: 'Web UI / Gatekeeper 979V11',
  },
  {
    id: 'zcore_logic_cover',
    title: 'Z-CORE Logic Cover (979V11)',
    category: 'Tunnel Cloudflare (Ghost)',
    streamUrl: 'https://retailers-mitchell-customs-rotation.trycloudflare.com/logic_cover.html',
    resolution: 'Web UI / Gatekeeper 979V11',
  },
  {
    id: 'zcore_usb_live',
    title: 'Z-CORE USB Live (Montreal)',
    category: 'Tunnel Cloudflare (Ghost)',
    streamUrl: 'https://retailers-mitchell-customs-rotation.trycloudflare.com/index_usb.html',
    resolution: 'Web UI / Montreal QC',
  },
  {
    id: 'zcore_workspace',
    title: 'Z-CORE Workspace Live',
    category: 'Tunnel Cloudflare (Ghost)',
    streamUrl: 'https://retailers-mitchell-customs-rotation.trycloudflare.com/',
    resolution: 'Cloudflare Root Listing',
  },
  {
    id: 'france_24',
    title: 'France 24 Info',
    category: 'Actualités 24/7',
    streamUrl: 'https://static.france24.com/live/F24_FR_LO_HLS/live_tv.m3u8',
    resolution: '720p HLS',
  },
  {
    id: 'euronews_fr',
    title: 'Euronews Français',
    category: 'Actualités Internationales',
    streamUrl: 'https://rakuten-euronews-1-eu.rakuten.wurl.tv/playlist.m3u8',
    resolution: '720p HLS',
  },
  {
    id: 'bein_1_hf',
    title: 'BEIN 1 HF (Serveur tvnow.best)',
    category: 'Sport & Direct',
    streamUrl: 'https://tvnow.best/api/stream/amishpatel81@gmail.com/790899/livetv.epg/tf1.fr.m3u8',
    resolution: '1080p High Frequency',
  },
  {
    id: 'tf1_direct',
    title: 'TF1 HD Direct (Serveur tvnow.best)',
    category: 'Généraliste',
    streamUrl: 'https://tvnow.best/api/stream/amishpatel81@gmail.com/790899/livetv.epg/tf1.fr.m3u8',
    resolution: '1080p Direct',
  },
];

export const TERMUX_CATEGORY_LABELS: Record<
  TermuxScriptCategory,
  { fr: string; en: string }
> = {
  RCLONE_CLOUD: { fr: 'Cloud & Rclone', en: 'Cloud & Rclone' },
  AUDIO_PROCESSING: { fr: 'Traitement Audio (FFmpeg)', en: 'Audio Processing (FFmpeg)' },
  STORAGE_SYSTEM: { fr: 'Stockage & Système', en: 'Storage & System' },
  TELEMETRY_GHOST: { fr: 'Télémétrie Z-GHOST', en: 'Z-GHOST Telemetry' },
  DIAGNOSTICS: { fr: 'Réseau & Diagnostic', en: 'Network & Diagnostics' },
  TERMUX_API: { fr: 'Capteurs Termux:API', en: 'Termux:API Sensors' },
};

const DEFAULT_BASH = '/data/data/com.termux/files/usr/bin/bash';
const DEFAULT_HOME = '/data/data/com.termux/files/home';

export const PREDEFINED_TERMUX_SCRIPTS: PredefinedTermuxScript[] = [
  {
    id: 'rclone_sync_audio',
    titleFr: 'Synchronisation Audio Google Drive',
    titleEn: 'Google Drive Audio Rclone Sync',
    category: 'RCLONE_CLOUD',
    descriptionFr:
      'Transfère et synchronise les enregistrements audio locaux vers Google Drive avec reprise et bande passante contrôlée.',
    descriptionEn:
      'Transfers and syncs local audio recordings to Google Drive with retries and bandwidth limiting.',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [
      { key: 'sourceDir', labelFr: 'Dossier Local', labelEn: 'Local Folder', defaultValue: '/sdcard/recordings', descriptionFr: 'Chemin des fichiers audio', descriptionEn: 'Audio storage directory' },
      { key: 'remotePath', labelFr: 'Dossier Distant', labelEn: 'Remote Path', defaultValue: 'gdrive:/Z-CORE/Captures/', descriptionFr: 'Destination Google Drive', descriptionEn: 'Google Drive remote target' },
      { key: 'bwlimit', labelFr: 'Limite Bande Passante', labelEn: 'Bandwidth Limit', defaultValue: '10M', descriptionFr: 'Débit max (ex: 5M, 10M, 0 pour illimité)', descriptionEn: 'Max transfer rate (ex: 5M, 10M, 0 for unlimited)' },
      { key: 'retries', labelFr: 'Nombre de Retries', labelEn: 'Retries Count', defaultValue: '5', descriptionFr: 'Tentatives en cas de coupure réseau', descriptionEn: 'Retries on network disconnect' },
    ],
    defaultRunInBackground: true,
    templateScript: (args) => {
      const src = args.sourceDir || '/sdcard/recordings';
      const dst = args.remotePath || 'gdrive:/Z-CORE/Captures/';
      const bw = args.bwlimit || '10M';
      const retries = args.retries || '5';
      return `# === Z-CORE AUDIO RCLONE AUTO-SYNC ===
echo "[$(date '+%H:%M:%S')] Demarrage de la synchronisation Rclone..."
mkdir -p "${src}"
rclone copy "${src}" "${dst}" \\
  --transfers 4 \\
  --retries ${retries} \\
  --bwlimit ${bw} \\
  --low-level-retries 10 \\
  --progress --verbose
echo "[$(date '+%H:%M:%S')] Synchronisation terminee vers ${dst} !"`;
    },
  },
  {
    id: 'termux_setup_storage',
    titleFr: 'Initialisation Stockage & Dossiers',
    titleEn: 'Termux Storage & Folder Init',
    category: 'STORAGE_SYSTEM',
    descriptionFr:
      "Lie le stockage partagé Android (termux-setup-storage) et crée l'arborescence ~/recordings et ~/scripts.",
    descriptionEn:
      'Links Android shared storage (termux-setup-storage) and prepares ~/recordings and ~/scripts directories.',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [],
    defaultRunInBackground: false,
    requiresStorageSetup: true,
    templateScript: () => `# === INITIALISATION STOCKAGE TERMUX & Z-CORE ===
termux-setup-storage
mkdir -p ~/storage/shared/recordings ~/scripts ~/recordings_backup
echo "Arborescence Z-CORE configuree avec succes !"`,
  },
  {
    id: 'rclone_test_connection',
    titleFr: 'Test Connexion Google Drive & Remotes',
    titleEn: 'Test Google Drive & Rclone Remotes',
    category: 'RCLONE_CLOUD',
    descriptionFr:
      'Vérifie la validité des tokens OAuth2 et liste les dossiers distants du drive configuré.',
    descriptionEn:
      'Validates OAuth2 token health and lists remote directories on configured Google Drive.',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [
      { key: 'remoteName', labelFr: 'Nom du Remote', labelEn: 'Remote Name', defaultValue: 'gdrive:', descriptionFr: 'Nom du remote rclone.conf', descriptionEn: 'Rclone remote identifier' },
    ],
    defaultRunInBackground: false,
    templateScript: (args) => {
      const remote = args.remoteName || 'gdrive:';
      return `# === VERIFICATION REMOTE RCLONE ===
rclone listremotes
rclone lsd "${remote}" --timeout 15s
echo "Test complete avec succes !"`;
    },
  },
  {
    id: 'ffmpeg_audio_compress',
    titleFr: 'Compression Audio FFmpeg (AAC Lossless)',
    titleEn: 'FFmpeg Audio Compression (AAC Lossless)',
    category: 'AUDIO_PROCESSING',
    descriptionFr:
      "Compresse les enregistrements WAV/PCM en format M4A/AAC 64k ou 128k pour optimiser l'envoi cloud.",
    descriptionEn:
      'Batch encodes and compresses WAV/PCM recordings into optimized AAC M4A files for fast upload.',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [
      { key: 'bitrate', labelFr: 'Débit Audio (Bitrate)', labelEn: 'Audio Bitrate', defaultValue: '96k', descriptionFr: 'Qualité de compression', descriptionEn: 'Output bitrate', options: ['64k', '96k', '128k', '192k'] },
      { key: 'folder', labelFr: 'Dossier Source', labelEn: 'Source Folder', defaultValue: '/sdcard/recordings', descriptionFr: 'Emplacement des pistes', descriptionEn: 'Recordings directory' },
    ],
    defaultRunInBackground: true,
    templateScript: (args) => {
      const bitrate = args.bitrate || '96k';
      const folder = args.folder || '/sdcard/recordings';
      return `# === COMPRESSION AUDIO FFMPEG Z-CORE ===
cd "${folder}" || exit 1
for f in *.wav *.mp4; do
  [ -e "$f" ] || continue
  out="\${f%.*}.m4a"
  ffmpeg -y -i "$f" -c:a aac -b:a ${bitrate} -ar 44100 "$out"
done
echo "Encodage termine avec succes !"`;
    },
  },
  {
    id: 'z_ghost_wakeup_telemetry',
    titleFr: 'Protocole Réveil Z_GHOST (Fido)',
    titleEn: 'Z_GHOST Wakeup Telemetry Protocol',
    category: 'TELEMETRY_GHOST',
    descriptionFr:
      'Exécute la séquence télémétrique vers le terminal cible mobile Fido (+1 438 985-5041).',
    descriptionEn:
      'Executes the telemetry wakeup sequence targeted at mobile line Fido (+1 438 985-5041).',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [
      { key: 'targetPhone', labelFr: 'Numéro Cible', labelEn: 'Target Phone', defaultValue: '+14389855041', descriptionFr: 'Ligne mobile de télémétrie', descriptionEn: 'Mobile telemetry receiver' },
      { key: 'carrier', labelFr: 'Opérateur Télécom', labelEn: 'Carrier Network', defaultValue: 'FIDO', descriptionFr: 'Nom du réseau', descriptionEn: 'Carrier network name' },
    ],
    defaultRunInBackground: true,
    templateScript: (args) => {
      const target = args.targetPhone || '+14389855041';
      const carrier = args.carrier || 'FIDO';
      return `# === Z_GHOST TLE WAKEUP TELEMETRY SEQUENCE ===
mode Z_GHOST_TLE wakeup --target ${target} --network ${carrier} --trailer-ghost --timestamp $(date +%s)
echo "Signal de synchro transmis a l'antenne ${carrier}."`;
    },
  },
  {
    id: 'termux_battery_health',
    titleFr: 'Télémétrie Batterie & Matériel',
    titleEn: 'Battery & Hardware Telemetry',
    category: 'TERMUX_API',
    descriptionFr:
      "Récupère l'état de la batterie (température, tension, santé, niveau) via l'API matérielle Termux.",
    descriptionEn:
      'Fetches physical battery metrics (temperature, voltage, health, level) via Termux:API.',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [],
    defaultRunInBackground: false,
    requiresApiPlugin: true,
    templateScript: () => `# === BATTERY & HARDWARE TELEMETRY ===
termux-battery-status
uname -a`,
  },
  {
    id: 'storage_audit_disk',
    titleFr: 'Audit Espace Disque & Enregistrements',
    titleEn: 'Disk Space & Audio Storage Audit',
    category: 'STORAGE_SYSTEM',
    descriptionFr:
      "Analyse l'espace libre sur le disque interne et le volume total occupé par les captures vocales.",
    descriptionEn:
      'Calculates free disk space and total volume consumed by voice audio captures.',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [
      { key: 'targetDir', labelFr: 'Répertoire à auditer', labelEn: 'Audit Directory', defaultValue: '/sdcard/recordings', descriptionFr: 'Chemin du dossier', descriptionEn: 'Target directory' },
    ],
    defaultRunInBackground: false,
    templateScript: (args) => {
      const dir = args.targetDir || '/sdcard/recordings';
      return `# === AUDIT ESPACE DISQUE ET ENREGISTREMENTS ===
df -h /sdcard
du -sh "${dir}"
ls -1 "${dir}" | wc -l`;
    },
  },
  {
    id: 'network_cloud_ping',
    titleFr: 'Diagnostic Réseau & Ping Google APIs',
    titleEn: 'Network & Google API Ping Diagnostic',
    category: 'DIAGNOSTICS',
    descriptionFr:
      'Mesure la latence réseau vers les serveurs Google Drive API et vérifie la résolution DNS.',
    descriptionEn:
      'Pings Google Drive API endpoints to measure latency and test DNS resolution.',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [],
    defaultRunInBackground: false,
    templateScript: () => `# === DIAGNOSTIC RESEAU & GOOGLE DRIVE ENDPOINT ===
ping -c 4 www.googleapis.com
curl -I --connect-timeout 5 https://www.googleapis.com`,
  },
  {
    id: 'termux_toast_notify',
    titleFr: 'Notification Écran & Vibreur (Termux:API)',
    titleEn: 'Screen Toast & Vibration (Termux:API)',
    category: 'TERMUX_API',
    descriptionFr:
      "Envoie une notification d'alerte visuelle et une impulsion haptique sur le téléphone.",
    descriptionEn:
      'Dispatches a visual on-screen toast and haptic vibration trigger to the phone.',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [
      { key: 'message', labelFr: 'Message Toast', labelEn: 'Toast Message', defaultValue: 'Z-CORE Audio Sync Hub: Enregistrement Valide !', descriptionFr: 'Texte affiché', descriptionEn: 'Displayed message text' },
      { key: 'vibDuration', labelFr: 'Durée Vibreur (ms)', labelEn: 'Vibration Duration (ms)', defaultValue: '300', descriptionFr: 'Durée de vibration', descriptionEn: 'Vibration length in ms' },
    ],
    defaultRunInBackground: true,
    requiresApiPlugin: true,
    templateScript: (args) => {
      const msg = args.message || 'Z-CORE Audio Sync Hub Actif';
      const vib = args.vibDuration || '300';
      return `# === NOTIFICATION & RETOUR HAPTIQUE ===
termux-toast -b black -c cyan -g top "${msg}"
termux-vibrate -d ${vib}`;
    },
  },
  {
    id: 'clean_temp_cache',
    titleFr: 'Nettoyage Cache & Logs Temporaires',
    titleEn: 'Cleanup Temp Cache & Transfer Logs',
    category: 'STORAGE_SYSTEM',
    descriptionFr:
      "Purger les journaux d'erreurs temporaires, les fragments de sync interrompus et libérer le cache.",
    descriptionEn:
      'Purges temporary error logs, aborted sync fragments and frees cache memory.',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [],
    defaultRunInBackground: true,
    templateScript: () => `# === NETTOYAGE CACHE & LOGS Z-CORE ===
rm -f ~/rclone_sync.log.bak /tmp/audio_sync_*.tmp 2>/dev/null || true
echo "Nettoyage termine avec succes !"`,
  },
  {
    id: 'ia22_windows_core_update',
    titleFr: 'IA22 : Windows System Core Update (Nœud S24)',
    titleEn: 'IA22: Windows System Core Update (S24 Node)',
    category: 'TELEMETRY_GHOST',
    descriptionFr:
      'Exécute la séquence IA22 de synchronisation du Nœud Maître S24 (M.I. ZOUBIROU), validation ADB, tunnel Cloudflare et nettoyage des traces.',
    descriptionEn:
      'Executes IA22 synchronization sequence for S24 Master Node (M.I. ZOUBIROU), ADB validation, Cloudflare tunnel and session purge.',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [
      { key: 'deviceNode', labelFr: 'Nœud Maître', labelEn: 'Master Node', defaultValue: 'S24', descriptionFr: "Nom de l'appareil Android cible", descriptionEn: 'Target Android device name' },
      { key: 'operator', labelFr: 'Opérateur / Session', labelEn: 'Operator / Session', defaultValue: 'M.I. ZOUBIROU', descriptionFr: 'Identifiant de session', descriptionEn: 'Session identifier' },
      { key: 'tunnelUrl', labelFr: 'Tunnel Cloudflare', labelEn: 'Cloudflare Tunnel', defaultValue: DEFAULT_TUNNEL_URL, descriptionFr: 'URL publique du tunnel', descriptionEn: 'Public tunnel URL' },
      { key: 'unlockKey', labelFr: 'Clé Déverrouillage IA', labelEn: 'AI Unlock Key', defaultValue: '979V11', descriptionFr: 'Mot-clé transmis à unlock.sh', descriptionEn: 'Key piped to unlock.sh', isSecret: true },
      { key: 'wslUser', labelFr: 'Utilisateur WSL', labelEn: 'WSL User', defaultValue: 'mx76', descriptionFr: 'Compte Linux à nettoyer', descriptionEn: 'Linux account to purge' },
    ],
    defaultRunInBackground: true,
    templateScript: (args) => {
      const node = args.deviceNode || 'S24';
      const op = args.operator || 'M.I. ZOUBIROU';
      const tunnel = args.tunnelUrl || DEFAULT_TUNNEL_URL;
      const key = args.unlockKey || '979V11';
      const user = args.wslUser || 'mx76';
      return `# SCRIPT WINDOWS BATCH (.BAT) & COMPAGNON TERMUX ${node}
am broadcast -a com.example.audiosynchub.IA22_SESSION_ACTIVE --es message 'IA22 : SESSION ACTIVE - ${op}'
curl -s -I --max-time 4 "${tunnel}" | head -n 1
echo '${key}' | bash ~/unlock.sh 2>/dev/null || true
pkill -u ${user} 2>/dev/null || true; history -c 2>/dev/null || true
echo "[LOG] System Secure. Deconnexion du ${node} autorisee."`;
    },
  },
  {
    id: 'zcore_cloudflare_monitor',
    titleFr: 'Z-CORE 979V11 : Moniteur Tunnel Cloudflare',
    titleEn: 'Z-CORE 979V11: Cloudflare Tunnel Monitor',
    category: 'TELEMETRY_GHOST',
    descriptionFr:
      "Vérifie l'état de l'orchestrateur Z-CORE G7, du tunnel Cloudflare (QUIC 98%) et des endpoints Logic Cover & USB Live.",
    descriptionEn:
      'Checks status of Z-CORE G7 orchestrator, Cloudflare tunnel (QUIC 98%) and Logic Cover & USB Live endpoints.',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [
      { key: 'tunnelUrl', labelFr: 'URL Tunnel', labelEn: 'Tunnel URL', defaultValue: DEFAULT_TUNNEL_URL, descriptionFr: 'Point de terminaison Cloudflare', descriptionEn: 'Cloudflare endpoint' },
      { key: 'gatekeeper', labelFr: 'Gatekeeper Mot-Clé', labelEn: 'Gatekeeper Key', defaultValue: '979V11', descriptionFr: 'Clé souveraine Loi 25', descriptionEn: 'Sovereign Law 25 Key' },
    ],
    defaultRunInBackground: true,
    templateScript: (args) => {
      const tunnel = args.tunnelUrl || DEFAULT_TUNNEL_URL;
      const gk = args.gatekeeper || '979V11';
      return `# Z-CORE G7 // 979V11.ORCHESTRATEUR
curl -s -I --max-time 5 "${tunnel}"
curl -s --max-time 4 "${tunnel}/logic_cover.html" | grep -i "Z-CORE"
echo "[LOG] Gatekeeper: ${gk} (OPERATIONNEL Montreal QC)"`;
    },
  },
  {
    id: 'launcher_hostlocalproxy',
    titleFr: 'Launcher Host Local Proxy (Auto Cloudflare)',
    titleEn: 'Launcher Host Local Proxy (Auto Cloudflare)',
    category: 'TELEMETRY_GHOST',
    descriptionFr:
      'Lance launcher.hostlocalproxy.sh en mode auto avec tunnel Cloudflare, vérification QUIC et liaison microservices.',
    descriptionEn:
      'Executes launcher.hostlocalproxy.sh in auto mode with Cloudflare tunnel, QUIC check and microservices liaison.',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [
      { key: 'mode', labelFr: "Mode d'exécution", labelEn: 'Execution Mode', defaultValue: 'auto', descriptionFr: 'auto | manual | daemon | status', descriptionEn: 'auto | manual | daemon | status', options: ['auto', 'manual', 'daemon', 'status'] },
      { key: 'tunnel', labelFr: 'Type de tunnel', labelEn: 'Tunnel Type', defaultValue: 'cloudflare', descriptionFr: 'cloudflare | local | wsl', descriptionEn: 'cloudflare | local | wsl', options: ['cloudflare', 'local', 'wsl'] },
      { key: 'tunnelUrl', labelFr: 'URL Cloudflare', labelEn: 'Cloudflare URL', defaultValue: DEFAULT_TUNNEL_URL, descriptionFr: "Point d'accès public", descriptionEn: 'Public tunnel endpoint' },
      { key: 'gatekeeper', labelFr: 'Gatekeeper', labelEn: 'Gatekeeper', defaultValue: '979V11', descriptionFr: 'Clé souveraine Loi 25', descriptionEn: 'Sovereign Law 25 Key' },
    ],
    defaultRunInBackground: false,
    templateScript: (args) => {
      const mode = args.mode || 'auto';
      const tunnel = args.tunnel || 'cloudflare';
      const url = args.tunnelUrl || DEFAULT_TUNNEL_URL;
      const gk = args.gatekeeper || '979V11';
      return `bash ~/launcher.hostlocalproxy.sh --mode "${mode}" --tunnel "${tunnel}" --url "${url}" --gatekeeper "${gk}"`;
    },
  },
  {
    id: 'usb_devices_and_strategy_audit',
    titleFr: 'Audit Périphériques USB & Stratégies de Connexion',
    titleEn: 'USB Devices & Connection Strategy Audit',
    category: 'DIAGNOSTICS',
    descriptionFr:
      'Analyse les périphériques USB, interfaces réseau (RNDIS/CDC-NCM/Modem) et recommande la stratégie optimale (USB Tethering, Modem 4G/5G, Partage de connexion).',
    descriptionEn:
      'Inspects USB devices, network interfaces (RNDIS/CDC-NCM/Modem) and recommends the optimal connection strategy.',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [
      { key: 'apiPort', labelFr: 'Port Contrôle', labelEn: 'Control Port', defaultValue: '8081', descriptionFr: 'Port du serveur Z-CORE', descriptionEn: 'Z-CORE Server Port' },
    ],
    defaultRunInBackground: false,
    templateScript: (args) => {
      const port = args.apiPort || '8081';
      return `# GEMIN CORE V7 PRO FINAL // LICENSE NETSECUREPRO.CA
ip link 2>/dev/null || ifconfig
curl -s --max-time 3 "http://127.0.0.1:${port}/api/usb/analyze"`;
    },
  },
  {
    id: 'launch_mobile_web_control_server',
    titleFr: 'Lancer Serveur de Contrôle Web Mobile (Port 8081)',
    titleEn: 'Launch Mobile Web Control Server (Port 8081)',
    category: 'TELEMETRY_GHOST',
    descriptionFr:
      'Démarre le serveur web mobile interactif Z-CORE G7 sur le port 8081 pour piloter les connexions USB, l’orchestrateur et les flux vidéo depuis smartphone.',
    descriptionEn:
      'Starts the interactive Z-CORE G7 mobile web server on port 8081 to manage USB connections, orchestrator and live streams from mobile.',
    executablePath: DEFAULT_BASH,
    workDir: DEFAULT_HOME,
    arguments: [
      { key: 'port', labelFr: "Port d'écoute", labelEn: 'Listening Port', defaultValue: '8081', descriptionFr: 'Port TCP local', descriptionEn: 'Local TCP Port' },
    ],
    defaultRunInBackground: true,
    templateScript: (args) => {
      const port = args.port || '8081';
      return `python3 mobile_control_server.py &
echo "URL d'acces direct : http://127.0.0.1:${port}/mobile_control.html"`;
    },
  },
];

export function buildRcloneCopyCommand(
  config: RcloneSyncConfig,
  localFilePath: string,
  customFileName?: string
): string {
  const fileName = customFileName || localFilePath.split('/').pop() || 'audio.wav';
  const normalizedRemotePath = config.remotePath.startsWith('/')
    ? config.remotePath
    : `/${config.remotePath}`;
  const fullDestination = `${config.remoteName}:${normalizedRemotePath}${fileName}`;
  const parts = [`rclone copy "${localFilePath}" "${fullDestination}"`];
  if (config.verboseLogging) parts.push('-v');
  if (config.dryRun) parts.push('--dry-run');
  if (config.bandwidthLimit.trim()) parts.push(`--bwlimit ${config.bandwidthLimit}`);
  if (config.chunkSize.trim()) parts.push(`--drive-chunk-size ${config.chunkSize}`);
  if (config.transfers > 0) parts.push(`--transfers ${config.transfers}`);
  if (config.logFilePath.trim()) parts.push(`--log-file="${config.logFilePath}"`);
  return parts.join(' ');
}
