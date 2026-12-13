import { emptyProfile } from './defaults';
import type { CheckIn, Profile } from './types';

/** Beispielprofil für Tests (fiktive Werte) */
export function testProfile(over: Partial<Profile> = {}): Profile {
  return {
    ...emptyProfile(),
    name: 'Test',
    age: 60,
    weightKg: 75,
    osteopenia: true,
    kneePain: true,
    kneeNightPain: true,
    kneeMedicallyKnown: true,
    programStart: '2026-12-14',
    equipment: { ...emptyProfile().equipment, bellicon: true, mat: true, chair: true, bottles: true },
    ...over,
  };
}

export function checkIn(date: string, over: Partial<CheckIn> = {}): CheckIn {
  return {
    id: `c-${date}-${Math.random()}`,
    date,
    createdAt: `${date}T07:00:00.000Z`,
    mood: 4,
    energy: 4,
    sleep: 4,
    kneePain: 2,
    nightPain: false,
    soreness: 0,
    newComplaints: '',
    redFlags: [],
    ...over,
  };
}
