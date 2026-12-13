import { describe, expect, it } from 'vitest';
import { applyFeedback, DEFAULT_COACH, planForToday } from './coach';
import { nutritionTargets } from './nutrition';
import { programPosition } from './program';
import { checkIn, testProfile } from './testutil';
import type { SessionLog } from './types';

const today = '2026-12-21';

const session = (over: Partial<SessionLog> = {}): SessionLog => ({
  id: Math.random().toString(),
  date: today,
  slot: 'evening',
  type: 'strength',
  plannedMinutes: 20,
  startedAt: `${today}T18:00:00.000Z`,
  finishedAt: `${today}T18:20:00.000Z`,
  durationSec: 1200,
  status: 'completed',
  level: 1,
  exercises: [],
  ...over,
});

describe('Programm', () => {
  it('berechnet Woche und Phase', () => {
    expect(programPosition('2026-12-14', '2026-12-13').started).toBe(false);
    expect(programPosition('2026-12-14', '2026-12-14').week).toBe(1);
    expect(programPosition('2026-12-14', '2027-01-11').week).toBe(5);
    expect(programPosition('2026-12-14', '2027-01-11').phase.index).toBe(2);
    expect(programPosition('2026-12-14', '2027-02-15').phase.index).toBe(3);
  });
});

describe('Tagesplanung', () => {
  const profile = testProfile();
  it('senkt das Niveau bei wenig Schlaf und begründet es', () => {
    const d = planForToday(profile, DEFAULT_COACH, 'strength', '2027-01-20', checkIn('2027-01-20', { sleep: 1 }));
    expect(d.level).toBe(1);
    expect(d.reasons.join(' ')).toMatch(/geschlafen/);
  });
  it('wechselt bei starkem Muskelkater zu Mobilität', () => {
    const d = planForToday(profile, DEFAULT_COACH, 'strength', today, checkIn(today, { soreness: 3 }));
    expect(d.type).toBe('mobility');
  });
  it('stoppt bei Warnzeichen', () => {
    const d = planForToday(profile, DEFAULT_COACH, 'strength', today, checkIn(today, { redFlags: ['givingWay'] }));
    expect(d.stop).toBe(true);
  });
  it('steigert im konservativen Modus nicht über Niveau 2', () => {
    const coach = { ...DEFAULT_COACH, levelOffset: { ...DEFAULT_COACH.levelOffset, strength: 2 } };
    const d = planForToday(testProfile({ kneeMedicallyKnown: false }), coach, 'strength', '2027-02-20');
    expect(d.level).toBeLessThanOrEqual(2);
  });
});

describe('Rückmeldung nach dem Training', () => {
  const profile = testProfile();
  const stableCheckIns = [checkIn('2026-12-19'), checkIn('2026-12-20'), checkIn(today)];

  it('steigert erst nach zweimal «zu leicht»', () => {
    const r1 = applyFeedback(DEFAULT_COACH, { session: session({ feedback: 'tooEasy' }), history: [], checkIns: stableCheckIns, today, profile });
    expect(r1.coach.levelOffset.strength).toBe(0);
    const prev = session({ feedback: 'tooEasy', date: '2026-12-17', finishedAt: '2026-12-17T18:20:00.000Z' });
    const r2 = applyFeedback(DEFAULT_COACH, { session: session({ feedback: 'tooEasy' }), history: [prev], checkIns: stableCheckIns, today, profile });
    expect(r2.coach.levelOffset.strength).toBe(1);
    expect(r2.adaptations[0].reason.length).toBeGreaterThan(5);
  });

  it('steigert nicht bei zunehmenden Schmerzen', () => {
    const rising = [checkIn('2026-12-15', { kneePain: 1 }), checkIn('2026-12-16', { kneePain: 1 }), checkIn('2026-12-20', { kneePain: 3 }), checkIn(today, { kneePain: 4 })];
    const prev = session({ feedback: 'tooEasy', date: '2026-12-17' });
    const r = applyFeedback(DEFAULT_COACH, { session: session({ feedback: 'tooEasy' }), history: [prev], checkIns: rising, today, profile });
    expect(r.coach.levelOffset.strength).toBe(0);
    expect(r.adaptations.some((a) => /keine Steigerung/.test(a.change))).toBe(true);
  });

  it('senkt bei «zu anstrengend»', () => {
    const r = applyFeedback(DEFAULT_COACH, { session: session({ feedback: 'tooHard' }), history: [], checkIns: stableCheckIns, today, profile });
    expect(r.coach.levelOffset.strength).toBe(-1);
  });

  it('senkt bei Schmerzen während des Trainings, auch wenn es zu leicht war', () => {
    const r = applyFeedback(DEFAULT_COACH, { session: session({ feedback: 'tooEasy', painDuring: true }), history: [], checkIns: stableCheckIns, today, profile });
    expect(r.coach.levelOffset.strength).toBe(-1);
  });

  it('pausiert schmerzhafte Übungen und merkt Ersetzungen', () => {
    const r = applyFeedback(DEFAULT_COACH, {
      session: session({
        feedback: 'justRight',
        exercises: [
          { exerciseId: 'leg-sitstand', completed: false, skipped: true, pain: true },
          { exerciseId: 'core-wallplank', completed: true, skipped: false, replacedFrom: 'core-kneeplank' },
        ],
      }),
      history: [],
      checkIns: stableCheckIns,
      today,
      profile,
    });
    expect(r.coach.avoid['leg-sitstand']).toBe('2027-01-04');
    expect(r.coach.replacements['core-kneeplank']).toBe('core-wallplank');
  });
});

describe('Ernährung', () => {
  it('berechnet moderate Richtwerte ohne extremes Defizit', () => {
    const t = nutritionTargets({ sex: 'female', age: 55, heightCm: 168, weightKg: 70, targetLossPerWeek: 0.5 });
    expect(t.bmr).toBe(1314); // 700 + 1050 - 275 - 161
    expect(t.deficit).toBeLessThanOrEqual(500);
    expect(t.kcal).toBeGreaterThanOrEqual(t.bmr);
    expect(t.proteinMin).toBe(84);
    expect(t.waterMin).toBe(2100);
  });
  it('begrenzt das Defizit auf maximal 500 kcal', () => {
    const t = nutritionTargets({ sex: 'female', age: 55, heightCm: 168, weightKg: 90, targetLossPerWeek: 1.5 });
    expect(t.deficit).toBeLessThanOrEqual(500);
  });
});
