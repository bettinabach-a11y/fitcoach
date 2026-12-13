import type { AnimKey } from '../figures/poses';

/* ---------------- Grundtypen ---------------- */

/** Wochentag: 0 = Montag … 6 = Sonntag */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'] as const;
export const WEEKDAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;

export type SessionType = 'bellicon' | 'core' | 'mobility' | 'strength' | 'recovery';
export type Slot = 'morning' | 'evening';

export const SESSION_LABEL: Record<SessionType, string> = {
  bellicon: 'Bellicon',
  core: 'Rumpftraining',
  mobility: 'Mobilität & Gleichgewicht',
  strength: 'Ganzkörper-Kraft',
  recovery: 'Regeneration',
};
export const SLOT_LABEL: Record<Slot, string> = { morning: 'Morgens', evening: 'Abends' };

export interface PlannedSession {
  id: string;
  slot: Slot;
  type: SessionType;
  minutes: number;
}

/** Index 0 = Montag */
export type WeekPlan = PlannedSession[][];

export type EquipmentId =
  | 'bellicon'
  | 'mat'
  | 'chair'
  | 'bottles'
  | 'dumbbells'
  | 'bands'
  | 'rower'
  | 'reformer'
  | 'multigym';

export const EQUIPMENT_LABEL: Record<EquipmentId, string> = {
  bellicon: 'Bellicon (Minitrampolin)',
  mat: 'Gymnastikmatte',
  chair: 'Stabiler Stuhl',
  bottles: 'Wasserflaschen (als Gewichte)',
  dumbbells: 'Kurzhanteln',
  bands: 'Widerstandsbänder',
  rower: 'Rudergerät',
  reformer: 'Pilates-Reformer',
  multigym: 'Multifunktionales Krafttrainingsgerät',
};

/* ---------------- Profil ---------------- */

export interface Profile {
  id: 'me';
  name: string;
  sex: 'female' | 'male';
  age: number;
  heightCm: number;
  weightKg: number;
  level: 'beginner' | 'returning' | 'trained';
  osteopenia: boolean;
  kneePain: boolean;
  kneeSide: 'left' | 'right' | 'both';
  kneeNightPain: boolean;
  /** Beschwerden ärztlich bekannt / abgeklärt (z. B. diagnostizierte Arthrose) */
  kneeMedicallyKnown: boolean;
  notes: string;
  programStart: string; // ISO-Datum (Montag)
  weekPlan: WeekPlan;
  equipment: Record<EquipmentId, boolean>;
  bottleKg: number;
  dumbbellKg: number;
  /** Gewünschte Abnahme pro Woche in kg (0 = halten) */
  targetLossPerWeek: number;
  sounds: boolean;
  voice: boolean;
  voiceCount: boolean;
  createdAt: string;
  updatedAt: string;
}

/* ---------------- Übungen ---------------- */

export type Category =
  | 'bellicon'
  | 'core'
  | 'back'
  | 'arms'
  | 'shoulders'
  | 'legs'
  | 'glutes'
  | 'fullbody'
  | 'balance'
  | 'mobility'
  | 'bodyweight'
  | 'dumbbell'
  | 'band'
  | 'recovery';

export const CATEGORY_LABEL: Record<Category, string> = {
  bellicon: 'Bellicon',
  core: 'Bauch & Rumpf',
  back: 'Rücken',
  arms: 'Arme',
  shoulders: 'Schultern',
  legs: 'Beine',
  glutes: 'Gesäss',
  fullbody: 'Ganzkörper',
  balance: 'Gleichgewicht',
  mobility: 'Mobilität',
  bodyweight: 'Ohne Geräte',
  dumbbell: 'Kurzhanteln / Gewichte',
  band: 'Widerstandsband',
  recovery: 'Regeneration',
};

/** Sicherheitsrelevante Merkmale einer Übung */
export type RiskFlag =
  | 'jump' // Füsse verlassen die Unterlage
  | 'deepKneeFlexion' // Kniebeugung > ca. 90° unter Last
  | 'lunge' // belasteter Ausfallschritt
  | 'loadedSpineFlexion' // belastete Rumpfbeugung (Crunch, Sit-up)
  | 'loadedSpineRotation' // belastete Rotation
  | 'kneeling' // Kniestand (Druck auf das Knie)
  | 'floor' // Auf- und Abstehen vom Boden nötig
  | 'singleLegStance'; // Einbeinstand

export type Dose =
  | { kind: 'reps'; reps: [number, number]; tempo: number; sets: [number, number] }
  | { kind: 'time'; seconds: [number, number]; sets: [number, number]; period?: number };

export type Role = 'warmup' | 'main' | 'cooldown';

export interface Exercise {
  id: string;
  name: string;
  categories: Category[];
  /** 1 = leicht, 2 = mittel, 3 = anspruchsvoll */
  difficulty: 1 | 2 | 3;
  muscles: string[];
  /** Alle hier genannten Geräte sind nötig */
  equipment: EquipmentId[];
  /** 0 = keine, 1 = gering, 2 = mittel, 3 = hoch */
  kneeLoad: 0 | 1 | 2 | 3;
  spineLoad: 0 | 1 | 2 | 3;
  flags: RiskFlag[];
  dose: Dose;
  perSide: boolean;
  /** Pause nach jedem Satz (Sekunden) */
  rest: number;
  roles: Role[];
  sessionTypes: SessionType[];
  start: string;
  steps: string[];
  breathing: string;
  mistakes: string[];
  health: string[];
  /** IDs von Alternativübungen (in Reihenfolge der Eignung) */
  alternatives: string[];
  /** Textuelle Einschränkungen (wann nicht geeignet) */
  restrictions: string[];
  anim: AnimKey;
  /** Belastet Knochen günstig (Impulse, Kraft gegen Widerstand) */
  boneFriendly?: boolean;
}

/* ---------------- Check-in & Protokolle ---------------- */

export type RedFlag =
  | 'swelling'
  | 'warmth'
  | 'givingWay'
  | 'suddenPain'
  | 'chestPain'
  | 'breathless'
  | 'dizzy'
  | 'fall'
  | 'locking';

export const RED_FLAG_LABEL: Record<RedFlag, string> = {
  swelling: 'Neue, deutliche Schwellung am Knie',
  warmth: 'Knie überwärmt oder gerötet',
  givingWay: 'Knie knickt weg oder ist instabil',
  locking: 'Knie blockiert / lässt sich nicht strecken',
  suddenPain: 'Plötzliche, starke Schmerzen',
  fall: 'Sturz seit dem letzten Training',
  chestPain: 'Brustschmerzen oder Druck auf der Brust',
  breathless: 'Ungewöhnliche Atemnot in Ruhe',
  dizzy: 'Schwindel, Herzrasen oder Ohnmachtsgefühl',
};

export interface CheckIn {
  id: string;
  date: string; // ISO-Datum
  createdAt: string;
  /** 1 (schlecht) … 5 (sehr gut) */
  mood: number;
  energy: number;
  sleep: number;
  /** Knieschmerz 0–10 */
  kneePain: number;
  /** Nächtliche Knieschmerzen in der letzten Nacht */
  nightPain: boolean;
  /** 0 = keiner, 1 = leicht, 2 = deutlich, 3 = stark */
  soreness: number;
  newComplaints: string;
  redFlags: RedFlag[];
}

export type Feedback = 'tooEasy' | 'justRight' | 'tooHard';

export interface ExerciseLog {
  exerciseId: string;
  completed: boolean;
  skipped: boolean;
  replacedFrom?: string;
  reps?: number;
  sets?: number;
  seconds?: number;
  weightKg?: number;
  pain?: boolean;
}

export interface SessionLog {
  id: string;
  date: string;
  slot: Slot;
  type: SessionType;
  plannedMinutes: number;
  startedAt: string;
  finishedAt?: string;
  durationSec: number;
  status: 'completed' | 'aborted';
  abortReason?: string;
  checkInId?: string;
  level: number;
  exercises: ExerciseLog[];
  feedback?: Feedback;
  painDuring?: boolean;
  painAfter?: boolean;
  /** Anstrengung 1–10 (Borg CR10, vereinfacht) */
  rpe?: number;
  note?: string;
}

export interface Adaptation {
  id: string;
  date: string;
  createdAt: string;
  scope: SessionType | 'all' | 'exercise';
  exerciseId?: string;
  change: string;
  reason: string;
}

export interface CoachState {
  id: 'coach';
  /** Anpassung pro Einheitstyp, -2 … +2 relativ zur Phase */
  levelOffset: Record<SessionType, number>;
  /** Übungen, die wegen Beschwerden gemieden werden: id → bis Datum */
  avoid: Record<string, string>;
  /** Bevorzugte Ersetzungen: id → id */
  replacements: Record<string, string>;
  /** Letzte Erinnerung an ärztliche Abklärung */
  lastMedicalHint?: string;
}

export interface BodyEntry {
  id: string;
  date: string;
  weightKg?: number;
  waistCm?: number;
  hipCm?: number;
}

export interface NutritionDay {
  id: string; // = Datum
  date: string;
  waterMl: number;
  proteinPortions: number;
  calciumPortions: number;
}
