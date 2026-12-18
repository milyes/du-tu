import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CloudUpload,
  ExternalLink,
  Eye,
  ImagePlus,
  RefreshCw,
  Trash2,
  VideoOff,
  X,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { tr } from '../utils/i18n';

interface CameraCaptureDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CameraCaptureDialog: React.FC<CameraCaptureDialogProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    appLanguage,
    capturedPhotos,
    addCapturedPhoto,
    deleteCapturedPhoto,
    runCustomRcloneCommand,
    rcloneConfig,
  } = useAudioSync();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraStatus, setCameraStatus] = useState<'starting' | 'ready' | 'unavailable'>('starting');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [camViewMode, setCamViewMode] = useState<'ZCORE' | 'IA22_VISION'>('ZCORE');

  useEffect(() => {
    if (!isOpen || camViewMode === 'IA22_VISION') {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      setCameraStatus('starting');
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraStatus('unavailable');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraStatus('ready');
      } catch {
        if (!cancelled) setCameraStatus('unavailable');
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen, facingMode, camViewMode]);

  if (!isOpen) return null;

  const handleCaptureSnapshot = () => {
    if (!videoRef.current || cameraStatus !== 'ready') return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    const approxBytes = Math.round((dataUrl.length * 3) / 4);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

    addCapturedPhoto({
      id: `photo_${Date.now()}`,
      name: `ZCORE_CAM_${stamp}.jpg`,
      dataUrl,
      timestamp: new Date().toLocaleString(),
      sizeBytes: approxBytes,
    });
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        addCapturedPhoto({
          id: `photo_${Date.now()}`,
          name: file.name,
          dataUrl: reader.result,
          timestamp: new Date().toLocaleString(),
          sizeBytes: file.size,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-500">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {tr(appLanguage, 'Capture Caméra & Coffre Photo', 'Camera Capture & Photo Vault')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {tr(
                  appLanguage,
                  'Capture directe navigateur avec synchronisation Rclone',
                  'Live browser capture with Rclone vault sync'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="flex items-center gap-2 px-5 pt-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40">
          <button
            type="button"
            onClick={() => setCamViewMode('ZCORE')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-b-2 transition-colors ${
              camViewMode === 'ZCORE'
                ? 'border-cyan-500 text-cyan-600 dark:text-cyan-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{tr(appLanguage, 'Caméra Z-CORE', 'Z-CORE Camera')}</span>
          </button>
          <button
            type="button"
            onClick={() => setCamViewMode('IA22_VISION')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-b-2 transition-colors ${
              camViewMode === 'IA22_VISION'
                ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>AI23N // IA22 Vision (192.168.2.x)</span>
            <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-500 text-[10px] font-mono font-extrabold">
              REAL
            </span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {camViewMode === 'IA22_VISION' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-300">
                <span>
                  {tr(
                    appLanguage,
                    'Module autonome AI23N : 100% local, scan IP 192.168.2.x, biométrie 16 points.',
                    'Standalone AI23N module: 100% local, 192.168.2.x IP scan, 16-point biometrics.'
                  )}
                </span>
                <a
                  href="/assets/aistudio/ai23n-ia22-vision__1__1be965c9.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline shrink-0"
                >
                  <ExternalLink className="w-3 h-3" />
                  {tr(appLanguage, 'Plein Écran', 'Full Window')}
                </a>
              </div>
              <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black aspect-4/3 min-h-[460px]">
                <iframe
                  src="/assets/aistudio/ai23n-ia22-vision__1__1be965c9.html"
                  title="AI23N IA22 Vision Standalone"
                  allow="camera; microphone; display-capture"
                  className="w-full h-full border-0"
                />
              </div>
            </div>
          ) : (
            <>
              {/* Live Viewport */}
              <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 aspect-video flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${
                    cameraStatus === 'ready' ? 'block' : 'hidden'
                  }`}
                />
                {cameraStatus === 'starting' && (
                  <div className="text-xs text-slate-400 flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    {tr(appLanguage, 'Initialisation caméra...', 'Initializing camera...')}
                  </div>
                )}
                {cameraStatus === 'unavailable' && (
                  <div className="text-center p-6 space-y-3">
                    <VideoOff className="w-10 h-10 text-slate-500 mx-auto" />
                    <p className="text-sm font-medium text-slate-300">
                      {tr(
                        appLanguage,
                        'Caméra matérielle non détectée ou permission refusée.',
                        'Hardware camera unavailable or permission denied.'
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {tr(
                        appLanguage,
                        'Utilisez le bouton ci-dessous pour importer ou capturer une photo.',
                        'Use the button below to import or capture a photo.'
                      )}
                    </p>
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={cameraStatus !== 'ready'}
                    onClick={handleCaptureSnapshot}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    <Camera className="w-4 h-4" />
                    {tr(appLanguage, 'Prendre Photo', 'Take Snapshot')}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                    }
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {facingMode === 'environment'
                      ? tr(appLanguage, 'Caméra Arrière', 'Rear Camera')
                      : tr(appLanguage, 'Caméra Frontale', 'Front Camera')}
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    {tr(appLanguage, 'Importer Image', 'Import Image')}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileImport}
                    className="hidden"
                  />
                </div>

                <span className="text-xs text-slate-500 tabular-nums">
                  {capturedPhotos.length} {tr(appLanguage, 'photo(s) en coffre', 'photo(s) in vault')}
                </span>
              </div>
            </>
          )}

          {/* Photo Gallery */}
          {capturedPhotos.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {capturedPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950"
                >
                  <img
                    src={photo.dataUrl}
                    alt={photo.name}
                    className="w-full h-36 object-cover"
                  />
                  <div className="p-2.5 space-y-2">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {photo.name}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                      <span>{(photo.sizeBytes / 1024).toFixed(0)} KB</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            runCustomRcloneCommand(
                              `rclone copy ./pictures_vault/${photo.name} ${rcloneConfig.remoteName}:${rcloneConfig.remotePath}`
                            )
                          }
                          className="p-1.5 rounded-md hover:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          title={tr(appLanguage, 'Synchroniser vers Drive', 'Sync to Drive')}
                        >
                          <CloudUpload className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCapturedPhoto(photo.id)}
                          className="p-1.5 rounded-md hover:bg-rose-500/15 text-rose-500"
                          title={tr(appLanguage, 'Supprimer', 'Delete')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
