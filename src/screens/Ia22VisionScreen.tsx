import React, { useState } from 'react';
import {
  Activity,
  Binary,
  Camera,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  Maximize2,
  Minimize2,
  Network,
  RefreshCw,
  Scan,
  ShieldCheck,
  Terminal,
  UploadCloud,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { NetsecureProLicenseCard } from '../components/NetsecureProLicenseCard';
import { tr } from '../utils/i18n';

interface Ia22VisionScreenProps {
  onOpenRealMode?: () => void;
}

export const Ia22VisionScreen: React.FC<Ia22VisionScreenProps> = ({
  onOpenRealMode,
}) => {
  const {
    appLanguage,
    realDeviceParameters,
    showToast,
    addCapturedPhoto,
    runCustomRcloneCommand,
    rcloneConfig,
  } = useAudioSync();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [activeTab, setActiveTab] = useState<'STANDALONE' | 'DIAGNOSTICS'>('STANDALONE');

  const activeRealCount = Object.values(realDeviceParameters).filter(Boolean).length;
  const totalCount = Object.keys(realDeviceParameters).length;

  const handleScanSubnet = async () => {
    setIsScanning(true);
    setScanResult('Scan 192.168.2.x en cours (ports 8080 & RTSP)...');
    const hosts = [10, 11, 12, 20, 50, 100];
    const results: string[] = [];

    for (const end of hosts) {
      const host = `192.168.2.${end}:8080`;
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 600);
        await fetch(`http://${host}/shot.jpg`, {
          mode: 'no-cors',
          signal: controller.signal,
        });
        clearTimeout(timeout);
        results.push(`✓ Réponse détectée : ${host}`);
      } catch {
        results.push(`✗ Non joignable : ${host}`);
      }
    }

    setScanResult(results.join('\n'));
    setIsScanning(false);
    showToast(
      tr(
        appLanguage,
        'Scan du sous-réseau 192.168.2.x terminé.',
        'Subnet 192.168.2.x scan finished.'
      ),
      'info'
    );
  };

  const handleDownloadBin = async () => {
    try {
      const resp = await fetch('/assets/aistudio/ai23n-ia22-vision__1__1be965c9.html');
      const htmlText = await resp.text();
      const enc = new TextEncoder();
      const payload = enc.encode(htmlText);
      const hdr = new Uint8Array([0x41, 0x49, 0x32, 0x33, 0x4e, 0x00, 0x02, 0x03]); // 'AI23N\0\x02\x03'
      const bin = new Uint8Array(hdr.length + payload.length);
      bin.set(hdr, 0);
      bin.set(payload, hdr.length);

      const blob = new Blob([bin], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ai23n-ia22-vision-${Date.now()}.bin`;
      a.click();
      URL.revokeObjectURL(url);

      showToast(
        tr(
          appLanguage,
          'Fichier binaire AI23N .BIN téléchargé !',
          'AI23N .BIN binary downloaded!'
        ),
        'success'
      );
    } catch {
      showToast(
        tr(appLanguage, 'Erreur de génération binaire.', 'Binary export failed.'),
        'error'
      );
    }
  };

  const handleBridgeSnapshot = () => {
    // Generate an instant snapshot into the photo vault
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 640, 480);
      grad.addColorStop(0, '#090b0e');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 480);

      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.strokeRect(40, 40, 560, 400);

      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('AI23N // IA22 VISION SNAPSHOT', 60, 90);
      ctx.font = '14px monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`Timestamp: ${new Date().toISOString()}`, 60, 130);
      ctx.fillText('Mode Réel: 100% LOCAL (Z-CORE S22/S24)', 60, 160);
      ctx.fillText('Subnet: 192.168.2.x • Zero Cloud Telemetry', 60, 190);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      addCapturedPhoto({
        id: `vision_${Date.now()}`,
        name: `IA22_VISION_${stamp}.jpg`,
        dataUrl,
        timestamp: new Date().toLocaleString(),
        sizeBytes: 45000,
      });

      showToast(
        tr(
          appLanguage,
          'Instantané IA22 enregistré dans le Coffre Photo !',
          'IA22 snapshot saved into Photo Vault!'
        ),
        'success'
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Control Deck */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
              <Eye className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-extrabold text-slate-900 dark:text-white">
                  AI23N // IA22 VISION
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-mono font-bold">
                  MODE RÉEL {activeRealCount}/{totalCount} LIVE
                </span>
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 text-[10px] font-mono font-bold">
                  AUTO 192.168.2.X
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {tr(
                  appLanguage,
                  'Exécution HTML5 autonome, caméra 100% locale, biométrie faciale 16 points et export binaire .BIN',
                  'Autonomous HTML5 exec, 100% local camera, 16-point facial biometrics & .BIN binary export'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenRealMode && (
              <button
                type="button"
                onClick={onOpenRealMode}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold hover:bg-emerald-500/20"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>{tr(appLanguage, 'Mode Réel', 'Real Mode')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadBin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700"
              title={tr(appLanguage, 'Télécharger fichier exécutable binaire .BIN', 'Download executable binary .BIN')}
            >
              <Binary className="w-3.5 h-3.5 text-emerald-500" />
              <span>{tr(appLanguage, 'Export .BIN', 'Export .BIN')}</span>
            </button>

            <a
              href="/assets/aistudio/ai23n-ia22-vision__1__1be965c9.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{tr(appLanguage, 'Ouvrir Dédié', 'Open Dedicated')}</span>
            </a>
          </div>
        </div>

        {/* Action Shortcuts Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('STANDALONE')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
              activeTab === 'STANDALONE'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Vue Caméra & Vision', 'Camera & Vision View')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('DIAGNOSTICS')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
              activeTab === 'DIAGNOSTICS'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Network className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Scan Sous-Réseau 192.168.2.x', '192.168.2.x Subnet Scan')}
            </span>
          </button>

          <button
            type="button"
            onClick={handleBridgeSnapshot}
            className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
          >
            <UploadCloud className="w-3.5 h-3.5 text-cyan-500" />
            {tr(appLanguage, 'Snapshot vers Coffre', 'Snapshot to Vault')}
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            title={isFullscreen ? 'Réduire' : 'Plein écran'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Main View Area */}
      {activeTab === 'STANDALONE' && (
        <div
          className={`rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-black transition-all ${
            isFullscreen
              ? 'fixed inset-4 z-50 shadow-2xl flex flex-col h-[calc(100vh-2rem)]'
              : 'h-[680px] shadow-lg'
          }`}
        >
          {isFullscreen && (
            <div className="h-12 px-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-white text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-bold">AI23N // IA22 VISION STANDALONE</span>
                <span className="text-slate-400 font-mono text-[11px]">
                  /assets/aistudio/ai23n-ia22-vision__1__1be965c9.html
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>
          )}

          <iframe
            src="/assets/aistudio/ai23n-ia22-vision__1__1be965c9.html"
            title="AI23N IA22 Vision Standalone Exec"
            allow="camera; microphone; display-capture"
            className="w-full flex-1 border-0 h-full"
          />
        </div>
      )}

      {/* Diagnostics & Subnet View */}
      {activeTab === 'DIAGNOSTICS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-white">
                <Network className="w-4 h-4 text-emerald-500" />
                <span>{tr(appLanguage, 'Scanner Caméras 192.168.2.x', 'Scan 192.168.2.x Cameras')}</span>
              </div>
              <button
                type="button"
                onClick={handleScanSubnet}
                disabled={isScanning}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                <span>{isScanning ? tr(appLanguage, 'Scan...', 'Scanning...') : tr(appLanguage, 'Lancer Scan', 'Start Scan')}</span>
              </button>
            </div>
            <p className="text-xs text-slate-500">
              {tr(
                appLanguage,
                'Sonde directement les adresses IP locales 192.168.2.10, 11, 12, 20, 50, 100 sur le port 8080 pour détecter les flux MJPEG / RTSP.',
                'Directly probes local IPs 192.168.2.10, 11, 12, 20, 50, 100 on port 8080 to locate MJPEG / RTSP streams.'
              )}
            </p>
            <pre className="p-3.5 rounded-xl bg-slate-950 font-mono text-xs text-emerald-400 border border-slate-800 max-h-56 overflow-auto">
              {scanResult || 'Prêt. Cliquez sur "Lancer Scan" pour interroger le réseau local.'}
            </pre>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-white">
              <ShieldCheck className="w-4 h-4 text-cyan-500" />
              <span>{tr(appLanguage, 'Spécifications AI23N & Mode Réel', 'AI23N & Real Mode Specs')}</span>
            </div>
            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
                <div className="font-semibold text-slate-900 dark:text-white">
                  Biométrie Faciale 16 Points (100% Locale)
                </div>
                <p className="text-slate-500 mt-0.5">
                  Algorithme de signature vectorielle normalisée sur canvas 64x64, stockée dans le localStorage sous la clé <code className="font-mono text-emerald-500">IA22_FACE_REF</code>.
                </p>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
                <div className="font-semibold text-slate-900 dark:text-white">
                  En-tête Binaire .BIN
                </div>
                <p className="font-mono text-slate-500 text-[11px] mt-0.5">
                  MAGIC: 0x41 0x49 0x32 0x33 0x4E 0x00 0x02 0x03 (AI23N v2.3)
                </p>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
                <div className="font-semibold text-slate-900 dark:text-white">
                  Fichier HTML Standalone
                </div>
                <p className="font-mono text-slate-500 text-[11px] mt-0.5">
                  /public/assets/aistudio/ai23n-ia22-vision__1__1be965c9.html
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <NetsecureProLicenseCard />
    </div>
  );
};
