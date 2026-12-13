/**
 * Lokale Datenbank (IndexedDB über Dexie).
 * Alle Gesundheitsdaten bleiben ausschliesslich auf diesem Gerät.
 */
import Dexie, { type EntityTable } from 'dexie';
import type { Adaptation, BodyEntry, CheckIn, CoachState, NutritionDay, Profile, SessionLog } from '../domain/types';

export class FitDB extends Dexie {
  profile!: EntityTable<Profile, 'id'>;
  coach!: EntityTable<CoachState, 'id'>;
  checkIns!: EntityTable<CheckIn, 'id'>;
  sessions!: EntityTable<SessionLog, 'id'>;
  adaptations!: EntityTable<Adaptation, 'id'>;
  body!: EntityTable<BodyEntry, 'id'>;
  nutrition!: EntityTable<NutritionDay, 'id'>;

  constructor(name = 'fitcoach') {
    super(name);
    this.version(1).stores({
      profile: 'id',
      coach: 'id',
      checkIns: 'id, date',
      sessions: 'id, date, type, status',
      adaptations: 'id, date',
      body: 'id, date',
      nutrition: 'id, date',
    });
  }
}

export const db = new FitDB();

/** Persistenten Speicher anfragen, damit der Browser die Daten nicht automatisch löscht */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    /* nicht unterstützt */
  }
  return false;
}
