import { isoDate, mondayOf, addDays } from './dates';
import type { PlannedSession, Profile, SessionType, Slot, WeekPlan } from './types';

let n = 0;
const s = (slot: Slot, type: SessionType, minutes: number): PlannedSession => ({ id: `s${++n}`, slot, type, minutes });

/** Standard-Wochenplan gemäss Auftrag */
export function defaultWeekPlan(): WeekPlan {
  n = 0;
  return [
    [s('morning', 'bellicon', 10), s('evening', 'strength', 20)], // Montag
    [s('morning', 'core', 10)], // Dienstag
    [s('morning', 'bellicon', 10)], // Mittwoch
    [s('morning', 'mobility', 10), s('evening', 'strength', 20)], // Donnerstag
    [s('morning', 'bellicon', 10)], // Freitag
    [], // Samstag: Regeneration / freiwillige Bewegung
    [], // Sonntag
  ];
}

/** Nächster Montag (oder heute, falls Montag) */
export function nextMonday(today = isoDate()): string {
  const mon = mondayOf(today);
  return mon === today ? today : addDays(mon, 7);
}

/**
 * Neutrales Ausgangsprofil. Persönliche Angaben werden erst bei der
 * Einrichtung auf dem Gerät erfasst – nichts davon steht im Quellcode.
 */
export function emptyProfile(): Profile {
  const now = new Date().toISOString();
  return {
    id: 'me',
    name: '',
    sex: 'female',
    age: 50,
    heightCm: 168,
    weightKg: 70,
    level: 'beginner',
    osteopenia: false,
    kneePain: false,
    kneeSide: 'left',
    kneeNightPain: false,
    kneeMedicallyKnown: false,
    notes: '',
    programStart: nextMonday(),
    weekPlan: defaultWeekPlan(),
    equipment: {
      bellicon: false,
      mat: true,
      chair: true,
      bottles: true,
      dumbbells: false,
      bands: false,
      rower: false,
      reformer: false,
      multigym: false,
    },
    bottleKg: 0.5,
    dumbbellKg: 2,
    targetLossPerWeek: 0.3,
    sounds: true,
    voice: true,
    voiceCount: false,
    createdAt: now,
    updatedAt: now,
  };
}
