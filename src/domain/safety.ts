/**
 * Gesundheitliche Sicherheitsregeln.
 *
 * Diese Regeln gelten immer – unabhängig von einer späteren KI-Anbindung.
 * Die App stellt keine Diagnosen und simuliert keine ärztliche Freigabe.
 */
import { EQUIPMENT_LABEL, type CheckIn, type Exercise, type Profile, type RedFlag, type SessionLog } from './types';
import { addDays, daysBetween } from './dates';

export type SafetyProfile = Pick<Profile, 'kneePain' | 'kneeNightPain' | 'kneeMedicallyKnown' | 'osteopenia' | 'equipment'>;

export interface SafetyContext {
  profile: SafetyProfile;
  /** Knieschmerz aus dem heutigen Check-in (0–10) */
  todayPain?: number;
  /** Übungen, die wegen Beschwerden gemieden werden: id → bis Datum */
  avoid?: Record<string, string>;
  today: string;
}

export interface Eligibility {
  ok: boolean;
  /** Grund für den Ausschluss (für Anzeige in der Bibliothek) */
  reasons: string[];
  /** Betrifft der Ausschluss nur fehlende Geräte? */
  equipmentOnly: boolean;
}

/** Konservativer Modus: nächtliche Knieschmerzen, die (noch) nicht ärztlich bekannt sind */
export function isConservative(p: SafetyProfile): boolean {
  return p.kneePain && p.kneeNightPain && !p.kneeMedicallyKnown;
}

/** Maximale Kniebelastung (0–3) für heute */
export function maxKneeLoad(ctx: SafetyContext): number {
  const p = ctx.profile;
  const pain = ctx.todayPain ?? 0;
  if (!p.kneePain && pain === 0) return 3;
  let max = 2;
  if (pain >= 6) max = 0;
  else if (pain >= 4) max = 1;
  if (isConservative(p)) max = Math.min(max, 2);
  return max;
}

export function checkExercise(ex: Exercise, ctx: SafetyContext): Eligibility {
  const reasons: string[] = [];
  const p = ctx.profile;
  const missing = ex.equipment.filter((e) => !p.equipment[e]);
  if (missing.length) reasons.push(`Benötigt: ${missing.map((m) => EQUIPMENT_LABEL[m]).join(', ')}`);
  const equipmentOnly = reasons.length > 0;

  const kneeIssue = p.kneePain || (ctx.todayPain ?? 0) > 0;
  if (kneeIssue) {
    if (ex.flags.includes('jump')) reasons.push('Sprungbelastung – bei Kniebeschwerden ausgeschlossen');
    if (ex.flags.includes('deepKneeFlexion')) reasons.push('Tiefe Kniebeugung – bei Kniebeschwerden ausgeschlossen');
    if (ex.flags.includes('lunge')) reasons.push('Belasteter Ausfallschritt – bei Kniebeschwerden ausgeschlossen');
    if (ex.flags.includes('kneeling') && (ctx.todayPain ?? 0) >= 5) reasons.push('Kniestand – heute bei erhöhten Knieschmerzen ausgeschlossen');
  }
  const maxKnee = maxKneeLoad(ctx);
  if (ex.kneeLoad > maxKnee) {
    const LOAD = ['keine', 'gering', 'mittel', 'hoch'];
    reasons.push(`Kniebelastung «${LOAD[ex.kneeLoad]}» – derzeit für dich höchstens «${LOAD[maxKnee]}» empfohlen`);
  }
  if (p.osteopenia) {
    if (ex.flags.includes('loadedSpineFlexion')) reasons.push('Belastete Rumpfbeugung – bei Osteopenie ausgeschlossen');
    if (ex.flags.includes('loadedSpineRotation')) reasons.push('Belastete Rumpfrotation – bei Osteopenie ausgeschlossen');
    if (ex.spineLoad >= 3) reasons.push('Hohe Wirbelsäulenbelastung – bei Osteopenie ausgeschlossen');
  }
  const until = ctx.avoid?.[ex.id];
  if (until && daysBetween(ctx.today, until) >= 0) {
    reasons.push(`Pausiert bis ${until} (Beschwerden gemeldet)`);
  }
  return { ok: reasons.length === 0, reasons, equipmentOnly: equipmentOnly && reasons.length === 1 };
}

/* ---------------- Check-in-Auswertung ---------------- */

const EMERGENCY_FLAGS: RedFlag[] = ['chestPain', 'breathless', 'dizzy'];

export interface CheckInAssessment {
  /** Training heute nicht durchführen */
  stop: boolean;
  /** Nur Regeneration (ohne Kniebelastung) */
  recoveryOnly: boolean;
  emergency: boolean;
  messages: string[];
  /** Keine Steigerung erlaubt */
  holdProgression: boolean;
}

export function assessCheckIn(c: CheckIn): CheckInAssessment {
  const messages: string[] = [];
  let stop = false;
  let emergency = false;
  let recoveryOnly = false;
  let holdProgression = false;

  if (c.redFlags.some((f) => EMERGENCY_FLAGS.includes(f))) {
    stop = true;
    emergency = true;
    messages.push(
      'Bitte trainiere heute nicht. Brustschmerzen, Atemnot in Ruhe oder Schwindel/Herzrasen können ernste Ursachen haben. Bei akuten oder starken Beschwerden sofort den Notruf 144 wählen, sonst zeitnah ärztlich abklären lassen.',
    );
  } else if (c.redFlags.length > 0) {
    stop = true;
    messages.push(
      'Bitte trainiere heute nicht. Die angegebenen Warnzeichen (z. B. Schwellung, Überwärmung, Instabilität, Blockade, Sturz oder plötzliche starke Schmerzen) sollten ärztlich abgeklärt werden, bevor du weitertrainierst.',
    );
  }

  if (!stop && c.kneePain >= 8) {
    recoveryOnly = true;
    holdProgression = true;
    messages.push('Deine Knieschmerzen sind heute sehr hoch. Es gibt nur eine sanfte Regenerationseinheit ohne Kniebelastung. Wenn die Schmerzen so stark bleiben, lass sie bitte ärztlich anschauen.');
  } else if (!stop && c.kneePain >= 6) {
    holdProgression = true;
    messages.push('Erhöhte Knieschmerzen: Heute werden nur Übungen ohne Kniebelastung ausgewählt, und es gibt keine Steigerung.');
  } else if (!stop && c.kneePain >= 4) {
    holdProgression = true;
    messages.push('Mässige Knieschmerzen: Übungen mit höherer Kniebelastung werden heute ersetzt.');
  }

  if (!stop && c.newComplaints.trim()) {
    holdProgression = true;
    messages.push('Neue Beschwerden: Lass Übungen weg, die diese Stelle belasten. Halten die Beschwerden an oder werden stärker, lass sie bitte ärztlich abklären.');
  }
  return { stop, recoveryOnly, emergency, messages, holdProgression };
}

/* ---------------- Hinweis auf ärztliche Abklärung ---------------- */

export interface MedicalHint {
  show: boolean;
  level: 'info' | 'warning';
  text: string;
}

/**
 * Prüft, ob ein Hinweis auf ärztliche Abklärung angezeigt werden soll.
 * `checkIns` absteigend oder unsortiert; nur die letzten 14 Tage zählen.
 */
export function medicalHint(p: SafetyProfile, checkIns: CheckIn[], today: string): MedicalHint {
  if (isConservative(p)) {
    return {
      show: true,
      level: 'warning',
      text: 'Tägliche nächtliche Knieschmerzen sollten ärztlich abgeklärt werden. Bis dahin bleibt dein Training bewusst konservativ: keine Sprünge, keine tiefen Beugungen, langsame Steigerung.',
    };
  }
  const recent = checkIns
    .filter((c) => daysBetween(c.date, today) >= 0 && daysBetween(c.date, today) < 14)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (recent.length < 3) return { show: false, level: 'info', text: '' };

  const last3 = recent.slice(-3);
  const highStreak = last3.every((c) => c.kneePain >= 6);
  const lastWeek = recent.filter((c) => daysBetween(c.date, today) < 7);
  const prevWeek = recent.filter((c) => daysBetween(c.date, today) >= 7);
  const avg = (xs: CheckIn[]) => xs.reduce((s, c) => s + c.kneePain, 0) / xs.length;
  const rising = lastWeek.length >= 2 && prevWeek.length >= 2 && avg(lastWeek) - avg(prevWeek) >= 2;
  const nightly = lastWeek.filter((c) => c.nightPain).length >= 5 && rising;

  if (highStreak || rising || nightly) {
    return {
      show: true,
      level: 'warning',
      text: highStreak
        ? 'Deine Knieschmerzen lagen an den letzten drei Check-ins bei 6 oder höher. Bitte besprich das mit deiner Ärztin oder deinem Arzt. Bis dahin werden keine kniebelastenden Übungen gesteigert.'
        : 'Deine Knieschmerzen haben in den letzten Tagen deutlich zugenommen. Bitte lass das ärztlich anschauen. Bis dahin wird das Training nicht gesteigert.',
    };
  }
  return { show: false, level: 'info', text: '' };
}

/**
 * Darf die Intensität gesteigert werden?
 * Nein, wenn die Schmerzen zunehmen, hoch sind oder im letzten Training Schmerzen auftraten.
 */
export function progressionAllowed(checkIns: CheckIn[], sessions: SessionLog[], today: string): { ok: boolean; reason?: string } {
  const recent = checkIns
    .filter((c) => daysBetween(c.date, today) >= 0 && daysBetween(c.date, today) < 14)
    .sort((a, b) => a.date.localeCompare(b.date));
  const last = recent[recent.length - 1];
  if (last && last.kneePain >= 5) return { ok: false, reason: 'Knieschmerzen aktuell 5 oder höher' };
  if (recent.length >= 4) {
    const half = Math.floor(recent.length / 2);
    const a = recent.slice(0, half).reduce((s, c) => s + c.kneePain, 0) / half;
    const b = recent.slice(half).reduce((s, c) => s + c.kneePain, 0) / (recent.length - half);
    if (b - a >= 1) return { ok: false, reason: 'Knieschmerzen nehmen zu' };
  }
  const since = addDays(today, -7);
  const painful = sessions.some((s) => s.date >= since && (s.painDuring || s.painAfter));
  if (painful) return { ok: false, reason: 'Schmerzen bei einem Training in den letzten 7 Tagen' };
  return { ok: true };
}
