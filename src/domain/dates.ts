import type { Weekday } from './types';

/** Lokales Datum als ISO-String (yyyy-mm-dd), ohne Zeitzonenverschiebung */
export function isoDate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function addDays(iso: string, days: number): string {
  const d = parseIso(iso);
  d.setDate(d.getDate() + days);
  return isoDate(d);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseIso(b).getTime() - parseIso(a).getTime()) / 86_400_000);
}

/** 0 = Montag … 6 = Sonntag */
export function weekdayOf(iso: string): Weekday {
  return ((parseIso(iso).getDay() + 6) % 7) as Weekday;
}

export function mondayOf(iso: string): string {
  return addDays(iso, -weekdayOf(iso));
}

export function formatLong(iso: string): string {
  return parseIso(iso).toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatShort(iso: string): string {
  return parseIso(iso).toLocaleDateString('de-CH', { day: 'numeric', month: 'numeric' });
}

/** Zahl im Schweizer Format mit Dezimalkomma: 1'550 · 2,1 · 70,5 */
export function num(n: number, maxDigits = 1): string {
  return n.toLocaleString('de-CH', { maximumFractionDigits: maxDigits }).replace('.', ',');
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 11) return 'Guten Morgen';
  if (h < 17) return 'Guten Tag';
  return 'Guten Abend';
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
