import React, { useState } from 'react';
import {
  Activity,
  AlertCircle,
  Brain,
  Camera,
  CheckCircle2,
  Cloud,
  CloudUpload,
  Cpu,
  Database,
  Eye,
  FileCode2,
  Info,
  Menu,
  Mic,
  Palette,
  Radio,
  Smartphone,
  Store,
  Terminal,
  Tv,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAudioSync } from './context/AudioSyncContext';
import { NavigationTab } from './types';
import { tr } from './utils/i18n';
import { RecorderVaultScreen } from './screens/RecorderVaultScreen';
import { VoiceRecorderScreen } from './screens/VoiceRecorderScreen';
import { CloudSyncScreen } from './screens/CloudSyncScreen';
import { GoogleDriveSyncScreen } from './screens/GoogleDriveSyncScreen';
import { ContactsScreen } from './screens/ContactsScreen';
import { LiveStreamScreen } from './screens/LiveStreamScreen';
import { TermuxMacroScreen } from './screens/TermuxMacroScreen';
import { TraceMobileScreen } from './screens/TraceMobileScreen';
import { AiStudioScreen } from './screens/AiStudioScreen';
import { Ia22VisionScreen } from './screens/Ia22VisionScreen';
import { BinLancerScreen } from './screens/BinLancerScreen';
import { SqliteDatabaseScreen } from './screens/SqliteDatabaseScreen';
import { LoginScreen } from './screens/LoginScreen';
import { RealModeSettingsDialog } from './components/RealModeSettingsDialog';
import { DeviceConfigurationDataDialog } from './components/DeviceConfigurationDataDialog';
import { PlayStoreListingDialog } from './components/PlayStoreListingDialog';
import { CameraCaptureDialog } from './components/CameraCaptureDialog';
import { ThemePickerDialog } from './components/ThemePickerDialog';

interface NavItem {
  id: NavigationTab;
  labelFr: string;
  labelEn: string;
  icon: React.ReactNode;
}

export const App: React.FC = () => {
  const {
    selectedTab,
    setTab,
    appLanguage,
    setAppLanguage,
    toasts,
    dismissToast,
    realDeviceParameters,
    recorderState,
    recordings,
    contacts,
    authenticatedAccount,
    isGoogleAccountConnected,
    needsDriveAuth,
    isDriveSigningIn,
    signInWithGoogleDrive,
  } = useAudioSync();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showRealModeModal, setShowRealModeModal] = useState(false);
  const [showDeviceS22Modal, setShowDeviceS22Modal] = useState(false);
  const [showPlayStoreModal, setShowPlayStoreModal] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);

  const navItems: NavItem[] = [
    {
      id: 'RECORDER_VAULT',
      labelFr: 'Coffre Audio',
      labelEn: 'Audio Vault',
      icon: <Radio className="w-4 h-4" />,
    },
    {
      id: 'VOICE_RECORDER',
      labelFr: 'Studio Micro',
      labelEn: 'Voice Studio',
      icon: <Mic className="w-4 h-4" />,
    },
    {
      id: 'CLOUD_SYNC',
      labelFr: 'Cloud & Rclone',
      labelEn: 'Cloud & Rclone',
      icon: <CloudUpload className="w-4 h-4" />,
    },
    {
      id: 'GOOGLE_DRIVE_SYNC',
      labelFr: 'Google Drive',
      labelEn: 'Google Drive',
      icon: <Cloud className="w-4 h-4" />,
    },
    {
      id: 'CONTACTS',
      labelFr: 'Contacts',
      labelEn: 'Contacts',
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'LIVE_STREAM',
      labelFr: 'Flux Live HLS',
      labelEn: 'Live Stream',
      icon: <Tv className="w-4 h-4" />,
    },
    {
      id: 'TERMUX_MACROS',
      labelFr: 'Termux & IA22',
      labelEn: 'Termux & IA22',
      icon: <Terminal className="w-4 h-4" />,
    },
    {
      id: 'TRACE_MOBILE',
      labelFr: 'Trace Mobile',
      labelEn: 'Mobile Trace',
      icon: <Activity className="w-4 h-4" />,
    },
    {
      id: 'AI_STUDIO',
      labelFr: 'Gemini IA Studio',
      labelEn: 'Gemini AI Studio',
      icon: <Brain className="w-4 h-4" />,
    },
    {
      id: 'SQLITE_DB',
      labelFr: 'Base SQLite3',
      labelEn: 'SQLite3 Studio',
      icon: <Database className="w-4 h-4 text-amber-500" />,
    },
    {
      id: 'IA22_VISION',
      labelFr: 'IA22 Vision AI23N',
      labelEn: 'IA22 Vision AI23N',
      icon: <Eye className="w-4 h-4 text-emerald-500" />,
    },
    {
      id: 'BIN_LANCER',
      labelFr: 'IA22 BIN_LANCER',
      labelEn: 'IA22 BIN_LANCER',
      icon: <FileCode2 className="w-4 h-4 text-cyan-500" />,
    },
    {
      id: 'LOGIN',
      labelFr: 'Compte & Accès',
      labelEn: 'Account & Auth',
      icon: <UserCheck className="w-4 h-4" />,
    },
  ];

  const activeRealCount = Object.values(realDeviceParameters).filter(Boolean).length;
  const activeNavItem = navItems.find((n) => n.id === selectedTab) || navItems[0];

  const handleNavClick = (id: NavigationTab) => {
    setTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 via-cyan-600 to-emerald-500 flex items-center justify-center text-white font-black text-sm">
            ASH
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              Audio Sync Hub
            </div>
            <div className="text-[10px] font-mono text-indigo-500 uppercase">
              Z-CORE • S22/S24
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = selectedTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{tr(appLanguage, item.labelFr, item.labelEn)}</span>
                </span>
                {item.id === 'RECORDER_VAULT' && (
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {recordings.length}
                  </span>
                )}
                {item.id === 'CONTACTS' && (
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {contacts.length}
                  </span>
                )}
                {item.id === 'LOGIN' && authenticatedAccount && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isGoogleAccountConnected && !needsDriveAuth
                        ? 'bg-emerald-400'
                        : 'bg-amber-400'
                    }`}
                    title={authenticatedAccount.email}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Real Account Mode Widget in Sidebar */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          {authenticatedAccount ? (
            <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/30 space-y-2">
              <div className="flex items-center gap-2.5">
                {authenticatedAccount.photoURL ? (
                  <img
                    src={authenticatedAccount.photoURL}
                    alt={authenticatedAccount.displayName}
                    className="w-7 h-7 rounded-full object-cover border border-emerald-500/50 shrink-0"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center text-xs font-bold shrink-0">
                    G
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {authenticatedAccount.displayName}
                  </div>
                  <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 truncate">
                    ● MODE RÉEL : ACTIF
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTab('LOGIN')}
                className="w-full py-1 text-left text-[11px] font-mono text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white truncate block"
              >
                {authenticatedAccount.email}
              </button>
            </div>
          ) : (
            <div className="p-3 rounded-xl border border-blue-500/35 bg-blue-500/10 dark:bg-blue-950/30 space-y-2">
              <div className="text-[10px] font-mono font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping" />
                <span>MODE RÉEL • GOOGLE</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                {tr(
                  appLanguage,
                  'Connectez 1976ilies@gmail.com pour activer Drive.',
                  'Connect 1976ilies@gmail.com to activate Drive.'
                )}
              </p>
              <button
                type="button"
                onClick={() => signInWithGoogleDrive('1976ilies@gmail.com')}
                disabled={isDriveSigningIn}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-60"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>{isDriveSigningIn ? '...' : 'Connecter Google'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => setShowDeviceS22Modal(true)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Smartphone className="w-4 h-4 text-indigo-500" />
            <span>Galaxy S22 SM-S901W</span>
          </button>
          <button
            type="button"
            onClick={() => setShowPlayStoreModal(true)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Store className="w-4 h-4 text-teal-500" />
            <span>{tr(appLanguage, 'Fiche Play Store', 'Play Store Listing')}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col z-10">
            <div className="h-16 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="font-extrabold text-sm">Audio Sync Hub</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const active = selectedTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {item.icon}
                    <span>{tr(appLanguage, item.labelFr, item.labelEn)}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 px-4 lg:px-6 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur sticky top-0 z-30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {tr(appLanguage, activeNavItem.labelFr, activeNavItem.labelEn)}
              </h2>
              <p className="text-[11px] text-slate-500 hidden sm:block truncate">
                {recorderState.isRecording
                  ? tr(appLanguage, 'Capture vocale en cours...', 'Live voice capture active...')
                  : authenticatedAccount
                  ? `${authenticatedAccount.email}${
                      isGoogleAccountConnected && !needsDriveAuth
                        ? ' • Drive Live'
                        : tr(appLanguage, ' • Jeton Drive requis', ' • Drive token needed')
                    }`
                  : tr(appLanguage, 'Compte non connecté', 'Account disconnected')}
              </p>
            </div>
          </div>

          {/* Quick Top Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() =>
                setAppLanguage(appLanguage === 'FRENCH' ? 'ENGLISH' : 'FRENCH')
              }
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              title="Switch Language"
            >
              {appLanguage === 'FRENCH' ? 'VERSION FR 🇫🇷' : 'EN 🇺🇸'}
            </button>

            <button
              type="button"
              onClick={() => setShowRealModeModal(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold whitespace-nowrap shrink-0 tabular-nums"
              title={tr(appLanguage, 'Mode Matériel Réel', 'Real Hardware Mode')}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {tr(appLanguage, 'Mode Réel', 'Real Mode')}
              </span>
              <span>
                {activeRealCount}/{Object.keys(realDeviceParameters).length}
              </span>
            </button>

            {/* Google Real Mode Connect Button in Header */}
            {authenticatedAccount ? (
              <button
                type="button"
                onClick={() => setTab('LOGIN')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold whitespace-nowrap shrink-0"
                title={`Google: ${authenticatedAccount.email}`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="hidden md:inline truncate max-w-[120px]">{authenticatedAccount.displayName}</span>
                <span className="font-mono text-[10px]">REAL</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => signInWithGoogleDrive('1976ilies@gmail.com')}
                disabled={isDriveSigningIn}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0 shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-60"
                title="Connect Google (1976ilies@gmail.com) in Real Mode"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Connect Google</span>
                <span className="font-mono text-[10px] bg-white/20 px-1 rounded">MODE=REAL</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setTab('IA22_VISION')}
              className={`p-2 rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                selectedTab === 'IA22_VISION'
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500 font-bold'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="AI23N // IA22 Vision (192.168.2.x)"
            >
              <Eye className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setTab('BIN_LANCER')}
              className={`p-2 rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                selectedTab === 'BIN_LANCER'
                  ? 'border-cyan-500 bg-cyan-500/15 text-cyan-500 font-bold'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="IA22 — BIN_LANCER.HTML"
            >
              <FileCode2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setTab('VOICE_RECORDER')}
              className={`p-2 rounded-lg border whitespace-nowrap shrink-0 ${
                recorderState.isRecording
                  ? 'border-rose-500 bg-rose-500/15 text-rose-500 animate-pulse'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title={tr(appLanguage, 'Studio Micro', 'Voice Studio')}
            >
              <Mic className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setTab('GOOGLE_DRIVE_SYNC')}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              title="Google Drive Sync"
            >
              <Cloud className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setTab('SQLITE_DB')}
              className={`p-2 rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                selectedTab === 'SQLITE_DB'
                  ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title={tr(appLanguage, 'Studio Base SQLite3', 'SQLite3 Database Studio')}
            >
              <Database className="w-4 h-4 text-amber-500" />
            </button>

            <button
              type="button"
              onClick={() => setShowCameraModal(true)}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              title={tr(appLanguage, 'Caméra', 'Camera')}
            >
              <Camera className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowDeviceS22Modal(true)}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              title="Galaxy S22 SM-S901W"
            >
              <Smartphone className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowThemeModal(true)}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              title={tr(appLanguage, 'Thème & Langue', 'Theme & Language')}
            >
              <Palette className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mode Real Google Account Top Alert Banner */}
        {(!authenticatedAccount || needsDriveAuth) ? (
          <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-sky-700 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-md border-b border-blue-500/30">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-2.5 w-2.5 relative shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400" />
              </span>
              <span className="font-mono font-bold tracking-wider text-[10px] bg-white/20 px-2 py-0.5 rounded">
                MODE=REAL
              </span>
              <span className="font-semibold truncate">
                {tr(
                  appLanguage,
                  'Compte Google requis pour synchronisation cloud & accès Drive :',
                  'Google Account required for cloud sync & real Drive access:'
                )}{' '}
                <span className="font-mono text-cyan-200">1976ilies@gmail.com</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => signInWithGoogleDrive('1976ilies@gmail.com')}
                disabled={isDriveSigningIn}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-70"
              >
                <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                <span>
                  {isDriveSigningIn
                    ? tr(appLanguage, 'Connexion...', 'Connecting...')
                    : tr(appLanguage, 'Connecter Google (MODE=REAL)', 'Connect Google (MODE=REAL)')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTab('LOGIN')}
                className="px-2.5 py-1.5 rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition cursor-pointer"
              >
                {tr(appLanguage, 'Détails', 'Details')}
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-emerald-950/70 border-b border-emerald-500/30 text-emerald-200 px-4 py-1.5 flex items-center justify-between text-[11px] font-mono">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>
                MODE RÉEL ACTIF • Google OAuth2 : <strong>{authenticatedAccount.email}</strong>
              </span>
            </div>
            <span className="text-emerald-400/90 font-bold hidden sm:inline">
              FIREBASE AUTH UID : {authenticatedAccount.uid.slice(0, 12)}...
            </span>
          </div>
        )}

        {/* Active Screen Viewport */}
        <main className="flex-1 p-4 lg:p-6 max-w-6xl w-full mx-auto pb-24 lg:pb-8">
          {selectedTab === 'RECORDER_VAULT' && (
            <RecorderVaultScreen onOpenRealMode={() => setShowRealModeModal(true)} />
          )}
          {selectedTab === 'VOICE_RECORDER' && <VoiceRecorderScreen />}
          {selectedTab === 'CLOUD_SYNC' && (
            <CloudSyncScreen onOpenRealMode={() => setShowRealModeModal(true)} />
          )}
          {selectedTab === 'GOOGLE_DRIVE_SYNC' && <GoogleDriveSyncScreen />}
          {selectedTab === 'CONTACTS' && <ContactsScreen />}
          {selectedTab === 'LIVE_STREAM' && <LiveStreamScreen />}
          {selectedTab === 'TERMUX_MACROS' && <TermuxMacroScreen />}
          {selectedTab === 'TRACE_MOBILE' && <TraceMobileScreen />}
          {selectedTab === 'AI_STUDIO' && <AiStudioScreen />}
          {selectedTab === 'SQLITE_DB' && <SqliteDatabaseScreen />}
          {selectedTab === 'IA22_VISION' && (
            <Ia22VisionScreen onOpenRealMode={() => setShowRealModeModal(true)} />
          )}
          {selectedTab === 'BIN_LANCER' && <BinLancerScreen />}
          {selectedTab === 'LOGIN' && (
            <LoginScreen onOpenRealMode={() => setShowRealModeModal(true)} />
          )}
        </main>
      </div>

      {/* Mobile Compact Bottom Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur flex items-center justify-around px-1 py-1.5">
        {(
          [
            { id: 'RECORDER_VAULT', icon: <Radio className="w-4 h-4" />, label: 'Audio' },
            { id: 'CLOUD_SYNC', icon: <CloudUpload className="w-4 h-4" />, label: 'Sync' },
            { id: 'CONTACTS', icon: <Users className="w-4 h-4" />, label: 'Contacts' },
            { id: 'TERMUX_MACROS', icon: <Terminal className="w-4 h-4" />, label: 'Termux' },
            { id: 'AI_STUDIO', icon: <Brain className="w-4 h-4" />, label: 'IA' },
          ] as Array<{ id: NavigationTab; icon: React.ReactNode; label: string }>
        ).map((item) => {
          const active = selectedTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[10px] font-semibold ${
                active
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-16 lg:bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl border shadow-lg text-xs font-semibold ${
                toast.type === 'success'
                  ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
                  : toast.type === 'error'
                  ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
                  : toast.type === 'warning'
                  ? 'bg-amber-950/95 border-amber-500/40 text-amber-200'
                  : 'bg-slate-900/95 border-slate-700 text-slate-100'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                {toast.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : toast.type === 'error' || toast.type === 'warning' ? (
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                ) : (
                  <Info className="w-4 h-4 text-indigo-400 shrink-0" />
                )}
                <span className="truncate">{toast.text}</span>
              </span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-slate-400 hover:text-white shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Global Dialogs */}
      <RealModeSettingsDialog
        isOpen={showRealModeModal}
        onClose={() => setShowRealModeModal(false)}
        onNavigateToVision={() => setTab('IA22_VISION')}
      />
      <DeviceConfigurationDataDialog
        isOpen={showDeviceS22Modal}
        onClose={() => setShowDeviceS22Modal(false)}
      />
      <PlayStoreListingDialog
        isOpen={showPlayStoreModal}
        onClose={() => setShowPlayStoreModal(false)}
      />
      <CameraCaptureDialog
        isOpen={showCameraModal}
        onClose={() => setShowCameraModal(false)}
      />
      <ThemePickerDialog
        isOpen={showThemeModal}
        onClose={() => setShowThemeModal(false)}
      />
    </div>
  );
};

export default App;
