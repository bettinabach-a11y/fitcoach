import { daysBetween } from './dates';

export const PROGRAM_WEEKS = 12;

export interface Phase {
  index: 1 | 2 | 3;
  name: string;
  weeks: [number, number];
  baseLevel: number;
  focus: string;
}

export const PHASES: Phase[] = [
  { index: 1, name: 'Eingewöhnung', weeks: [1, 4], baseLevel: 1, focus: 'Bewegungen lernen, Gelenke an die Belastung gewöhnen, Regelmässigkeit aufbauen.' },
  { index: 2, name: 'Muskel- und Kraftaufbau', weeks: [5, 8], baseLevel: 2, focus: 'Mehr Wiederholungen und Sätze, erste Steigerung der Gewichte.' },
  { index: 3, name: 'Progressive Intensivierung', weeks: [9, 12], baseLevel: 3, focus: 'Anspruchsvollere Varianten, längere Haltezeiten – weiterhin knieschonend.' },
];

export interface ProgramPosition {
  started: boolean;
  finished: boolean;
  /** 1–12 (vor Start: 0, nach Ende: 12) */
  week: number;
  dayInProgram: number;
  phase: Phase;
  /** 0–1 */
  progress: number;
  daysUntilStart: number;
}

export function programPosition(programStart: string, today: string): ProgramPosition {
  const diff = daysBetween(programStart, today);
  const started = diff >= 0;
  const week = started ? Math.min(PROGRAM_WEEKS, Math.floor(diff / 7) + 1) : 0;
  const finished = diff >= PROGRAM_WEEKS * 7;
  const phase = PHASES.find((p) => week >= p.weeks[0] && week <= p.weeks[1]) ?? PHASES[0];
  return {
    started,
    finished,
    week,
    dayInProgram: started ? diff + 1 : 0,
    phase,
    progress: started ? Math.min(1, (diff + 1) / (PROGRAM_WEEKS * 7)) : 0,
    daysUntilStart: started ? 0 : -diff,
  };
}
