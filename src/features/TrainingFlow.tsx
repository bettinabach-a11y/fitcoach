import { AlertOctagon, CheckCircle2, Phone, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { planForToday } from '../domain/coach';
import { isoDate, uid } from '../domain/dates';
import { getExercise } from '../domain/exercises';
import { planWorkout, type ExerciseStep } from '../domain/planner';
import { programPosition } from '../domain/program';
import { SESSION_LABEL, type Adaptation, type CheckIn, type Feedback, type Profile, type SessionLog, type SessionType, type Slot } from '../domain/types';
import { db } from '../data/db';
import { getCoach, latestCheckIn, saveCheckIn, saveSession } from '../data/repo';
import { Player, type PlayerResult } from '../player/Player';
import { Button, Card, cx, Notice, Toggle } from '../ui/kit';
import { CheckInForm } from './CheckInForm';
import { ExerciseFigure } from '../figures/Figure';
import type { CoachState } from '../domain/types';

export interface TrainingTarget {
  slot: Slot;
  type: SessionType;
  minutes: number;
}

type Stage = 'loading' | 'checkin' | 'stop' | 'preview' | 'player' | 'feedback' | 'summary';

export function TrainingFlow({ target, profile, onClose }: { target: TrainingTarget; profile: Profile; onClose: () => void }) {
  const today = isoDate();
  const [stage, setStage] = useState<Stage>('loading');
  const [checkIn, setCheckIn] = useState<CheckIn | undefined>();
  const [coach, setCoach] = useState<CoachState | null>(null);
  const [result, setResult] = useState<PlayerResult | null>(null);
  const [startedAt] = useState(new Date().toISOString());
  const [sessionId] = useState(uid());
  const [adaptations, setAdaptations] = useState<Adaptation[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [c, co] = await Promise.all([latestCheckIn(today), getCoach()]);
        setCoach(co);
        setCheckIn(c);
        setStage('checkin');
      } catch (e) {
        setError('Daten konnten nicht geladen werden.');
        console.error(e);
      }
    })();
  }, [today]);

  const dayPlan = useMemo(
    () => (coach ? planForToday(profile, coach, target.type, today, checkIn) : null),
    [coach, profile, target.type, today, checkIn],
  );

  const ctx = useMemo(
    () => ({ profile, todayPain: checkIn?.kneePain, avoid: coach?.avoid, today }),
    [profile, checkIn, coach, today],
  );

  const workout = useMemo(() => {
    if (!dayPlan || !coach) return null;
    const pos = programPosition(profile.programStart, today);
    return planWorkout({ type: dayPlan.type, minutes: target.minutes, level: dayPlan.level, ctx, week: Math.max(1, pos.week), replacements: coach.replacements });
  }, [dayPlan, coach, profile, today, target.minutes, ctx]);

  const submitCheckIn = async (draft: Omit<CheckIn, 'id' | 'createdAt' | 'date'>) => {
    const saved = await saveCheckIn({ ...draft, date: today });
    setCheckIn(saved);
    const plan = coach ? planForToday(profile, coach, target.type, today, saved) : null;
    setStage(plan?.stop ? 'stop' : 'preview');
  };

  const finishPlayer = (r: PlayerResult) => {
    setResult(r);
    setStage('feedback');
  };

  const saveFeedback = async (fb: { feedback?: Feedback; painDuring: boolean; painAfter: boolean; note: string }) => {
    if (!result || !workout || !dayPlan) return;
    const session: SessionLog = {
      id: sessionId,
      date: today,
      slot: target.slot,
      type: workout.type,
      plannedMinutes: target.minutes,
      startedAt,
      finishedAt: new Date().toISOString(),
      durationSec: result.durationSec,
      status: result.status,
      abortReason: result.abortReason,
      checkInId: checkIn?.id,
      level: workout.level,
      exercises: result.logs,
      feedback: fb.feedback,
      painDuring: fb.painDuring || result.painDuring,
      painAfter: fb.painAfter,
      note: fb.note || undefined,
    };
    try {
      await saveSession(session, profile);
      const ads = await db.adaptations.where('date').equals(today).toArray();
      const recent = ads.filter((a) => a.createdAt >= session.finishedAt!.slice(0, 19));
      setAdaptations(recent.length ? recent : ads.filter((a) => a.createdAt >= startedAt));
      setStage('summary');
    } catch (e) {
      console.error(e);
      setError('Das Training konnte nicht gespeichert werden. Bitte versuche es erneut.');
    }
  };

  if (stage === 'player' && workout) {
    return <Player workout={workout} profile={profile} ctx={ctx} onFinish={finishPlayer} />;
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-beige-50 pt-safe">
      <div className="mx-auto max-w-xl px-4 pb-10">
        <div className="flex items-center justify-between py-3">
          <div>
            <div className="text-sm text-ink-soft">{target.minutes} Minuten</div>
            <h1 className="text-xl font-semibold">{SESSION_LABEL[workout?.type ?? target.type]}</h1>
          </div>
          {stage !== 'feedback' && (
            <button className="rounded-full p-2 text-ink-soft hover:bg-beige-100" onClick={onClose} aria-label="Schliessen">
              <X size={26} />
            </button>
          )}
        </div>

        {error && <Notice tone="alert">{error}</Notice>}

        {stage === 'checkin' && (
          <>
            <p className="mb-5 text-ink-soft">Kurzer Check-in vor dem Training – damit die Einheit zu deinem heutigen Befinden passt.</p>
            {checkIn && (
              <Card className="mb-6">
                <p className="font-medium">Du hast heute bereits einen Check-in gemacht (Knie {checkIn.kneePain}/10).</p>
                <Button className="mt-3 w-full" onClick={() => setStage(dayPlan?.stop ? 'stop' : 'preview')}>
                  Diesen Check-in verwenden
                </Button>
                <p className="mt-3 text-center text-sm text-ink-soft">oder unten neu ausfüllen</p>
              </Card>
            )}
            <CheckInForm profile={profile} initial={checkIn} onSubmit={submitCheckIn} />
          </>
        )}

        {stage === 'stop' && dayPlan && (
          <div className="space-y-4">
            <Notice tone="alert" icon={<AlertOctagon size={24} />}>
              {dayPlan.messages.map((m) => (
                <p key={m} className="mb-2 last:mb-0">
                  {m}
                </p>
              ))}
            </Notice>
            {dayPlan.emergency && (
              <a href="tel:144" className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-alert-600 text-lg font-semibold text-white">
                <Phone size={22} /> Notruf 144 anrufen
              </a>
            )}
            <p className="text-sm text-ink-soft">Die App stellt keine Diagnose. Sie ersetzt keine ärztliche Beurteilung.</p>
            <Button variant="secondary" className="w-full" onClick={onClose}>
              Zurück zur Übersicht
            </Button>
          </div>
        )}

        {stage === 'preview' && workout && dayPlan && (
          <div className="space-y-4">
            {dayPlan.messages.length > 0 && (
              <Notice tone="warn">
                {dayPlan.messages.map((m) => (
                  <p key={m} className="mb-1 last:mb-0">
                    {m}
                  </p>
                ))}
              </Notice>
            )}
            {(dayPlan.reasons.length > 0 || workout.notes.length > 0) && (
              <Card>
                <h2 className="mb-2 flex items-center gap-2 font-semibold">
                  <Sparkles size={18} className="text-sage-600" /> Heute angepasst
                </h2>
                <ul className="list-disc space-y-1 pl-5 text-ink-soft">
                  {[...dayPlan.reasons, ...workout.notes].map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </Card>
            )}
            <Card>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="font-semibold">Ablauf</h2>
                <span className="text-sm text-ink-soft">
                  ca. {Math.round(workout.totalSec / 60)} Min. · Niveau {workout.level}/5
                </span>
              </div>
              <ol className="divide-y divide-beige-200">
                {groupBlocks(workout.steps).map((b, i) => {
                  const e = getExercise(b.id);
                  return (
                    <li key={i} className="flex items-center gap-3 py-2">
                      <div className="h-12 w-16 shrink-0 rounded-lg bg-beige-50">
                        <ExerciseFigure anim={e.anim} playing={false} className="h-full w-full" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{e.name}</div>
                        <div className="text-sm text-ink-soft">
                          {b.phase === 'warmup' ? 'Aufwärmen · ' : b.phase === 'cooldown' ? 'Abschluss · ' : ''}
                          {b.sets > 1 ? `${b.sets} Sätze · ` : ''}
                          {b.reps ? `${b.reps}×` : `${b.seconds} s`}
                          {e.perSide ? ' pro Seite' : ''}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </Card>
            <Button size="lg" className="sticky bottom-4 w-full shadow-lg" onClick={() => setStage('player')}>
              Los geht's
            </Button>
          </div>
        )}

        {stage === 'feedback' && result && <FeedbackForm result={result} onSave={saveFeedback} />}

        {stage === 'summary' && result && (
          <div className="space-y-4 text-center">
            <CheckCircle2 size={56} className="mx-auto text-sage-600" />
            <h2 className="text-2xl font-semibold">{result.status === 'completed' ? 'Training abgeschlossen' : 'Training gespeichert'}</h2>
            <p className="text-ink-soft">
              {Math.round(result.durationSec / 60)} Min. · {result.logs.filter((l) => l.completed).length} von {result.logs.length} Übungen erledigt
            </p>
            {adaptations.length > 0 && (
              <Card className="text-left">
                <h3 className="mb-2 flex items-center gap-2 font-semibold">
                  <Sparkles size={18} className="text-sage-600" /> Dein Coach passt an
                </h3>
                <ul className="space-y-2">
                  {adaptations.map((a) => (
                    <li key={a.id}>
                      <div className="font-medium">{a.change}</div>
                      <div className="text-sm text-ink-soft">Warum: {a.reason}</div>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            <Button size="lg" className="w-full" onClick={onClose}>
              Fertig
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function groupBlocks(steps: import('../domain/planner').Step[]) {
  const out: { id: string; phase: string; sets: number; reps: number | null; seconds: number }[] = [];
  for (const s of steps) {
    if (s.kind !== 'exercise') continue;
    const e = s as ExerciseStep;
    const existing = out.find((o) => o.id === e.exerciseId && o.phase === e.phase);
    if (existing) {
      existing.sets = Math.max(existing.sets, e.sets);
      continue;
    }
    out.push({ id: e.exerciseId, phase: e.phase, sets: e.sets, reps: e.reps, seconds: e.seconds });
  }
  return out;
}

function FeedbackForm({ result, onSave }: { result: PlayerResult; onSave: (f: { feedback?: Feedback; painDuring: boolean; painAfter: boolean; note: string }) => void }) {
  const [feedback, setFeedback] = useState<Feedback | undefined>();
  const [painDuring, setPainDuring] = useState(result.painDuring);
  const [painAfter, setPainAfter] = useState(false);
  const [busy, setBusy] = useState(false);
  const opts: [Feedback, string, string][] = [
    ['tooEasy', 'Zu leicht', 'Ich hätte mehr geschafft'],
    ['justRight', 'Genau richtig', 'Gefordert, aber gut machbar'],
    ['tooHard', 'Zu anstrengend', 'Das war zu viel'],
  ];
  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-semibold">{result.status === 'completed' ? 'Geschafft!' : 'Training beendet'}</h2>
      <p className="text-ink-soft">Wie war die Einheit für dich? Deine Rückmeldung bestimmt die nächsten Trainings.</p>
      <div className="grid gap-2">
        {opts.map(([v, l, d]) => (
          <button
            key={v}
            onClick={() => setFeedback(v)}
            className={cx('rounded-2xl p-4 text-left ring-1 transition-colors', feedback === v ? 'bg-sage-600 text-white ring-transparent' : 'bg-white ring-beige-300 hover:bg-sage-50')}
            aria-pressed={feedback === v}
          >
            <div className="text-lg font-semibold">{l}</div>
            <div className={cx('text-sm', feedback === v ? 'text-sage-50' : 'text-ink-soft')}>{d}</div>
          </button>
        ))}
      </div>
      <Card className="py-1">
        <Toggle checked={painDuring} onChange={setPainDuring} label="Schmerzen während des Trainings" />
        <Toggle checked={painAfter} onChange={setPainAfter} label="Schmerzen nach dem Training" description="Kannst du auch später auf der Startseite melden." />
      </Card>
      {(painDuring || painAfter) && (
        <Notice tone="warn">Danke für die Rückmeldung. Die Belastung wird reduziert. Bei anhaltenden oder zunehmenden Schmerzen bitte ärztlich abklären lassen.</Notice>
      )}
      <Button
        size="lg"
        className="w-full"
        disabled={busy || (!feedback && result.status === 'completed')}
        onClick={() => {
          setBusy(true);
          onSave({ feedback, painDuring, painAfter, note: '' });
        }}
      >
        Speichern
      </Button>
    </div>
  );
}
