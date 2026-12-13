/**
 * Vorbereitete Schnittstellen für spätere Erweiterungen.
 *
 * Keine dieser Schnittstellen ist in dieser Version aktiv. Die App zeigt sie
 * nur als «geplant» an. Sicherheitsregeln (src/domain/safety.ts) bleiben in
 * jedem Fall massgebend – auch gegenüber KI-Empfehlungen.
 *
 * WICHTIG: API-Schlüssel dürfen nie im Frontend stehen. Eine KI-Anbindung
 * läuft immer über einen eigenen, serverseitigen Proxy (z. B. eine kleine
 * Serverless-Funktion), der den Schlüssel geheim hält. Gesundheitsdaten werden
 * nur nach ausdrücklicher Zustimmung übertragen.
 */
import type { CheckIn, Profile, SessionLog } from '../domain/types';

/* ---------- KI-Coach ---------- */

export interface CoachContext {
  /** Nur die für die Empfehlung nötigen, pseudonymisierten Daten */
  profile: Pick<Profile, 'age' | 'sex' | 'level' | 'osteopenia' | 'kneePain' | 'equipment'>;
  recentCheckIns: CheckIn[];
  recentSessions: SessionLog[];
}

export interface AiCoachProvider {
  readonly id: string;
  /** Freitext-Empfehlung; darf Sicherheitsregeln nicht überschreiben */
  recommend(ctx: CoachContext): Promise<string>;
  chat(messages: { role: 'user' | 'assistant'; content: string }[], ctx: CoachContext): Promise<string>;
}

/** Platzhalter für einen späteren Server-Proxy (z. B. POST /api/coach) */
export interface AiProxyConfig {
  endpoint: string; // eigener Server, nie direkt ein KI-Anbieter mit Schlüssel
  consentGiven: boolean;
}

/* ---------- Gesundheitsdaten (nativ) ---------- */

/** Apple Health: nur über eine native App-Hülle (z. B. Capacitor + HealthKit-Plugin) möglich */
export interface HealthDataProvider {
  readonly id: 'apple-health' | 'garmin';
  isAvailable(): Promise<boolean>;
  requestPermission(): Promise<boolean>;
  importWorkouts(since: string): Promise<Pick<SessionLog, 'date' | 'durationSec' | 'type'>[]>;
  importWeight?(since: string): Promise<{ date: string; weightKg: number }[]>;
}

/* ---------- Synchronisation ---------- */

/** Optionale Geräte-Synchronisation (iPhone ↔ iPad), nur mit ausdrücklicher Zustimmung, Ende-zu-Ende verschlüsselt */
export interface SyncProvider {
  readonly id: string;
  push(encryptedBackup: ArrayBuffer): Promise<void>;
  pull(): Promise<ArrayBuffer | null>;
}

export interface PlannedExtension {
  name: string;
  needs: string;
}

/** Übersicht für die Anzeige im Profil */
export const PLANNED_EXTENSIONS: PlannedExtension[] = [
  { name: 'KI-gestützter Fitness-Chat', needs: 'Eigener Server-Proxy mit API-Schlüssel, ausdrückliche Zustimmung zur Datenübertragung' },
  { name: 'Garmin-Anbindung', needs: 'Garmin Connect Developer Program (Freigabe durch Garmin) und Server-Komponente' },
  { name: 'Apple Health', needs: 'Native App-Hülle (z. B. Capacitor) mit HealthKit-Berechtigung' },
  { name: 'Automatische Übernahme von Trainingsdaten', needs: 'Garmin- oder Apple-Health-Anbindung' },
  { name: 'Lebensmittelerkennung per Foto', needs: 'Kamera-Berechtigung und KI-Dienst über Server-Proxy' },
  { name: 'Barcode-Scanner', needs: 'Kamera-Berechtigung, Produktdatenbank (z. B. Open Food Facts)' },
  { name: 'Einkaufsliste', needs: 'Keine – reine App-Funktion (Etappe 2+)' },
  { name: 'Erinnerungen an Trainingseinheiten', needs: 'Push-Benachrichtigungen (iOS 16.4+, nur als installierte App) oder native App' },
  { name: 'Synchronisation iPhone ↔ iPad', needs: 'Optionaler Cloud-Speicher mit Verschlüsselung und ausdrücklicher Zustimmung' },
];
