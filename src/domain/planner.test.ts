import { describe, expect, it } from 'vitest';
import { getExercise } from './exercises';
import { planWorkout, replaceInSteps, type ExerciseStep } from './planner';
import { checkExercise } from './safety';
import { testProfile } from './testutil';
import type { SessionType } from './types';

const today = '2026-12-21';
const types: [SessionType, number][] = [
  ['bellicon', 10],
  ['core', 10],
  ['mobility', 10],
  ['strength', 20],
  ['recovery', 10],
];

describe('Planerstellung', () => {
  for (const [type, minutes] of types) {
    for (const level of [1, 3, 5]) {
      it(`${type} ${minutes} Min. (Niveau ${level}) passt in die Zeit`, () => {
        const ctx = { profile: testProfile(), today };
        const w = planWorkout({ type, minutes, level, ctx, week: 2 });
        expect(w.steps.length).toBeGreaterThan(3);
        // Abweichung höchstens ±60 Sekunden
        expect(Math.abs(w.totalSec - minutes * 60)).toBeLessThanOrEqual(60);
      });
    }
  }

  it('enthält Aufwärmen, Hauptteil und Abschluss', () => {
    const w = planWorkout({ type: 'strength', minutes: 20, level: 1, ctx: { profile: testProfile(), today }, week: 1 });
    const phases = new Set(w.steps.filter((s): s is ExerciseStep => s.kind === 'exercise').map((s) => s.phase));
    expect([...phases]).toEqual(['warmup', 'main', 'cooldown']);
  });

  it('plant nur sichere Übungen (Knie + Osteopenie)', () => {
    const ctx = { profile: testProfile(), today };
    for (const [type, minutes] of types) {
      const w = planWorkout({ type, minutes, level: 3, ctx, week: 5 });
      for (const id of w.exerciseIds) expect(checkExercise(getExercise(id), ctx).ok, `${type}: ${id}`).toBe(true);
    }
  });

  it('plant bei hohen Tagesschmerzen nur Übungen ohne Kniebelastung', () => {
    const ctx = { profile: testProfile(), today, todayPain: 7 };
    const w = planWorkout({ type: 'recovery', minutes: 10, level: 1, ctx, week: 1 });
    for (const id of w.exerciseIds) expect(getExercise(id).kneeLoad, id).toBe(0);
  });

  it('fügt bei einseitigen Übungen einen Seitenwechsel ein', () => {
    const w = planWorkout({ type: 'strength', minutes: 20, level: 2, ctx: { profile: testProfile(), today }, week: 3 });
    const i = w.steps.findIndex((s) => s.kind === 'exercise' && s.side === 'right');
    expect(i).toBeGreaterThanOrEqual(0);
    expect(w.steps[i + 1].kind).toBe('switch');
    expect((w.steps[i + 2] as ExerciseStep).side).toBe('left');
  });

  it('nutzt nur verfügbare Geräte', () => {
    const profile = testProfile({ equipment: { ...testProfile().equipment, bottles: false, chair: false } });
    const w = planWorkout({ type: 'strength', minutes: 20, level: 2, ctx: { profile, today }, week: 1 });
    for (const id of w.exerciseIds) {
      const e = getExercise(id);
      expect(e.equipment.includes('bottles') || e.equipment.includes('chair'), id).toBe(false);
    }
  });

  it('ersetzt Bellicon durch Mobilität, wenn kein Bellicon vorhanden ist', () => {
    const profile = testProfile({ equipment: { ...testProfile().equipment, bellicon: false } });
    const w = planWorkout({ type: 'bellicon', minutes: 10, level: 1, ctx: { profile, today }, week: 1 });
    expect(w.type).toBe('mobility');
    expect(w.notes.length).toBeGreaterThan(0);
  });

  it('begrenzt im konservativen Modus das Niveau', () => {
    const profile = testProfile({ kneeMedicallyKnown: false });
    const w = planWorkout({ type: 'strength', minutes: 20, level: 5, ctx: { profile, today }, week: 10 });
    expect(w.level).toBeLessThanOrEqual(2);
  });

  it('höheres Niveau ergibt mehr Wiederholungen', () => {
    const ctx = { profile: testProfile(), today };
    const reps = (lvl: number) => {
      const w = planWorkout({ type: 'core', minutes: 10, level: lvl, ctx, week: 1 });
      return w.steps.filter((s): s is ExerciseStep => s.kind === 'exercise' && s.phase === 'main').reduce((m, s) => m + (s.reps ?? s.seconds), 0) /
        Math.max(1, w.steps.filter((s) => s.kind === 'exercise' && s.phase === 'main').length);
    };
    expect(reps(4)).toBeGreaterThan(reps(1));
  });

  it('ersetzt eine Übung in den verbleibenden Schritten', () => {
    const w = planWorkout({ type: 'strength', minutes: 20, level: 2, ctx: { profile: testProfile(), today }, week: 1 });
    const first = w.steps.find((s): s is ExerciseStep => s.kind === 'exercise' && s.phase === 'main')!;
    const idx = w.steps.indexOf(first);
    const alt = getExercise('core-wallplank');
    const out = replaceInSteps(w.steps, idx, first.exerciseId, alt, 2);
    expect(out.slice(idx).some((s) => s.kind === 'exercise' && s.exerciseId === first.exerciseId)).toBe(false);
    expect(out.some((s) => s.kind === 'exercise' && s.exerciseId === alt.id)).toBe(true);
  });
});
