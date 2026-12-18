import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertTriangle,
  Copy,
  ExternalLink,
  Globe,
  Maximize2,
  Play,
  PlusCircle,
  Radio,
  RefreshCw,
  Tv,
  X,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { STREAM_CHANNEL_PRESETS } from '../data/seedData';
import { tr } from '../utils/i18n';

export const LiveStreamScreen: React.FC = () => {
  const { appLanguage, currentStreamUrl, currentStreamTitle, setStream, showToast } =
    useAudioSync();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);

  const isHlsUrl =
    currentStreamUrl.toLowerCase().includes('.m3u8') ||
    currentStreamUrl.toLowerCase().includes('playlist');

  const [engineMode, setEngineMode] = useState<'AUTO' | 'HLS_VIDEO' | 'IFRAME'>('AUTO');
  const [streamError, setStreamError] = useState<string | null>(null);
  const [isCheckingStream, setIsCheckingStream] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customUrl, setCustomUrl] = useState(currentStreamUrl);
  const [customTitle, setCustomTitle] = useState(currentStreamTitle);

  const effectiveMode =
    engineMode === 'AUTO' ? (isHlsUrl ? 'HLS_VIDEO' : 'IFRAME') : engineMode;

  // Preflight check via backend /api/stream/check
  useEffect(() => {
    if (currentStreamUrl.startsWith('/')) {
      setStreamError(null);
      setIsCheckingStream(false);
      return;
    }
    let cancelled = false;
    const checkStream = async () => {
      setIsCheckingStream(true);
      setStreamError(null);
      try {
        const res = await fetch(
          `/api/stream/check?url=${encodeURIComponent(currentStreamUrl)}`
        );
        const data = (await res.json()) as {
          ok?: boolean;
          expiredRedirect?: boolean;
          error?: string;
          statusCode?: number;
        };
        if (cancelled) return;
        if (data.expiredRedirect) {
          setStreamError(
            tr(
              appLanguage,
              'Flux expiré ou redirigé (error.tvnow.best). Basculez vers Mux Live HLS ou Z-CORE.',
              'Stream expired or redirected (error.tvnow.best). Switch to Mux Live HLS or Z-CORE.'
            )
          );
        } else if (!data.ok) {
          setStreamError(
            data.error ||
              tr(
                appLanguage,
                `Flux inaccessible (HTTP ${data.statusCode || 0})`,
                `Stream unreachable (HTTP ${data.statusCode || 0})`
              )
          );
        }
      } catch {
        // Ignore network error if browser can still attempt direct playback
      } finally {
        if (!cancelled) setIsCheckingStream(false);
      }
    };
    checkStream();
    return () => {
      cancelled = true;
    };
  }, [appLanguage, currentStreamUrl, reloadNonce]);

  // Attach hls.js when in HLS_VIDEO mode
  useEffect(() => {
    if (effectiveMode !== 'HLS_VIDEO') return;
    const video = videoRef.current;
    if (!video) return;

    let hls: Hls | null = null;
    if (Hls.isSupported()) {
      hls = new Hls({ enableWorker: true });
      hls.loadSource(currentStreamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setStreamError(
            tr(
              appLanguage,
              `Erreur lecture HLS (${data.details}). Utilisez Mux Live HLS ou ouvrez dans un onglet externe.`,
              `HLS playback error (${data.details}). Switch to Mux Live HLS or open externally.`
            )
          );
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = currentStreamUrl;
      video.play().catch(() => {});
    }

    return () => {
      if (hls) {
        hls.destroy();
      }
    };
  }, [appLanguage, currentStreamUrl, effectiveMode, reloadNonce]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(currentStreamUrl);
      showToast(
        tr(appLanguage, 'URL du flux copiée !', 'Stream URL copied!'),
        'success'
      );
    } catch {
      showToast(tr(appLanguage, 'Copie impossible.', 'Copy failed.'), 'warning');
    }
  };

  const handleFullscreen = () => {
    playerContainerRef.current?.requestFullscreen?.().catch(() => {});
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    setStream(customUrl.trim(), customTitle.trim() || 'Flux Personnalisé');
    setShowCustomModal(false);
    setReloadNonce((n) => n + 1);
  };

  const muxPreset = STREAM_CHANNEL_PRESETS[0];
  const zcorePreset = STREAM_CHANNEL_PRESETS[1];

  return (
    <div className="space-y-6">
      {/* Player Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-500 shrink-0">
              <Tv className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-slate-900 dark:text-white truncate">
                {currentStreamTitle}
              </h1>
              <p className="text-xs font-mono text-slate-500 truncate">
                {currentStreamUrl}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 p-0.5 bg-slate-50 dark:bg-slate-950">
              {(['AUTO', 'HLS_VIDEO', 'IFRAME'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setEngineMode(m)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    engineMode === m
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m === 'AUTO' ? 'Auto' : m === 'HLS_VIDEO' ? 'HLS' : 'WebView'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              title={tr(appLanguage, 'Recharger le flux', 'Reload stream')}
            >
              <RefreshCw
                className={`w-4 h-4 ${isCheckingStream ? 'animate-spin' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={handleCopyUrl}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              title={tr(appLanguage, 'Copier URL', 'Copy URL')}
            >
              <Copy className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              title={tr(appLanguage, 'Plein écran', 'Fullscreen')}
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            <a
              href={currentStreamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Externe', 'External')}
            </a>

            <button
              type="button"
              onClick={() => {
                setCustomUrl(currentStreamUrl);
                setCustomTitle(currentStreamTitle);
                setShowCustomModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              {tr(appLanguage, 'URL Custom', 'Custom URL')}
            </button>
          </div>
        </div>

        {/* Stream Error Alert */}
        {streamError && (
          <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{streamError}</span>
            </div>
            <div className="flex items-center gap-2">
              {muxPreset && (
                <button
                  type="button"
                  onClick={() => setStream(muxPreset.streamUrl, muxPreset.title)}
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold whitespace-nowrap"
                >
                  Mux HLS Test
                </button>
              )}
              {zcorePreset && (
                <button
                  type="button"
                  onClick={() => setStream(zcorePreset.streamUrl, zcorePreset.title)}
                  className="px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-semibold whitespace-nowrap"
                >
                  Z-CORE Cover
                </button>
              )}
            </div>
          </div>
        )}

        {/* Viewport Container */}
        <div
          ref={playerContainerRef}
          className="relative rounded-xl overflow-hidden border border-slate-800 bg-black aspect-video"
        >
          {effectiveMode === 'HLS_VIDEO' ? (
            <video
              key={`${currentStreamUrl}_${reloadNonce}`}
              ref={videoRef}
              controls
              playsInline
              className="w-full h-full object-contain"
            />
          ) : (
            <iframe
              key={`${currentStreamUrl}_${reloadNonce}`}
              src={currentStreamUrl}
              title={currentStreamTitle}
              className="w-full h-full border-0 bg-white"
              allow="autoplay; fullscreen"
            />
          )}
        </div>
      </div>

      {/* Channel Presets Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Radio className="w-4 h-4 text-rose-500" />
          {tr(
            appLanguage,
            'Chaînes & Tunnels Z-CORE Préréglés',
            'Preset Live Channels & Z-CORE Tunnels'
          )}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {STREAM_CHANNEL_PRESETS.map((preset) => {
            const active = preset.streamUrl === currentStreamUrl;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setStream(preset.streamUrl, preset.title);
                  setReloadNonce((n) => n + 1);
                }}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  active
                    ? 'border-rose-500 bg-rose-500/10'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {preset.title}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {preset.category}
                    </div>
                  </div>
                  <span
                    className={`p-1.5 rounded-lg shrink-0 ${
                      active
                        ? 'bg-rose-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {preset.streamUrl.includes('.m3u8') ? (
                      <Play className="w-3.5 h-3.5" />
                    ) : (
                      <Globe className="w-3.5 h-3.5" />
                    )}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono text-slate-500">
                  <span>{preset.resolution}</span>
                  {active && (
                    <span className="text-rose-500 font-bold uppercase">
                      {tr(appLanguage, 'EN LECTURE', 'ACTIVE')}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom URL Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleApplyCustom}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {tr(appLanguage, 'Charger une URL de Flux', 'Load Custom Stream URL')}
              </h3>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-500 mb-1">
                  {tr(appLanguage, 'Titre', 'Title')}
                </label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-500 mb-1">
                  URL (HLS .m3u8 / HTTP / Cloudflare)
                </label>
                <input
                  required
                  type="url"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                {tr(appLanguage, 'Annuler', 'Cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
              >
                {tr(appLanguage, 'Lancer Flux', 'Load Stream')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
