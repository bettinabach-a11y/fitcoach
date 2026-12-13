/**
 * Erstellt Trainingseinheiten, die genau in die verfügbare Zeit passen:
 * Aufwärmen → Hauptteil (Zirkel in Runden) → Abschluss,
 * inklusive Seitenwechsel und Pausen.
 */
import { EXERCISES, EXERCISE_BY_ID } from './exercises';
import { checkExercise, isConservative, type SafetyContext } from './safety';
import type { Category, Exercise, SessionType } from './types';

export type StepPhase = 'warmup' | 'main' | 'cooldown';

export interface ExerciseStep {
  kind: 'exercise';
  exerciseId: string;
  phase: StepPhase;
  set: number;
  sets: number;
  side: 'right' | 'left' | null;
  /** Wiederholungen (bei Wiederholungsübungen) */
  reps: number | null;
  /** Sekunden pro Wiederholung bzw. Bewegungszyklus (für Animation & Zählen) */
  period: number;
  /** Dauer des Schritts in Sekunden */
  seconds: number;
}

export interface RestStep {
  kind: 'rest';
  seconds: number;
  label: string;
}

export interface SwitchStep {
  kind: 'switch';
  seconds: number;
}

export type Step = ExerciseStep | RestStep | SwitchStep;

export interface PlannedWorkout {
  type: SessionType;
  minutes: number;
  level: number;
  steps: Step[];
  totalSec: number;
  /** Eindeutige Übungen in Reihenfolge */
  exerciseIds: string[];
  notes: string[];
}

export interface PlanOptions {
  type: SessionType;
  minutes: number;
  /** Effektives Niveau 1–5 */
  level: number;
  ctx: SafetyContext;
  /** Für Abwechslung: Woche im Programm */
  week: number;
  /** Bevorzugte Ersetzungen id → id */
  replacements?: Record<string, string>;
}

const SWITCH_SEC = 5;

/** Hauptteil-Muster: jede Position = akzeptierte Kategorien */
const MAIN_PATTERN: Record<SessionType, Category[][]> = {
  bellicon: [['bellicon'], ['bellicon'], ['bellicon'], ['bellicon'], ['bellicon'], ['bellicon']],
  core: [['core'], ['back'], ['core', 'glutes'], ['core'], ['back', 'glutes'], ['core']],
  mobility: [['mobility'], ['balance'], ['mobility'], ['balance'], ['mobility', 'legs'], ['balance']],
  strength: [
    ['legs'],
    ['back'],
    ['glutes'],
    ['shoulders', 'arms'],
    ['core'],
    ['legs', 'glutes'],
    ['arms', 'back'],
    ['balance', 'legs'],
  ],
  recovery: [['mobility'], ['recovery'], ['mobility'], ['recovery']],
};

function budgets(minutes: number): { warmup: number; cooldown: number } {
  if (minutes <= 10) return { warmup: 90, cooldown: 75 };
  if (minutes <= 15) return { warmup: 120, cooldown: 90 };
  return { warmup: 180, cooldown: 150 };
}

/** Wiederholungen/Zeit gemäss Niveau 1–5 */
export function doseFor(ex: Exercise, level: number): { reps: number | null; seconds: number; period: number } {
  const t = (Math.min(5, Math.max(1, level)) - 1) / 4;
  const d = ex.dose;
  if (d.kind === 'reps') {
    const reps = Math.round(d.reps[0] + (d.reps[1] - d.reps[0]) * t);
    return { reps, seconds: Math.round(reps * d.tempo), period: d.tempo };
  }
  const seconds = Math.round((d.seconds[0] + (d.seconds[1] - d.seconds[0]) * t) / 5) * 5;
  return { reps: null, seconds, period: d.period ?? 3 };
}

function maxSets(ex: Exercise, level: number): number {
  const [a, b] = ex.dose.sets;
  return Math.max(1, Math.round(a + (b - a) * ((Math.min(5, Math.max(1, level)) - 1) / 4)));
}

/** Kosten einer Übung (ein Satz, inkl. Seitenwechsel und Pause) */
function blockSeconds(ex: Exercise, level: number, withRest: boolean): number {
  const { seconds } = doseFor(ex, level);
  const work = ex.perSide ? seconds * 2 + SWITCH_SEC : seconds;
  return work + (withRest ? ex.rest : 0);
}

function preferredDifficulty(level: number): number {
  if (level <= 2) return 1;
  if (level <= 4) return 2;
  return 3;
}

/** Sortiert Kandidaten: passende Schwierigkeit, knochenfreundlich, wöchentliche Rotation */
function rank(cands: Exercise[], level: number, week: number, salt: number): Exercise[] {
  const pref = preferredDifficulty(level);
  const scored = cands.map((e, i) => {
    const diffPenalty = e.difficulty > pref ? 10 * (e.difficulty - pref) : (pref - e.difficulty) * 2;
    const bone = e.boneFriendly ? -1.5 : 0;
    // Rotation: wechselt wöchentlich, bleibt innerhalb einer Woche stabil (Fortschritt vergleichbar)
    const rot = ((i * 7 + week * 3 + salt) % (cands.length + 1)) * 0.35;
    return { e, s: diffPenalty + bone + rot };
  });
  return scored.sort((a, b) => a.s - b.s).map((x) => x.e);
}

export function eligibleExercises(ctx: SafetyContext, filter: (e: Exercise) => boolean): Exercise[] {
  return EXERCISES.filter((e) => filter(e) && checkExercise(e, ctx).ok);
}

function resolveReplacement(id: string, ctx: SafetyContext, replacements?: Record<string, string>): Exercise | null {
  const rep = replacements?.[id];
  if (rep && EXERCISE_BY_ID[rep] && checkExercise(EXERCISE_BY_ID[rep], ctx).ok) return EXERCISE_BY_ID[rep];
  return null;
}

/** Findet eine geeignete Alternative (z. B. beim Ersetzen im Training) */
export function findAlternative(ex: Exercise, ctx: SafetyContext, exclude: string[] = []): Exercise | null {
  for (const id of ex.alternatives) {
    const alt = EXERCISE_BY_ID[id];
    if (alt && !exclude.includes(id) && checkExercise(alt, ctx).ok) return alt;
  }
  const sameCat = EXERCISES.filter(
    (e) =>
      e.id !== ex.id &&
      !exclude.includes(e.id) &&
      e.categories.some((c) => ex.categories.includes(c)) &&
      e.roles.some((r) => ex.roles.includes(r)) &&
      checkExercise(e, ctx).ok,
  ).sort((a, b) => a.kneeLoad - b.kneeLoad || a.difficulty - b.difficulty);
  return sameCat[0] ?? null;
}

function pushExercise(steps: Step[], ex: Exercise, level: number, phase: StepPhase, set: number, sets: number, secondsOverride?: number) {
  const dose = doseFor(ex, level);
  const seconds = secondsOverride ?? dose.seconds;
  const reps = secondsOverride && dose.reps ? Math.max(1, Math.round(secondsOverride / dose.period)) : dose.reps;
  if (ex.perSide) {
    steps.push({ kind: 'exercise', exerciseId: ex.id, phase, set, sets, side: 'right', reps, period: dose.period, seconds });
    steps.push({ kind: 'switch', seconds: SWITCH_SEC });
    steps.push({ kind: 'exercise', exerciseId: ex.id, phase, set, sets, side: 'left', reps, period: dose.period, seconds });
  } else {
    steps.push({ kind: 'exercise', exerciseId: ex.id, phase, set, sets, side: null, reps, period: dose.period, seconds });
  }
}

const total = (steps: Step[]) => steps.reduce((s, x) => s + x.seconds, 0);

export function planWorkout(opts: PlanOptions): PlannedWorkout {
  const { ctx, week, replacements } = opts;
  const notes: string[] = [];
  let level = Math.min(5, Math.max(1, Math.round(opts.level)));
  let type = opts.type;
  if (isConservative(ctx.profile) && level > 2) {
    level = 2;
    notes.push('Konservativer Modus: Das Niveau ist auf 2 begrenzt, bis die nächtlichen Knieschmerzen ärztlich abgeklärt sind.');
  }
  if (type === 'bellicon' && !ctx.profile.equipment.bellicon) {
    type = 'mobility';
    notes.push('Kein Bellicon verfügbar – stattdessen Mobilität und Gleichgewicht.');
  }

  const totalBudget = opts.minutes * 60;
  const b = budgets(opts.minutes);
  const steps: Step[] = [];
  const used = new Set<string>();

  const fits = (e: Exercise) => e.sessionTypes.includes(type) || type === 'recovery';

  /* ---------- Aufwärmen ---------- */
  const warmPool = rank(
    eligibleExercises(ctx, (e) => e.roles.includes('warmup') && (e.sessionTypes.includes(type) || (type === 'recovery' && e.kneeLoad === 0))),
    1,
    week,
    1,
  );
  let warm = 0;
  for (const e of warmPool) {
    if (warm >= b.warmup - 20) break;
    const dur = doseFor(e, 1).seconds;
    const block = e.perSide ? dur * 2 + SWITCH_SEC : dur;
    const remaining = b.warmup - warm;
    const sec = Math.min(e.perSide ? Math.floor((remaining - SWITCH_SEC) / 2) : remaining, dur);
    if (sec < 20) continue;
    pushExercise(steps, e, 1, 'warmup', 1, 1, e.dose.kind === 'time' ? sec : undefined);
    used.add(e.id);
    warm += e.dose.kind === 'time' ? (e.perSide ? sec * 2 + SWITCH_SEC : sec) : block;
  }
  if (steps.length) steps.push({ kind: 'rest', seconds: 10, label: 'Kurz durchatmen' });

  /* ---------- Abschluss (vorab auswählen, um Budget zu reservieren) ---------- */
  const coolPool = rank(
    eligibleExercises(ctx, (e) => e.roles.includes('cooldown') && e.dose.kind === 'time' && fits(e) && !used.has(e.id)),
    1,
    week,
    2,
  );
  const coolSteps: Step[] = [];
  let cool = 0;
  for (const e of coolPool) {
    if (cool >= b.cooldown - 15) break;
    const dur = doseFor(e, 1).seconds;
    const remaining = b.cooldown - cool;
    const sec = Math.min(e.perSide ? Math.floor((remaining - SWITCH_SEC) / 2) : remaining, dur);
    if (sec < 20) continue;
    pushExercise(coolSteps, e, 1, 'cooldown', 1, 1, e.dose.kind === 'time' ? sec : undefined);
    cool = total(coolSteps);
    used.add(e.id);
  }

  /* ---------- Hauptteil ---------- */
  const mainBudget = totalBudget - total(steps) - total(coolSteps);
  const pattern = MAIN_PATTERN[type];
  const chosen: Exercise[] = [];
  pattern.forEach((cats, i) => {
    const pool = rank(
      eligibleExercises(
        ctx,
        (e) =>
          e.roles.includes('main') &&
          !used.has(e.id) &&
          (e.sessionTypes.includes(type) || type === 'recovery') &&
          e.categories.some((c) => cats.includes(c)) &&
          (type !== 'recovery' || e.kneeLoad === 0),
      ),
      level,
      week,
      10 + i,
    );
    const pick = pool[0];
    if (pick) {
      const rep = resolveReplacement(pick.id, ctx, replacements);
      const final = rep && !used.has(rep.id) ? rep : pick;
      chosen.push(final);
      used.add(final.id);
    }
  });
  // 1) Satzanzahl je Übung festlegen (Zeitbudget), 2) danach Schritte erzeugen
  const setsDone: Record<string, number> = {};
  let used_sec = 0;
  const tryAdd = (e: Exercise, limit: number): boolean => {
    if ((setsDone[e.id] ?? 0) >= limit) return false;
    const cost = blockSeconds(e, level, true);
    if (used_sec + cost > mainBudget + 10) return false;
    setsDone[e.id] = (setsDone[e.id] ?? 0) + 1;
    used_sec += cost;
    return true;
  };
  // A) Zirkel in Runden gemäss Niveau
  for (let round = 1; round <= 3; round++) {
    let added = false;
    for (const e of chosen) added = tryAdd(e, maxSets(e, level)) || added;
    if (!added) break;
  }
  // B) Restzeit: zusätzliche Sätze bis zum Maximum der Übung
  for (let round = 0; round < 3 && mainBudget - used_sec >= 30; round++) {
    for (const e of chosen) tryAdd(e, e.dose.sets[1]);
  }
  // C) Restzeit: weitere passende Übungen (je 1 Satz)
  const extras = rank(
    eligibleExercises(
      ctx,
      (e) => e.roles.includes('main') && !used.has(e.id) && (e.sessionTypes.includes(type) || type === 'recovery') && (type !== 'recovery' || e.kneeLoad === 0),
    ),
    level,
    week,
    99,
  );
  for (const e of extras) {
    if (mainBudget - used_sec < 40) break;
    if (tryAdd(e, 1)) {
      used.add(e.id);
      chosen.push(e);
    }
  }
  // Schritte erzeugen: stehende Übungen zuerst, Bodenübungen am Stück
  // (weniger Auf- und Abstehen – schont das Knie)
  const mainSteps: Step[] = [];
  const groups = [chosen.filter((e) => !e.flags.includes('floor')), chosen.filter((e) => e.flags.includes('floor'))];
  for (const group of groups) {
    const rounds = Math.max(0, ...group.map((e) => setsDone[e.id] ?? 0));
    for (let r = 1; r <= rounds; r++) {
      for (const e of group) {
        const n = setsDone[e.id] ?? 0;
        if (n < r) continue;
        pushExercise(mainSteps, e, level, 'main', r, n);
        mainSteps.push({ kind: 'rest', seconds: e.rest, label: 'Pause' });
      }
    }
  }
  // Letzte Pause vor dem Abschluss kürzen
  const lastMain = mainSteps[mainSteps.length - 1];
  if (lastMain?.kind === 'rest') lastMain.seconds = Math.min(lastMain.seconds, 10);

  // Restzeit: Pausen leicht verlängern (max. +10 s je Pause)
  let slack = mainBudget - total(mainSteps);
  const rests = mainSteps.filter((s): s is RestStep => s.kind === 'rest' && s.label === 'Pause');
  if (slack > 0 && rests.length) {
    const per = Math.min(10, Math.floor(slack / rests.length));
    for (const r of rests) r.seconds += per;
    slack -= per * rests.length;
  }
  // Verbleibende Restzeit dem Abschluss geben (Atmung / Dehnung länger halten)
  const lastCool = [...coolSteps].reverse().find((s): s is ExerciseStep => s.kind === 'exercise' && s.reps === null);
  if (slack > 15 && lastCool) lastCool.seconds += Math.min(90, slack);
  steps.push(...mainSteps);
  if (coolSteps.length) steps.push({ kind: 'rest', seconds: 5, label: 'Abschluss' });
  steps.push(...coolSteps);

  const exerciseIds = [...new Set(steps.filter((s): s is ExerciseStep => s.kind === 'exercise').map((s) => s.exerciseId))];
  return { type, minutes: opts.minutes, level, steps, totalSec: total(steps), exerciseIds, notes };
}

/** Ersetzt eine Übung in allen verbleibenden Schritten ab Index `from` */
export function replaceInSteps(steps: Step[], from: number, oldId: string, ex: Exercise, level: number): Step[] {
  const out: Step[] = steps.slice(0, from);
  let i = from;
  while (i < steps.length) {
    const s = steps[i];
    if (s.kind === 'exercise' && s.exerciseId === oldId) {
      // Block der alten Übung (eine Seite oder beide Seiten mit Seitenwechsel) ersetzen
      let j = i + 1;
      const next = steps[j + 1];
      if (steps[j]?.kind === 'switch' && next?.kind === 'exercise' && next.exerciseId === oldId) j += 2;
      pushExercise(out, ex, level, s.phase, s.set, s.sets, s.phase !== 'main' && ex.dose.kind === 'time' ? s.seconds : undefined);
      i = j;
      continue;
    }
    out.push(s);
    i++;
  }
  return out;
}

/** Schätzung der Dauer für die Anzeige */
export function formatDuration(sec: number): string {
  const m = Math.round(sec / 60);
  return `${m} Min.`;
}
