import React from 'react';
import { Globe, Monitor, Moon, Palette, Sun, X } from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { AppLanguage, AppThemeMode } from '../types';
import { tr } from '../utils/i18n';

interface ThemePickerDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ThemePickerDialog: React.FC<ThemePickerDialogProps> = ({
  isOpen,
  onClose,
}) => {
  const { themeMode, setThemeMode, appLanguage, setAppLanguage } = useAudioSync();

  if (!isOpen) return null;

  const themes: Array<{
    mode: AppThemeMode;
    labelFr: string;
    labelEn: string;
    icon: React.ReactNode;
  }> = [
    {
      mode: 'DARK',
      labelFr: 'Mode Sombre (Z-CORE)',
      labelEn: 'Dark Mode (Z-CORE)',
      icon: <Moon className="w-4 h-4" />,
    },
    {
      mode: 'LIGHT',
      labelFr: 'Mode Clair (Studio)',
      labelEn: 'Light Mode (Studio)',
      icon: <Sun className="w-4 h-4" />,
    },
    {
      mode: 'SYSTEM',
      labelFr: 'Suivre le Système',
      labelEn: 'Follow System',
      icon: <Monitor className="w-4 h-4" />,
    },
  ];

  const languages: Array<{
    lang: AppLanguage;
    label: string;
    sub: string;
  }> = [
    { lang: 'FRENCH', label: 'Français 🇫🇷', sub: 'Version principale Z-CORE' },
    { lang: 'ENGLISH', label: 'English 🇺🇸', sub: 'International Studio Interface' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-indigo-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {tr(appLanguage, 'Apparence & Langue', 'Appearance & Language')}
            </h2>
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

        <div className="p-5 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Globe className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Langue de l’application', 'Application Language')}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {languages.map((l) => {
                const active = appLanguage === l.lang;
                return (
                  <button
                    key={l.lang}
                    type="button"
                    onClick={() => setAppLanguage(l.lang)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="text-sm font-bold">{l.label}</div>
                    <div className="text-[11px] opacity-75 mt-0.5">{l.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Palette className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Thème visuel', 'Visual Theme')}
            </div>
            <div className="space-y-2">
              {themes.map((t) => {
                const active = themeMode === t.mode;
                return (
                  <button
                    key={t.mode}
                    type="button"
                    onClick={() => setThemeMode(t.mode)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                      active
                        ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {t.icon}
                      {tr(appLanguage, t.labelFr, t.labelEn)}
                    </span>
                    {active && (
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
          >
            {tr(appLanguage, 'Terminé', 'Done')}
          </button>
        </div>
      </div>
    </div>
  );
};
