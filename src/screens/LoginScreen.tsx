import React from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Cloud,
  Cpu,
  Globe,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { NetsecureProLicenseCard } from '../components/NetsecureProLicenseCard';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { SCOPES } from '../services/googleDriveAuth';
import { tr } from '../utils/i18n';

interface LoginScreenProps {
  onOpenRealMode: () => void;
}

function formatIsoTimestamp(value: string | null, lang: 'FRENCH' | 'ENGLISH'): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(lang === 'FRENCH' ? 'fr-CA' : 'en-US');
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onOpenRealMode }) => {
  const {
    appLanguage,
    setAppLanguage,
    authenticatedAccount,
    isGoogleAccountConnected,
    isCheckingDriveAuth,
    needsDriveAuth,
    isDriveSigningIn,
    isRefreshingAccountSession,
    driveAuthNotice,
    signInWithGoogleDrive,
    refreshAccountSession,
    disconnectGoogleAccount,
    realDeviceParameters,
    setTab,
  } = useAudioSync();

  const activeRealCount = Object.values(realDeviceParameters).filter(Boolean).length;
  const hasLiveDriveToken = isGoogleAccountConnected && !needsDriveAuth;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Real Firebase & Google Account Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        {isCheckingDriveAuth ? (
          <div className="space-y-4 animate-pulse">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-slate-200 dark:bg-slate-800" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-52 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-72 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
            <div className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
          </div>
        ) : !authenticatedAccount ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-500 shrink-0">
                  <UserCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/25 text-blue-600 dark:text-blue-400 text-[10px] font-bold uppercase tracking-wider mb-1">
                    {tr(appLanguage, 'Authentification Mode Réel', 'Real Mode Authentication')}
                  </div>
                  <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                    {tr(
                      appLanguage,
                      'Connectez votre compte Google',
                      'Sign in with your Google Account'
                    )}
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {tr(
                      appLanguage,
                      'Aucune session simulée : connectez-vous via Google pour vérifier votre identité et activer la synchronisation Drive.',
                      'No simulated session: sign in with Google to verify your identity and enable live Drive synchronization.'
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>
                  {tr(
                    appLanguage,
                    'Identité vérifiée par Firebase Auth & Google (UID, email vérifié, profil)',
                    'Identity verified by Firebase Auth & Google (UID, verified email, profile)'
                  )}
                </span>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>
                  {tr(
                    appLanguage,
                    'Jeton OAuth2 Google Drive actif en mémoire vive uniquement',
                    'Live Google Drive OAuth2 access token held strictly in memory'
                  )}
                </span>
              </div>
            </div>

            {driveAuthNotice && (
              <div className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>{driveAuthNotice}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                  {tr(appLanguage, 'Mode Réel Prioritaire :', 'Real Mode Priority Account:')}
                </span>
                <span className="font-mono text-blue-600 dark:text-blue-400">1976ilies@gmail.com</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <GoogleSignInButton
                  onClick={() => signInWithGoogleDrive('1976ilies@gmail.com')}
                  isLoading={isDriveSigningIn}
                  label={tr(appLanguage, 'Se connecter avec Google (1976ilies@gmail.com)', 'Sign in with Google (1976ilies@gmail.com)')}
                />
                <button
                  type="button"
                  onClick={() => signInWithGoogleDrive()}
                  disabled={isDriveSigningIn}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition cursor-pointer"
                >
                  {tr(appLanguage, 'Autre compte...', 'Other account...')}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Authenticated Real Account Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                {authenticatedAccount.photoURL ? (
                  <img
                    src={authenticatedAccount.photoURL}
                    alt={authenticatedAccount.displayName}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-2xl object-cover border border-emerald-500/40 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500 shrink-0">
                    <UserCheck className="w-6 h-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-lg font-bold text-slate-900 dark:text-white truncate">
                      {authenticatedAccount.displayName}
                    </h1>
                    {authenticatedAccount.emailVerified && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                        <BadgeCheck className="w-3 h-3" />
                        {tr(appLanguage, 'Compte Vérifié', 'Verified Account')}
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase tracking-wider ${
                        hasLiveDriveToken
                          ? 'bg-blue-500/15 border-blue-500/30 text-blue-600 dark:text-blue-400'
                          : 'bg-amber-500/15 border-amber-500/30 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {hasLiveDriveToken
                        ? tr(appLanguage, 'Jeton Drive Actif', 'Drive Token Live')
                        : tr(appLanguage, 'Jeton Drive Requis', 'Drive Token Needed')}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {authenticatedAccount.email}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!hasLiveDriveToken && (
                  <GoogleSignInButton
                    onClick={() => signInWithGoogleDrive(authenticatedAccount.email)}
                    isLoading={isDriveSigningIn}
                    label={tr(
                      appLanguage,
                      'Activer Jeton Drive',
                      'Activate Drive Token'
                    )}
                  />
                )}
                <button
                  type="button"
                  onClick={disconnectGoogleAccount}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-500/20"
                >
                  <LogOut className="w-4 h-4" />
                  {tr(appLanguage, 'Déconnexion', 'Sign Out')}
                </button>
              </div>
            </div>

            {driveAuthNotice && (
              <div className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>{driveAuthNotice}</span>
              </div>
            )}

            {/* Real Firebase Auth & Session Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Firebase UID
                </div>
                <div className="font-mono text-slate-900 dark:text-slate-100 mt-0.5 break-all">
                  {authenticatedAccount.uid}
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {tr(appLanguage, 'Fournisseur OAuth', 'OAuth Provider')}
                </div>
                <div className="font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                  {authenticatedAccount.providerId}
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {tr(appLanguage, 'Dernière connexion', 'Last Sign-In')}
                </div>
                <div className="font-mono text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                  {formatIsoTimestamp(authenticatedAccount.lastSignInTime, appLanguage)}
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {tr(appLanguage, 'Expiration Jeton ID', 'ID Token Expiration')}
                </div>
                <div className="font-mono text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                  {formatIsoTimestamp(authenticatedAccount.idTokenExpiresAt, appLanguage)}
                </div>
              </div>
            </div>

            {/* Active Scopes & Account Actions */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2">
              <div className="flex items-center gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                <KeyRound className="w-3.5 h-3.5 text-blue-500" />
                {tr(appLanguage, 'Autorisations Google Workspace configurées', 'Configured Google Workspace Scopes')}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SCOPES.map((scope) => (
                  <span
                    key={scope}
                    className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 font-mono text-[10px] text-slate-700 dark:text-slate-300"
                  >
                    {scope.replace('https://www.googleapis.com/auth/', '')}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={refreshAccountSession}
                disabled={isRefreshingAccountSession}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshingAccountSession ? 'animate-spin' : ''}`}
                />
                {tr(appLanguage, 'Vérifier Session Firebase', 'Verify Firebase Session')}
              </button>

              <button
                type="button"
                onClick={() => signInWithGoogleDrive()}
                disabled={isDriveSigningIn}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                <UserCheck className="w-3.5 h-3.5 text-blue-500" />
                {tr(appLanguage, 'Changer de compte Google', 'Switch Google Account')}
              </button>

              <button
                type="button"
                onClick={() => setTab('GOOGLE_DRIVE_SYNC')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold ml-auto"
              >
                <Cloud className="w-3.5 h-3.5" />
                {tr(appLanguage, 'Ouvrir Google Drive', 'Open Google Drive')}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Real Device Mode & Language Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Cpu className="w-4 h-4 text-emerald-500" />
              {tr(appLanguage, 'Mode Appareil Réel', 'Real Device Mode')}
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold tabular-nums">
              {activeRealCount}/{Object.keys(realDeviceParameters).length}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            {tr(
              appLanguage,
              'Contrôle direct du microphone WebAudio, Rclone sans dry-run et session OAuth2 Google réelle.',
              'Controls WebAudio mic, non-dry-run Rclone transfers and real Google OAuth2 session.'
            )}
          </p>
          <button
            type="button"
            onClick={onOpenRealMode}
            className="w-full px-3.5 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold hover:bg-emerald-500/20"
          >
            {tr(appLanguage, 'Ouvrir Paramètres Mode Réel', 'Open Real Mode Settings')}
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Globe className="w-4 h-4 text-indigo-500" />
            {tr(appLanguage, 'Langue de l’Interface', 'Interface Language')}
          </div>
          <p className="text-xs text-slate-500">
            {tr(
              appLanguage,
              'Bascule instantanée entre la version française et anglaise.',
              'Instant toggle between French and English localization.'
            )}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAppLanguage('FRENCH')}
              className={`py-2 rounded-xl border text-xs font-bold ${
                appLanguage === 'FRENCH'
                  ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Français 🇫🇷
            </button>
            <button
              type="button"
              onClick={() => setAppLanguage('ENGLISH')}
              className={`py-2 rounded-xl border text-xs font-bold ${
                appLanguage === 'ENGLISH'
                  ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              English 🇺🇸
            </button>
          </div>
        </div>
      </div>

      {/* OAuth2 & RGPD Notice */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
            {tr(appLanguage, 'Sécurité OAuth2 & Conformité Loi 25 / RGPD', 'OAuth2 Security & Loi 25 / GDPR Compliance')}
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <p>
            {tr(
              appLanguage,
              'Votre compte est authentifié directement via Firebase Auth & Google OAuth2. Le jeton d’accès Drive reste exclusivement en mémoire vive (jamais sauvegardé dans localStorage) et vos enregistrements audio locaux ne sont envoyés vers Gemini AI ou Google Drive que sur action explicite.',
              'Your account is authenticated directly via Firebase Auth & Google OAuth2. The Drive access token stays strictly in memory (never written to localStorage), and local audio recordings are only sent to Gemini AI or Google Drive upon explicit action.'
            )}
          </p>
        </div>
      </div>

      <NetsecureProLicenseCard />
    </div>
  );
};
