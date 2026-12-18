import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ClipboardCopy,
  Download,
  Globe,
  LocateFixed,
  MapPin,
  Radio,
  RefreshCw,
  ShieldAlert,
  Signal,
  Smartphone,
  Terminal,
  Trash2,
  Wifi,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { tr } from '../utils/i18n';

interface TraceEntry {
  id: string;
  timestamp: number;
  category: 'NETWORK' | 'DEVICE' | 'IA22_ADB' | 'SYNC';
  source: string;
  detail: string;
  status: 'OK' | 'WARN' | 'ERR';
}

interface MobileTraceProfile {
  id: string;
  name: string;
  model: string;
  deviceId: string;
  carrier: string;
  mccMnc: string;
  os: string;
  locale: string;
  status: string;
}

const MOBILE_TRACE_PROFILES: MobileTraceProfile[] = [
  {
    id: 's22_main',
    name: 'Galaxy S22 (Master Profile)',
    model: 'SM-S901W',
    deviceId: '3867290799904350142',
    carrier: 'Fido / Rogers CA',
    mccMnc: '302370 / 302720',
    os: 'Android 13 (SDK 33)',
    locale: 'fr-CA',
    status: 'ACTIVE',
  },
  {
    id: 's24_ia22',
    name: 'Galaxy S24 Ultra (Node S24)',
    model: 'SM-S928W',
    deviceId: 'R5CX90IA22S24',
    carrier: 'Fido 5G UW',
    mccMnc: '302370',
    os: 'Android 15 + Termux API',
    locale: 'fr-CA',
    status: 'IA22 NODE',
  },
  {
    id: 's20_ultra',
    name: 'Galaxy S20 Ultra 5G',
    model: 'SM-G988W',
    deviceId: '25b50a79-a376-4c39-84bb-967e48ba241d',
    carrier: 'Archive Injectée',
    mccMnc: '302370',
    os: 'Android 10',
    locale: 'fr_FR',
    status: 'ARCHIVED',
  },
  {
    id: 'lg_g6',
    name: 'LG G6 Canada',
    model: 'LG-H873',
    deviceId: '8f6eb0ce-fdf1-45e5-89e2-51738bede4e1',
    carrier: 'Canada LTE',
    mccMnc: '302720',
    os: 'Android 9',
    locale: 'fr_CA',
    status: 'ARCHIVED',
  },
];

type TraceFilter = 'ALL' | 'NETWORK' | 'DEVICE' | 'IA22_ADB' | 'SYNC';

interface BrowserNetworkInfo {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
}

export const TraceMobileScreen: React.FC = () => {
  const {
    appLanguage,
    syncLogs,
    ia22SessionStatus,
    pingIa22Tunnel,
    triggerIa22AdbSimulation,
    wipeIa22SessionTraces,
    showToast,
  } = useAudioSync();

  const [filter, setFilter] = useState<TraceFilter>('ALL');
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('s22_main');
  const [customTraces, setCustomTraces] = useState<TraceEntry[]>([]);
  const [isProbing, setIsProbing] = useState(false);
  const [geoState, setGeoState] = useState<{
    lat: number;
    lng: number;
    accuracy: number;
    timestamp: number;
  } | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  const navConn =
    typeof navigator !== 'undefined'
      ? ((navigator as Navigator & { connection?: BrowserNetworkInfo }).connection ?? null)
      : null;

  const browserMetrics = {
    online: typeof navigator !== 'undefined' ? navigator.onLine : true,
    platform: typeof navigator !== 'undefined' ? navigator.platform || 'Web' : 'Web',
    cores: typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4,
    screen:
      typeof window !== 'undefined'
        ? `${window.screen.width}x${window.screen.height} (@${window.devicePixelRatio || 1}x)`
        : '1920x1080',
    effectiveType: navConn?.effectiveType?.toUpperCase() || 'WIFI / BROADBAND',
    downlink: navConn?.downlink ? `${navConn.downlink} Mbps` : 'N/A',
    rtt: navConn?.rtt !== undefined ? `${navConn.rtt} ms` : 'N/A',
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
  };

  const combinedTraces = useMemo<TraceEntry[]>(() => {
    const fromSyncLogs: TraceEntry[] = syncLogs.slice(0, 20).map((l) => ({
      id: `sync_${l.id}`,
      timestamp: l.timestamp,
      category: l.commandExecuted.includes('IA22')
        ? 'IA22_ADB'
        : l.commandExecuted.includes('rclone') || l.commandExecuted.includes('drive:')
        ? 'SYNC'
        : 'NETWORK',
      source: l.commandExecuted.includes('IA22') ? 'IA22 / Node S24' : 'Rclone / Drive',
      detail: `${l.commandExecuted} (${l.bytesTransferred})`,
      status: l.status === 'FAILED' ? 'ERR' : l.status === 'CLEARED' ? 'WARN' : 'OK',
    }));

    const baseSessionTrace: TraceEntry = {
      id: 'ia22_current_state',
      timestamp: ia22SessionStatus.lastUpdatedTimestamp,
      category: 'IA22_ADB',
      source: `Node ${ia22SessionStatus.masterNode} (${ia22SessionStatus.operatorName})`,
      detail: ia22SessionStatus.lastBroadcastMessage,
      status: ia22SessionStatus.isRamCleaned ? 'WARN' : 'OK',
    };

    return [...customTraces, baseSessionTrace, ...fromSyncLogs]
      .sort((a, b) => b.timestamp - a.timestamp)
      .filter((t) => filter === 'ALL' || t.category === filter);
  }, [customTraces, filter, ia22SessionStatus, syncLogs]);

  const appendTrace = (entry: Omit<TraceEntry, 'id' | 'timestamp'>) => {
    setCustomTraces((prev) => [
      {
        ...entry,
        id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
      },
      ...prev,
    ]);
  };

  const handleRunHealthAndTunnelProbe = async () => {
    setIsProbing(true);
    try {
      const t0 = performance.now();
      const res = await fetch('/api/health');
      const latency = Math.round(performance.now() - t0);
      const body = await res.json();
      appendTrace({
        category: 'NETWORK',
        source: 'Express /api/health',
        detail: `HTTP ${res.status} (${latency}ms) — status=${body.status || 'ok'}`,
        status: res.ok ? 'OK' : 'ERR',
      });
    } catch (err) {
      appendTrace({
        category: 'NETWORK',
        source: 'Express /api/health',
        detail: err instanceof Error ? err.message : 'Health probe failed',
        status: 'ERR',
      });
    }
    await pingIa22Tunnel();
    appendTrace({
      category: 'NETWORK',
      source: 'Cloudflare IA22 Tunnel',
      detail: `Ping ${ia22SessionStatus.tunnelUrl} -> ${ia22SessionStatus.tunnelStatus}`,
      status: ia22SessionStatus.isTunnelActive ? 'OK' : 'WARN',
    });
    setIsProbing(false);
  };

  const handleCaptureDeviceSnapshot = () => {
    const activeProfile =
      MOBILE_TRACE_PROFILES.find((p) => p.id === selectedDeviceId) ||
      MOBILE_TRACE_PROFILES[0];
    appendTrace({
      category: 'DEVICE',
      source: `${activeProfile.model} (${activeProfile.mccMnc})`,
      detail: `Screen ${browserMetrics.screen} | Net ${browserMetrics.effectiveType} | Online=${browserMetrics.online}`,
      status: 'OK',
    });
    showToast(
      tr(
        appLanguage,
        `Trace matériel capturée pour ${activeProfile.model}`,
        `Device trace captured for ${activeProfile.model}`
      ),
      'success'
    );
  };

  const handleGeolocationTrace = () => {
    if (!navigator.geolocation) {
      setGeoError(
        tr(
          appLanguage,
          'Géolocalisation non supportée par ce navigateur.',
          'Geolocation not supported by this browser.'
        )
      );
      return;
    }
    setIsLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy),
          timestamp: Date.now(),
        };
        setGeoState(coords);
        setIsLocating(false);
        appendTrace({
          category: 'DEVICE',
          source: 'GPS / Geolocation API',
          detail: `Lat ${coords.lat}, Lng ${coords.lng} (±${coords.accuracy}m)`,
          status: 'OK',
        });
      },
      (err) => {
        setIsLocating(false);
        setGeoError(err.message);
        appendTrace({
          category: 'DEVICE',
          source: 'GPS / Geolocation API',
          detail: err.message,
          status: 'WARN',
        });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleExportTraceJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      signature: 'NETSECUREPRO.CA / GEMIN CORE V7 PRO FINAL / ZOUBIROU-IA-2025',
      browserMetrics,
      geolocation: geoState,
      profiles: MOBILE_TRACE_PROFILES,
      traces: combinedTraces,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trace_mobile_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      tr(appLanguage, 'Journal Trace Mobile exporté (JSON).', 'Mobile trace log exported (JSON).'),
      'success'
    );
  };

  const handleCopyProfile = async (profile: MobileTraceProfile) => {
    const text = `${profile.name} | ${profile.model} | ID=${profile.deviceId} | ${profile.carrier} (${profile.mccMnc}) | ${profile.os}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast(
        tr(appLanguage, `Profil ${profile.model} copié !`, `Profile ${profile.model} copied!`),
        'success'
      );
    } catch {
      showToast(tr(appLanguage, 'Copie impossible.', 'Copy failed.'), 'warning');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Quick Probes */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-500">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                {tr(
                  appLanguage,
                  'Trace Mobile — Télémétrie Appareils & Réseau',
                  'Trace Mobile — Device & Network Telemetry'
                )}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                SM-S901W • Node S24 • Fido 302370 / Rogers 302720 • IA22 Trace
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRunHealthAndTunnelProbe}
              disabled={isProbing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isProbing ? 'animate-spin' : ''}`} />
              {tr(appLanguage, 'Sonde Réseau Live', 'Live Network Probe')}
            </button>
            <button
              type="button"
              onClick={handleCaptureDeviceSnapshot}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Smartphone className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Capturer Trace', 'Capture Trace')}
            </button>
            <button
              type="button"
              onClick={handleExportTraceJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-500/35 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-semibold hover:bg-indigo-500/20 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              JSON
            </button>
          </div>
        </div>

        {/* Live Browser / Hardware Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500">
              <Wifi className="w-3.5 h-3.5 text-emerald-500" />
              {tr(appLanguage, 'État Connexion', 'Link State')}
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">
              {browserMetrics.online
                ? tr(appLanguage, 'EN LIGNE', 'ONLINE')
                : tr(appLanguage, 'HORS LIGNE', 'OFFLINE')}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              {browserMetrics.effectiveType}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500">
              <Signal className="w-3.5 h-3.5 text-cyan-500" />
              {tr(appLanguage, 'Débit / RTT', 'Downlink / RTT')}
            </div>
            <div className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-1 tabular-nums">
              {browserMetrics.downlink}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums">
              RTT: {browserMetrics.rtt}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500">
              <Smartphone className="w-3.5 h-3.5 text-indigo-500" />
              {tr(appLanguage, 'Écran & CPU', 'Display & CPU')}
            </div>
            <div className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-1 tabular-nums">
              {browserMetrics.screen}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              {browserMetrics.cores} cores • {browserMetrics.platform}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <LocateFixed className="w-3.5 h-3.5 text-rose-500" />
                GPS Trace
              </span>
              <button
                type="button"
                onClick={handleGeolocationTrace}
                disabled={isLocating}
                className="text-cyan-500 hover:underline font-bold"
              >
                {isLocating ? '...' : tr(appLanguage, 'Localiser', 'Locate')}
              </button>
            </div>
            {geoState ? (
              <div className="mt-1 space-y-0.5">
                <div className="text-xs font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                  {geoState.lat}, {geoState.lng}
                </div>
                <a
                  href={`https://www.google.com/maps?q=${geoState.lat},${geoState.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-cyan-500 hover:underline"
                >
                  <MapPin className="w-3 h-3" />±{geoState.accuracy}m (Maps)
                </a>
              </div>
            ) : (
              <div className="text-xs text-slate-500 mt-1">
                {geoError || tr(appLanguage, 'Cliquez Localiser', 'Click Locate')}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Registered Mobile Device Profiles */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Radio className="w-4 h-4 text-cyan-500" />
            {tr(
              appLanguage,
              'Terminaux Mobiles Tracés (Z-CORE / Fido / Node S24)',
              'Traced Mobile Terminals (Z-CORE / Fido / Node S24)'
            )}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={triggerIa22AdbSimulation}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 text-xs font-semibold hover:bg-cyan-500/20"
            >
              <Terminal className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Broadcast ADB S24', 'ADB S24 Broadcast')}
            </button>
            <button
              type="button"
              onClick={wipeIa22SessionTraces}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-500/20"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Purger Traces (mx76)', 'Wipe Traces (mx76)')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {MOBILE_TRACE_PROFILES.map((profile) => {
            const active = selectedDeviceId === profile.id;
            return (
              <div
                key={profile.id}
                onClick={() => setSelectedDeviceId(profile.id)}
                className={`cursor-pointer p-4 rounded-2xl border transition-all ${
                  active
                    ? 'border-cyan-500 bg-cyan-500/10'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {profile.name}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-bold text-cyan-600 dark:text-cyan-400">
                        {profile.model}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 mt-1 break-all">
                      ID: {profile.deviceId}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <Globe className="w-3 h-3 text-emerald-500" />
                        {profile.carrier} ({profile.mccMnc})
                      </span>
                      <span>• {profile.os}</span>
                      <span>• {profile.locale}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        profile.status === 'ACTIVE' || profile.status === 'IA22 NODE'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-slate-500/15 text-slate-500'
                      }`}
                    >
                      {profile.status}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyProfile(profile);
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      title={tr(appLanguage, 'Copier profil', 'Copy profile')}
                    >
                      <ClipboardCopy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Trace Timeline */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {tr(appLanguage, 'Flux Chronologique Trace Mobile', 'Mobile Trace Event Stream')} (
            {combinedTraces.length})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'NETWORK', 'DEVICE', 'IA22_ADB', 'SYNC'] as TraceFilter[]).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                    filter === cat
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>
        </div>

        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {combinedTraces.map((trItem) => (
            <div
              key={trItem.id}
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300">
                    {trItem.category}
                  </span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {trItem.source}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {new Date(trItem.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300 mt-1 break-all">
                  {trItem.detail}
                </p>
              </div>
              <span className="shrink-0 mt-0.5">
                {trItem.status === 'OK' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <ShieldAlert
                    className={`w-4 h-4 ${
                      trItem.status === 'ERR' ? 'text-rose-500' : 'text-amber-500'
                    }`}
                  />
                )}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
