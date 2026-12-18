import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCopy,
  FileText,
  History,
  Layers,
  Smartphone,
  X,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { tr } from '../utils/i18n';

interface DeviceConfigurationDataDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

type DeviceTab = 'HARDWARE' | 'INJECTION' | 'GOOGLE_DOC' | 'HISTORY';

interface InjectedDevice {
  model: string;
  code: string;
  carrier: string;
  os: string;
  status: string;
  serial: string;
}

const INJECTED_DEVICES: InjectedDevice[] = [
  {
    model: 'Samsung Galaxy S22 (Canada)',
    code: 'SM-S901W',
    carrier: 'Fido / Rogers CA',
    os: 'Android 15 (One UI 7.0)',
    status: 'Primary Master Profile',
    serial: 'R5CT41ZCORE01',
  },
  {
    model: 'Samsung Galaxy S24 Ultra (Node S24)',
    code: 'SM-S928W',
    carrier: 'Fido 5G UW',
    os: 'Android 15 + Termux API',
    status: 'IA22 Master Node Active',
    serial: 'R5CX90IA22S24',
  },
  {
    model: 'Google Pixel 8 Pro (Z-CORE Backup)',
    code: 'GC3VE',
    carrier: 'eSIM Dual Standby',
    os: 'Android 15 QPR2',
    status: 'Rclone Standby Vault',
    serial: '39141FDH3008X',
  },
];

const S22_HARDWARE_SPECS = [
  { labelFr: 'Modèle complet', labelEn: 'Full Model', value: 'Galaxy S22 SM-S901W (XAC/BMC)' },
  { labelFr: 'Identifiant Appareil', labelEn: 'Device ID', value: 'Device-3867290799904350142' },
  { labelFr: 'Plateforme SoC', labelEn: 'SoC Platform', value: 'Qualcomm Snapdragon 8 Gen 1 (SM8450)' },
  { labelFr: 'Mémoire & Stockage', labelEn: 'Memory & Storage', value: '8 Go LPDDR5 / 256 Go UFS 3.1' },
  { labelFr: 'Adresse MAC Wi-Fi', labelEn: 'Wi-Fi MAC', value: 'D8:C4:97:A1:42:9E (Wi-Fi 6 AX)' },
  { labelFr: 'Compte Google Principal', labelEn: 'Primary Google Account', value: '1976ilies@gmail.com' },
  { labelFr: 'Chemin Stockage Audio', labelEn: 'Audio Vault Path', value: '/storage/emulated/0/Recordings/Z-CORE/' },
  { labelFr: 'Destination Rclone', labelEn: 'Rclone Destination', value: 'gdrive:/Z-CORE/Captures/' },
];

export const DeviceConfigurationDataDialog: React.FC<DeviceConfigurationDataDialogProps> = ({
  isOpen,
  onClose,
}) => {
  const { appLanguage, showToast, syncLogs } = useAudioSync();
  const [activeTab, setActiveTab] = useState<DeviceTab>('HARDWARE');
  const [showRawHtmlHistory, setShowRawHtmlHistory] = useState(false);

  if (!isOpen) return null;

  const handleCopyAll = async () => {
    const dump = [
      '=== AUDIO SYNC HUB — GALAXY S22 (SM-S901W) CONFIGURATION ===',
      ...S22_HARDWARE_SPECS.map((s) => `${s.labelEn}: ${s.value}`),
      '',
      '=== INJECTED DEVICES (3) ===',
      ...INJECTED_DEVICES.map(
        (d, i) => `${i + 1}. ${d.model} [${d.code}] — ${d.carrier} — ${d.status} (${d.serial})`
      ),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(dump);
      showToast(
        tr(
          appLanguage,
          'Données de configuration S22 copiées dans le presse-papiers !',
          'S22 configuration data copied to clipboard!'
        ),
        'success'
      );
    } catch {
      showToast(
        tr(appLanguage, 'Impossible de copier automatiquement.', 'Clipboard copy failed.'),
        'warning'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-500">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {tr(
                  appLanguage,
                  'Données Configuration Appareil — Galaxy S22 (SM-S901W)',
                  'Device Configuration Data — Galaxy S22 (SM-S901W)'
                )}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Device-3867290799904350142 • Z-CORE Provisioning
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              <ClipboardCopy className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Tout copier', 'Copy All')}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4 Tabs */}
        <div className="flex items-center gap-1 px-5 pt-3 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('HARDWARE')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-b-2 whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'HARDWARE'
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            {tr(appLanguage, 'Fiche Matériel', 'Hardware Spec')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('INJECTION')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-b-2 whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'INJECTION'
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {tr(appLanguage, 'Injection (3)', 'Injection (3)')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('GOOGLE_DOC')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-b-2 whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'GOOGLE_DOC'
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            {tr(appLanguage, 'Document Google', 'Google Document')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('HISTORY')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-b-2 whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'HISTORY'
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            {tr(appLanguage, 'Historique Sync', 'Sync History')}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'HARDWARE' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {S22_HARDWARE_SPECS.map((item) => (
                <div
                  key={item.labelEn}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60"
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {tr(appLanguage, item.labelFr, item.labelEn)}
                  </div>
                  <div className="mt-1 text-sm font-mono text-slate-900 dark:text-slate-100 break-all">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'INJECTION' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {tr(
                    appLanguage,
                    '3 appareils mobiles injectés dans le profil Z-CORE / Google Play Services.',
                    '3 mobile devices injected into Z-CORE / Google Play Services profile.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setShowRawHtmlHistory((prev) => !prev)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {showRawHtmlHistory
                    ? tr(appLanguage, 'Vue Cartes', 'Card View')
                    : tr(appLanguage, 'Vue HTML Complète', 'Full HTML View')}
                </button>
              </div>

              {showRawHtmlHistory ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white h-[420px]">
                  <iframe
                    src="/assets/mobile_devices_history.html"
                    title="Mobile Devices History"
                    className="w-full h-full border-0"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {INJECTED_DEVICES.map((dev) => (
                    <div
                      key={dev.serial}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {dev.model}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-[11px] font-mono font-semibold">
                            {dev.code}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {dev.os} • {dev.carrier} • Serial:{' '}
                          <span className="font-mono">{dev.serial}</span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {dev.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'GOOGLE_DOC' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white h-[450px]">
              <iframe
                src="/assets/device_configuration_data.html"
                title="Google Device Configuration Data"
                className="w-full h-full border-0"
              />
            </div>
          )}

          {activeTab === 'HISTORY' && (
            <div className="space-y-2.5">
              {syncLogs.slice(0, 12).map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-mono text-slate-800 dark:text-slate-200 truncate">
                      {log.commandExecuted}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {new Date(log.timestamp).toLocaleString()} • {log.bytesTransferred}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold shrink-0 ${
                      log.status === 'SUCCESS'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : log.status === 'FAILED'
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        : 'bg-slate-500/15 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {log.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
