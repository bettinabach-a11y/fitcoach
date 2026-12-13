/**
 * Datenzugriff: Speichern von Profil, Check-ins, Trainings und Anpassungen.
 */
import { db } from './db';
import { applyFeedback, DEFAULT_COACH } from '../domain/coach';
import { addDays, isoDate, uid } from '../domain/dates';
import type { BodyEntry, CheckIn, CoachState, NutritionDay, Profile, SessionLog } from '../domain/types';

export async function getProfile(): Promise<Profile | undefined> {
  return db.profile.get('me');
}

export async function saveProfile(p: Profile): Promise<void> {
  await db.profile.put({ ...p, updatedAt: new Date().toISOString() });
}

export async function getCoach(): Promise<CoachState> {
  return (await db.coach.get('coach')) ?? structuredClone(DEFAULT_COACH);
}

export async function saveCheckIn(c: Omit<CheckIn, 'id' | 'createdAt'>): Promise<CheckIn> {
  const full: CheckIn = { ...c, id: uid(), createdAt: new Date().toISOString() };
  await db.checkIns.put(full);
  return full;
}

export async function checkInsSince(days: number, today = isoDate()): Promise<CheckIn[]> {
  return db.checkIns.where('date').aboveOrEqual(addDays(today, -days)).sortBy('date');
}

export async function latestCheckIn(today = isoDate()): Promise<CheckIn | undefined> {
  const list = await db.checkIns.where('date').equals(today).sortBy('createdAt');
  return list[list.length - 1];
}

/** Speichert eine Einheit und wertet die Rückmeldung aus (Coach-Anpassung) */
export async function saveSession(session: SessionLog, profile: Profile): Promise<{ adaptations: number }> {
  const today = session.date;
  return db.transaction('rw', [db.sessions, db.coach, db.adaptations, db.checkIns], async () => {
    const history = (await db.sessions.where('date').aboveOrEqual(addDays(today, -42)).toArray()).filter((s) => s.id !== session.id);
    await db.sessions.put(session);
    if (session.status !== 'completed' && !session.painDuring && !session.exercises.some((e) => e.pain)) return { adaptations: 0 };
    const coach = await getCoach();
    const checkIns = await db.checkIns.where('date').aboveOrEqual(addDays(today, -14)).toArray();
    const r = applyFeedback(coach, { session, history, checkIns, today, profile });
    await db.coach.put(r.coach);
    if (r.adaptations.length) await db.adaptations.bulkPut(r.adaptations);
    return { adaptations: r.adaptations.length };
  });
}

/** Schmerzen nach dem Training nachträglich melden → Belastung reduzieren (einmalig) */
export async function reportPainAfter(sessionId: string): Promise<void> {
  await db.transaction('rw', [db.sessions, db.coach, db.adaptations], async () => {
    const s = await db.sessions.get(sessionId);
    if (!s || s.painAfter) return;
    await db.sessions.put({ ...s, painAfter: true });
    const coach = await getCoach();
    const before = coach.levelOffset[s.type] ?? 0;
    coach.levelOffset[s.type] = Math.max(-2, before - 1);
    await db.coach.put(coach);
    const today = isoDate();
    await db.adaptations.put({
      id: uid(),
      date: today,
      createdAt: new Date().toISOString(),
      scope: s.type,
      change: coach.levelOffset[s.type] !== before ? 'Niveau gesenkt.' : 'Niveau bleibt auf dem Minimum.',
      reason: 'Du hast nachträglich Schmerzen nach dem Training gemeldet.',
    });
  });
}

export async function resetCoach(): Promise<void> {
  await db.coach.put(structuredClone(DEFAULT_COACH));
}

export async function removeAvoid(exerciseId: string): Promise<void> {
  const c = await getCoach();
  delete c.avoid[exerciseId];
  await db.coach.put(c);
}

export async function addBodyEntry(e: Omit<BodyEntry, 'id'>, profile?: Profile): Promise<void> {
  await db.body.put({ ...e, id: uid() });
  if (profile && e.weightKg) await saveProfile({ ...profile, weightKg: e.weightKg });
}

export async function getNutritionDay(date: string): Promise<NutritionDay> {
  return (await db.nutrition.get(date)) ?? { id: date, date, waterMl: 0, proteinPortions: 0, calciumPortions: 0 };
}

export async function updateNutrition(date: string, patch: Partial<Omit<NutritionDay, 'id' | 'date'>>): Promise<void> {
  const cur = await getNutritionDay(date);
  const next = { ...cur, ...patch };
  next.waterMl = Math.max(0, next.waterMl);
  next.proteinPortions = Math.max(0, next.proteinPortions);
  next.calciumPortions = Math.max(0, next.calciumPortions);
  await db.nutrition.put(next);
}
