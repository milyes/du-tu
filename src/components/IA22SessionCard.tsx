import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Copy,
  FileCode2,
  Radio,
  RefreshCw,
  Server,
  ShieldAlert,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { WINDOWS_BATCH_SCRIPT } from '../data/seedData';
import { tr } from '../utils/i18n';

export const IA22SessionCard: React.FC = () => {
  const {
    appLanguage,
    ia22SessionStatus,
    setIa22TunnelUrl,
    pingIa22Tunnel,
    triggerIa22AdbSimulation,
    wipeIa22SessionTraces,
    executeCustomTermuxCommand,
    showToast,
  } = useAudioSync();

  const [tunnelInput, setTunnelInput] = useState(ia22SessionStatus.tunnelUrl);
  const [isPinging, setIsPinging] = useState(false);
  const [showBatModal, setShowBatModal] = useState(false);

  const handlePing = async () => {
    setIa22TunnelUrl(tunnelInput);
    setIsPinging(true);
    await pingIa22Tunnel();
    setIsPinging(false);
  };

  return (
    <>
      <div className="rounded-2xl border border-cyan-500/35 bg-slate-900 p-5 text-slate-100">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-white">
                  IA22 Logic • {tr(appLanguage, 'Noeud Maître', 'Master Node')}{' '}
                  {ia22SessionStatus.masterNode}
                </h3>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                    ia22SessionStatus.isSessionActive
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-amber-500/20 text-amber-400'
                  }`}
                >
                  {ia22SessionStatus.isSessionActive
                    ? 'SESSION ACTIVE'
                    : 'EN VEILLE'}
                </span>
              </div>
              <p className="font-mono text-xs text-slate-400">
                {ia22SessionStatus.operatorName} • Gatekeeper: 979V11 •{' '}
                {ia22SessionStatus.totalBroadcastCount} broadcast(s)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowBatModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-slate-700 whitespace-nowrap"
          >
            <FileCode2 className="h-3.5 w-3.5" />
            {tr(appLanguage, 'Script .BAT', 'View .BAT')}
          </button>
        </div>

        {/* Last Broadcast Banner */}
        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950 p-3">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-400">
            <span>{tr(appLanguage, 'Dernier Broadcast / État', 'Last Broadcast / Status')}</span>
            <span className="font-mono text-emerald-400">
              {ia22SessionStatus.tunnelStatus}
            </span>
          </div>
          <p className="mt-1 font-mono text-xs text-cyan-300">
            {ia22SessionStatus.lastBroadcastMessage}
          </p>
        </div>

        {/* Cloudflare Tunnel Control */}
        <div className="mt-4 space-y-2">
          <label className="block text-xs font-semibold text-slate-300">
            {tr(appLanguage, 'URL Tunnel Cloudflare (979V11)', 'Cloudflare Tunnel URL (979V11)')}
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              type="url"
              value={tunnelInput}
              onChange={(e) => setTunnelInput(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handlePing}
              disabled={isPinging}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isPinging ? 'animate-spin' : ''}`} />
              Ping
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(tunnelInput);
                showToast(
                  tr(appLanguage, 'URL Tunnel copiée !', 'Tunnel URL copied!'),
                  'success'
                );
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 whitespace-nowrap"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Orchestrator & Control Server Quick Actions */}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() =>
              executeCustomTermuxCommand(
                `bash launcher.hostlocalproxy.sh --mode auto --tunnel cloudflare --url "${tunnelInput}" --gatekeeper 979V11`,
                'Launcher Host Local Proxy'
              )
            }
            className="flex items-center justify-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2.5 text-xs font-bold text-sky-300 hover:bg-sky-500/20"
          >
            <Terminal className="h-4 w-4" />
            Host Local Proxy (Auto)
          </button>

          <button
            type="button"
            onClick={() =>
              executeCustomTermuxCommand(
                'python3 mobile_control_server.py & # http://127.0.0.1:8081/mobile_control.html',
                'Mobile Web Control Server 8081'
              )
            }
            className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
          >
            <Server className="h-4 w-4" />
            Web Control Server :8081
          </button>
        </div>

        {/* ADB Broadcast & Wipe Controls */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={triggerIa22AdbSimulation}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
          >
            <CheckCircle2 className="h-4 w-4" />
            {tr(appLanguage, 'Simuler ADB S24', 'Simulate S24 ADB')}
          </button>
          <button
            type="button"
            onClick={wipeIa22SessionTraces}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
          >
            <Trash2 className="h-4 w-4" />
            {tr(appLanguage, 'Purger RAM (mx76)', 'Wipe Traces (mx76)')}
          </button>
        </div>

        {ia22SessionStatus.isRamCleaned && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>
              {tr(
                appLanguage,
                'Traces RAM & historique WSL purgés pour mx76.',
                'RAM & WSL session traces wiped for mx76.'
              )}
            </span>
          </div>
        )}
      </div>

      {/* Windows .BAT Viewer Modal */}
      {showBatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-emerald-400" />
                <h4 className="text-sm font-bold">
                  Windows System Core Update (.BAT) — Noeud S24
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowBatModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <pre className="mt-3 flex-1 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-emerald-300">
              {WINDOWS_BATCH_SCRIPT}
            </pre>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(WINDOWS_BATCH_SCRIPT);
                  showToast(
                    tr(appLanguage, 'Script .BAT copié !', '.BAT script copied!'),
                    'success'
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
              >
                <Copy className="h-3.5 w-3.5" />
                {tr(appLanguage, 'Copier .BAT', 'Copy .BAT')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
