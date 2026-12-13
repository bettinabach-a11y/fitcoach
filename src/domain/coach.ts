/**
 * Regelbasierter Trainingscoach.
 *
 * Funktioniert vollständig ohne KI. Jede Anpassung wird mit einer kurzen
 * Begründung protokolliert. Eine spätere KI-Anbindung (siehe src/integrations)
 * darf nur Empfehlungen ergänzen – die Sicherheitsregeln bleiben massgebend.
 */
import { addDays, uid } from './dates';
import { programPosition } from './program';
import { assessCheckIn, isConservative, progressionAllowed, type SafetyProfile } from './safety';
import { EXERCISE_BY_ID } from './exercises';
import { SESSION_LABEL, type Adaptation, type CheckIn, type CoachState, type Profile, type SessionLog, type SessionType } from './types';

export const DEFAULT_COACH: CoachState = {
  id: 'coach',
  levelOffset: { bellicon: 0, core: 0, mobility: 0, strength: 0, recovery: 0 },
  avoid: {},
  replacements: {},
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export interface DayPlan {
  type: SessionType;
  level: number;
  /** Verständliche Erklärungen zu den heutigen Anpassungen */
  reasons: string[];
  stop: boolean;
  emergency: boolean;
  messages: string[];
}

/**
 * Bestimmt Typ und Niveau der heutigen Einheit anhand von Programmphase,
 * Coach-Anpassungen und Check-in.
 */
export function planForToday(
  profile: Pick<Profile, 'programStart'> & SafetyProfile,
  coach: CoachState,
  plannedType: SessionType,
  today: string,
  checkIn?: CheckIn,
): DayPlan {
  const pos = programPosition(profile.programStart, today);
  const reasons: string[] = [];
  let type = plannedType;
  let level = pos.phase.baseLevel + (coach.levelOffset[plannedType] ?? 0);
  if (coach.levelOffset[plannedType]) {
    reasons.push(
      coach.levelOffset[plannedType] > 0
        ? `Niveau +${coach.levelOffset[plannedType]}, weil dir diese Einheit zuletzt zu leicht war.`
        : `Niveau ${coach.levelOffset[plannedType]}, aufgrund deiner Rückmeldungen (zu anstrengend oder Schmerzen).`,
    );
  }
  let stop = false;
  let emergency = false;
  const messages: string[] = [];

  if (checkIn) {
    const a = assessCheckIn(checkIn);
    stop = a.stop;
    emergency = a.emergency;
    messages.push(...a.messages);
    if (a.recoveryOnly) {
      type = 'recovery';
      level = 1;
      reasons.push('Heute nur Regeneration, weil die Knieschmerzen sehr hoch sind.');
    }
    if (!a.recoveryOnly) {
      if (checkIn.energy <= 2 || checkIn.sleep <= 2) {
        level -= 1;
        reasons.push(
          checkIn.sleep <= 2 && checkIn.energy <= 2
            ? 'Leichtere Variante, weil Schlaf und Energie heute tief sind.'
            : checkIn.sleep <= 2
              ? 'Leichtere Variante, weil du schlecht geschlafen hast.'
              : 'Leichtere Variante, weil dein Energielevel heute tief ist.',
        );
      }
      if (checkIn.soreness >= 3 && type === 'strength') {
        type = 'mobility';
        reasons.push('Mobilität statt Kraft, weil du starken Muskelkater hast – die Muskeln brauchen Erholung.');
      } else if (checkIn.soreness === 2) {
        level -= 1;
        reasons.push('Etwas weniger Umfang wegen deutlichem Muskelkater.');
      }
      if (a.holdProgression && level > pos.phase.baseLevel) {
        level = pos.phase.baseLevel;
        reasons.push('Keine Steigerung heute (Schmerzen oder neue Beschwerden).');
      }
    }
  }
  if (isConservative(profile) && level > 2) {
    level = 2;
    reasons.push('Konservativer Modus wegen ungeklärter nächtlicher Knieschmerzen.');
  }
  return { type, level: clamp(level, 1, 5), reasons, stop, emergency, messages };
}

export interface FeedbackInput {
  session: SessionLog;
  history: SessionLog[]; // ohne die aktuelle Einheit
  checkIns: CheckIn[];
  today: string;
  profile: SafetyProfile & Pick<Profile, 'equipment'>;
}

export interface FeedbackResult {
  coach: CoachState;
  adaptations: Adaptation[];
}

/** Wertet die Rückmeldung nach dem Training aus und passt den Coach-Zustand an */
export function applyFeedback(state: CoachState, input: FeedbackInput): FeedbackResult {
  const { session, history, checkIns, today, profile } = input;
  const coach: CoachState = structuredClone(state);
  const adaptations: Adaptation[] = [];
  const type = session.type;
  const label = SESSION_LABEL[type];
  const add = (change: string, reason: string, scope: Adaptation['scope'] = type, exerciseId?: string) =>
    adaptations.push({ id: uid(), date: today, createdAt: new Date().toISOString(), scope, exerciseId, change, reason });

  // 1) Schmerzen bei einzelnen Übungen → Übung 14 Tage pausieren, Ersatz merken
  for (const log of session.exercises.filter((e) => e.pain)) {
    const until = addDays(today, 14);
    coach.avoid[log.exerciseId] = until;
    const name = EXERCISE_BY_ID[log.exerciseId]?.name ?? log.exerciseId;
    add(`«${name}» wird bis ${until} nicht eingeplant.`, 'Du hast bei dieser Übung Schmerzen gemeldet.', 'exercise', log.exerciseId);
  }
  // Ersetzungen aus dem Training übernehmen
  for (const log of session.exercises.filter((e) => e.replacedFrom)) {
    coach.replacements[log.replacedFrom!] = log.exerciseId;
    const a = EXERCISE_BY_ID[log.replacedFrom!]?.name;
    const b = EXERCISE_BY_ID[log.exerciseId]?.name;
    if (a && b) add(`«${b}» ersetzt künftig «${a}».`, 'Du hast die Übung im Training ersetzt.', 'exercise', log.exerciseId);
  }

  const before = coach.levelOffset[type] ?? 0;

  // 2) Schmerzen während/nach dem Training → reduzieren
  if (session.painDuring || session.painAfter) {
    coach.levelOffset[type] = clamp(before - 1, -2, 2);
    add(
      coach.levelOffset[type] !== before ? `${label}: Niveau gesenkt.` : `${label}: Niveau bleibt auf dem Minimum.`,
      session.painDuring
        ? 'Schmerzen während des Trainings – die Belastung wird reduziert. Trainiere nie in den Schmerz hinein.'
        : 'Schmerzen nach dem Training – die Belastung wird reduziert.',
    );
    return { coach, adaptations };
  }

  // 3) Zu anstrengend → reduzieren
  if (session.feedback === 'tooHard') {
    coach.levelOffset[type] = clamp(before - 1, -2, 2);
    if (coach.levelOffset[type] !== before) add(`${label}: Niveau gesenkt.`, 'Die Einheit war zu anstrengend.');
    return { coach, adaptations };
  }

  // 4) Zu leicht → nach zwei Rückmeldungen in Folge steigern (wenn erlaubt)
  if (session.feedback === 'tooEasy') {
    const prevSame = history
      .filter((s) => s.type === type && s.status === 'completed' && s.feedback)
      .sort((a, b) => (b.finishedAt ?? b.startedAt).localeCompare(a.finishedAt ?? a.startedAt))[0];
    const allowed = progressionAllowed(checkIns, history, today);
    if (!allowed.ok) {
      add(`${label}: keine Steigerung.`, `Obwohl die Einheit leicht war: ${allowed.reason}. Sicherheit geht vor.`);
    } else if (isConservative(profile) && before >= 0) {
      add(`${label}: keine Steigerung.`, 'Konservativer Modus, bis die nächtlichen Knieschmerzen ärztlich abgeklärt sind.');
    } else if (prevSame?.feedback === 'tooEasy') {
      coach.levelOffset[type] = clamp(before + 1, -2, 2);
      if (coach.levelOffset[type] !== before) {
        add(`${label}: Niveau erhöht (mehr Wiederholungen bzw. längere Dauer).`, 'Zweimal in Folge als zu leicht bewertet, Schmerzen stabil.');
      }
      if (profile.equipment.bottles && !profile.equipment.dumbbells && type === 'strength') {
        add('Tipp: Grössere Wasserflaschen verwenden (z. B. 1,5 l statt 1 l).', 'Steigerung des Trainingsgewichts ohne neue Geräte.', 'strength');
      }
    } else {
      add(`${label}: Steigerung vorgemerkt.`, 'Wenn die nächste Einheit ebenfalls zu leicht ist, wird das Niveau erhöht.');
    }
  }
  return { coach, adaptations };
}

/** Kurze, persönliche Empfehlung für das Dashboard */
export function recommendation(opts: {
  completedThisWeek: number;
  plannedThisWeek: number;
  lastCheckIn?: CheckIn;
  conservative: boolean;
  weekday: number;
}): string {
  const { completedThisWeek, plannedThisWeek, lastCheckIn, conservative, weekday } = opts;
  if (lastCheckIn && lastCheckIn.kneePain >= 6) {
    return 'Dein Knie braucht heute Schonung. Sanfte Bewegung wie lockeres Gehen oder Fersengleiten hilft oft mehr als völlige Ruhe – höre auf deinen Körper.';
  }
  if (weekday >= 5) {
    return 'Wochenende: Regeneration oder ein Spaziergang von 20–30 Minuten. Regelmässiges Gehen unterstützt Knochen und Kondition.';
  }
  if (conservative) {
    return 'Dein Training bleibt konservativ, bis die nächtlichen Knieschmerzen ärztlich abgeklärt sind. Kräftige Oberschenkel und Hüfte entlasten das Knie langfristig.';
  }
  if (completedThisWeek === 0) return 'Ein guter Start: 10 Minuten heute zählen mehr als eine perfekte Einheit irgendwann.';
  if (completedThisWeek >= plannedThisWeek) return 'Du hast alle geplanten Einheiten dieser Woche geschafft. Stark!';
  return `Du hast diese Woche schon ${completedThisWeek} von ${plannedThisWeek} Einheiten gemacht. Bleib dran – Regelmässigkeit ist der wichtigste Faktor.`;
}
