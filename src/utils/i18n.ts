import { AppLanguage, Contact } from '../types';

export function tr(language: AppLanguage, fr: string, en: string): string {
  return language === 'FRENCH' ? fr : en;
}

export function getContactDisplayName(c: Contact): string {
  const full = [c.firstName, c.middleName, c.lastName]
    .filter((s) => Boolean(s && s.trim()))
    .join(' ')
    .trim();
  return full || c.organization || c.phoneNumber || 'Contact';
}

export function getContactInitials(c: Contact): string {
  const name = getContactDisplayName(c);
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'C';
}

export function formatTimeMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatTimerMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
