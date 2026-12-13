import { describe, expect, it } from 'vitest';
import { EXERCISES, getExercise } from './exercises';
import { assessCheckIn, checkExercise, isConservative, maxKneeLoad, medicalHint, progressionAllowed } from './safety';
import { checkIn, testProfile } from './testutil';
import { addDays } from './dates';

const today = '2026-12-21';

describe('Übungsbibliothek', () => {
  it('enthält mindestens 50 Übungen mit eindeutigen IDs', () => {
    expect(EXERCISES.length).toBeGreaterThanOrEqual(50);
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
  });

  it('alle Alternativen verweisen auf existierende Übungen', () => {
    for (const e of EXERCISES) for (const a of e.alternatives) expect(() => getExercise(a), `${e.id} → ${a}`).not.toThrow();
  });

  it('verwendet kein ß (Schweizer Rechtschreibung)', () => {
    const text = JSON.stringify(EXERCISES);
    expect(text.includes('ß')).toBe(false);
  });

  it('jede Übung hat vollständige Beschreibungen', () => {
    for (const e of EXERCISES) {
      expect(e.start.length, e.id).toBeGreaterThan(5);
      expect(e.steps.length, e.id).toBeGreaterThan(0);
      expect(e.breathing.length, e.id).toBeGreaterThan(3);
      expect(e.muscles.length, e.id).toBeGreaterThan(0);
    }
  });
});

describe('Sicherheitsregeln bei Kniebeschwerden', () => {
  const ctx = { profile: testProfile(), today };

  it('schliesst Sprünge aus', () => {
    for (const e of EXERCISES.filter((x) => x.flags.includes('jump'))) expect(checkExercise(e, ctx).ok, e.id).toBe(false);
  });
  it('schliesst tiefe Kniebeugen aus', () => {
    expect(checkExercise(getExercise('leg-deepsquat'), ctx).ok).toBe(false);
  });
  it('schliesst belastete Ausfallschritte aus', () => {
    expect(checkExercise(getExercise('leg-lunge'), ctx).ok).toBe(false);
  });
  it('erlaubt sanftes Wippen auf dem Bellicon', () => {
    expect(checkExercise(getExercise('bel-wippen'), ctx).ok).toBe(true);
  });
  it('senkt die erlaubte Kniebelastung bei hohen Tagesschmerzen', () => {
    expect(maxKneeLoad({ ...ctx, todayPain: 2 })).toBe(2);
    expect(maxKneeLoad({ ...ctx, todayPain: 4 })).toBe(1);
    expect(maxKneeLoad({ ...ctx, todayPain: 7 })).toBe(0);
    expect(checkExercise(getExercise('leg-sitstand'), { ...ctx, todayPain: 5 }).ok).toBe(false);
  });
  it('schliesst Kniestand bei Schmerzen ab 5 aus', () => {
    expect(checkExercise(getExercise('core-birddog'), { ...ctx, todayPain: 5 }).ok).toBe(false);
  });
  it('ohne Kniebeschwerden sind Sprünge möglich', () => {
    const free = { profile: testProfile({ kneePain: false, kneeNightPain: false, osteopenia: false }), today };
    expect(checkExercise(getExercise('bel-jog'), free).ok).toBe(true);
  });
});

describe('Sicherheitsregeln bei Osteopenie', () => {
  const ctx = { profile: testProfile({ kneePain: false }), today };
  it('schliesst belastete Rumpfbeugung und -rotation aus', () => {
    expect(checkExercise(getExercise('core-crunch'), ctx).ok).toBe(false);
    expect(checkExercise(getExercise('core-twist'), ctx).ok).toBe(false);
  });
  it('erlaubt rückenschonende Rumpfübungen', () => {
    expect(checkExercise(getExercise('core-deadbug'), ctx).ok).toBe(true);
    expect(checkExercise(getExercise('back-ext'), ctx).ok).toBe(true);
  });
});

describe('Geräte', () => {
  it('schliesst Übungen mit fehlenden Geräten aus und meldet nur den Gerätegrund', () => {
    const r = checkExercise(getExercise('back-bandrow'), { profile: testProfile({ kneePain: false }), today });
    expect(r.ok).toBe(false);
    expect(r.equipmentOnly).toBe(true);
  });
});

describe('Pausierte Übungen', () => {
  it('werden bis zum Datum ausgeschlossen', () => {
    const ctx = { profile: testProfile(), today, avoid: { 'glute-bridge': addDays(today, 3) } };
    expect(checkExercise(getExercise('glute-bridge'), ctx).ok).toBe(false);
    expect(checkExercise(getExercise('glute-bridge'), { ...ctx, today: addDays(today, 4) }).ok).toBe(true);
  });
});

describe('Konservativer Modus', () => {
  it('ist aktiv bei nächtlichen Schmerzen ohne ärztliche Kenntnis', () => {
    expect(isConservative(testProfile({ kneeMedicallyKnown: false }))).toBe(true);
    expect(isConservative(testProfile({ kneeMedicallyKnown: true }))).toBe(false);
  });
});

describe('Check-in', () => {
  it('fordert bei Warnzeichen zum Abbruch auf', () => {
    const a = assessCheckIn(checkIn(today, { redFlags: ['swelling'] }));
    expect(a.stop).toBe(true);
    expect(a.messages.join(' ')).toMatch(/ärztlich/);
  });
  it('verweist bei Brustschmerz auf den Notruf', () => {
    const a = assessCheckIn(checkIn(today, { redFlags: ['chestPain'] }));
    expect(a.emergency).toBe(true);
    expect(a.messages.join(' ')).toMatch(/144/);
  });
  it('wechselt bei sehr hohen Knieschmerzen auf Regeneration', () => {
    const a = assessCheckIn(checkIn(today, { kneePain: 8 }));
    expect(a.recoveryOnly).toBe(true);
    expect(a.holdProgression).toBe(true);
  });
  it('fordert niemals zum Weitertrainieren trotz Schmerzen auf', () => {
    for (let p = 0; p <= 10; p++) {
      const text = assessCheckIn(checkIn(today, { kneePain: p })).messages.join(' ').toLowerCase();
      expect(text).not.toMatch(/trotzdem|durchbeissen|weiter trainieren trotz/);
    }
  });
});

describe('Hinweis auf ärztliche Abklärung', () => {
  it('erscheint dauerhaft bei ungeklärten nächtlichen Knieschmerzen', () => {
    expect(medicalHint(testProfile({ kneeMedicallyKnown: false }), [], today).show).toBe(true);
  });
  it('erscheint bei bekannter Arthrose nicht bei stabilen Schmerzen', () => {
    const cs = [0, 1, 2, 3, 4].map((d) => checkIn(addDays(today, -d), { kneePain: 3, nightPain: true }));
    expect(medicalHint(testProfile(), cs, today).show).toBe(false);
  });
  it('erscheint bei bekannter Arthrose, wenn die Schmerzen dreimal ≥ 6 sind', () => {
    const cs = [0, 1, 2].map((d) => checkIn(addDays(today, -d), { kneePain: 7 }));
    expect(medicalHint(testProfile(), cs, today).show).toBe(true);
  });
  it('erscheint, wenn die Schmerzen deutlich zunehmen', () => {
    const cs = [
      ...[8, 9, 10, 11].map((d) => checkIn(addDays(today, -d), { kneePain: 2 })),
      ...[0, 1, 2].map((d) => checkIn(addDays(today, -d), { kneePain: 5 })),
    ];
    expect(medicalHint(testProfile(), cs, today).show).toBe(true);
  });
});

describe('Steigerung', () => {
  it('ist bei zunehmenden Schmerzen nicht erlaubt', () => {
    const cs = [
      checkIn(addDays(today, -6), { kneePain: 1 }),
      checkIn(addDays(today, -5), { kneePain: 1 }),
      checkIn(addDays(today, -2), { kneePain: 3 }),
      checkIn(addDays(today, -1), { kneePain: 4 }),
    ];
    expect(progressionAllowed(cs, [], today).ok).toBe(false);
  });
  it('ist bei stabilen, tiefen Schmerzen erlaubt', () => {
    const cs = [3, 2, 1].map((d) => checkIn(addDays(today, -d), { kneePain: 2 }));
    expect(progressionAllowed(cs, [], today).ok).toBe(true);
  });
});
