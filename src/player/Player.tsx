import { ChevronLeft, ChevronRight, Info, Pause, Play, Repeat2, SkipForward, Volume2, VolumeX, X, AlertTriangle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExerciseFigure } from '../figures/Figure';
import { getExercise } from '../domain/exercises';
import { findAlternative, replaceInSteps, type ExerciseStep, type PlannedWorkout, type Step } from '../domain/planner';
import { checkExercise, type SafetyContext } from '../domain/safety';
import type { Exercise, ExerciseLog, Profile } from '../domain/types';
import { Button, cx, ProgressBar, Sheet } from '../ui/kit';
import { ExerciseInfo } from '../features/ExerciseInfo';
import { cue, ScreenWake, speak, stopSpeech, unlockAudio } from './media';

export interface PlayerResult {
  logs: ExerciseLog[];
  durationSec: number;
  status: 'completed' | 'aborted';
  abortReason?: string;
  painDuring: boolean;
}

interface Props {
  workout: PlannedWorkout;
  profile: Profile;
  ctx: SafetyContext;
  onFinish: (r: PlayerResult) => void;
}

const LEAD_IN = 5;

const fmt = (s: number) => {
  const v = Math.max(0, Math.ceil(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
};

const sideLabel = (s: ExerciseStep['side']) => (s === 'right' ? 'Rechte Seite' : s === 'left' ? 'Linke Seite' : null);

export function Player({ workout, profile, ctx, onFinish }: Props) {
  const [steps, setSteps] = useState<Step[]>(workout.steps);
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [leadIn, setLeadIn] = useState(LEAD_IN);
  const [elapsed, setElapsed] = useState(0);
  const [voiceOn, setVoiceOn] = useState(profile.voice);
  const [showInfo, setShowInfo] = useState(false);
  const [sheet, setSheet] = useState<null | 'pain' | 'replace' | 'quit'>(null);
  const [extra, setExtra] = useState(0); // Pausenverlängerung

  const logs = useRef(new Map<string, ExerciseLog>());
  const activeSec = useRef(0);
  const painDuring = useRef(false);
  const lastRep = useRef(0);
  const announced = useRef(-1);
  const halfAnnounced = useRef(-1);
  const lastTick = useRef(-1);
  const wake = useRef(new ScreenWake());
  const finished = useRef(false);

  const step = steps[index];
  const ex: Exercise | null = step?.kind === 'exercise' ? getExercise(step.exerciseId) : null;
  const nextExStep = useMemo(() => steps.slice(index + 1).find((s): s is ExerciseStep => s.kind === 'exercise') ?? null, [steps, index]);
  const exerciseSteps = steps.filter((s) => s.kind === 'exercise');
  const exPos = steps.slice(0, index + 1).filter((s) => s.kind === 'exercise').length;
  const totalSec = steps.reduce((s, x) => s + x.seconds, 0);
  const doneSec = steps.slice(0, index).reduce((s, x) => s + x.seconds, 0) + Math.min(elapsed, step?.seconds ?? 0);
  const stepDuration = (step?.seconds ?? 0) + (step?.kind === 'rest' ? extra : 0);
  const remaining = stepDuration - elapsed;

  const say = useCallback(
    (t: string, interrupt = true) => {
      if (voiceOn) speak(t, { interrupt });
    },
    [voiceOn],
  );
  const sound = useCallback((f: () => void) => profile.sounds && f(), [profile.sounds]);

  const log = (id: string): ExerciseLog => {
    let l = logs.current.get(id);
    if (!l) {
      l = { exerciseId: id, completed: false, skipped: false };
      logs.current.set(id, l);
    }
    return l;
  };

  const recordExercise = (s: ExerciseStep, fraction: number) => {
    const l = log(s.exerciseId);
    const e = getExercise(s.exerciseId);
    if (fraction >= 0.5) {
      l.completed = true;
      l.skipped = false;
      l.sets = Math.max(l.sets ?? 0, s.set);
      if (s.reps) l.reps = (l.reps ?? 0) + Math.round(s.reps * Math.min(1, fraction));
      l.seconds = (l.seconds ?? 0) + Math.round(s.seconds * Math.min(1, fraction));
      if (e.equipment.includes('dumbbells')) l.weightKg = profile.dumbbellKg;
      else if (e.equipment.includes('bottles')) l.weightKg = profile.bottleKg;
    } else if (!l.completed) {
      l.skipped = true;
    }
  };

  const finish = useCallback(
    (status: 'completed' | 'aborted', abortReason?: string) => {
      if (finished.current) return;
      finished.current = true;
      stopSpeech();
      void wake.current.stop();
      onFinish({ logs: [...logs.current.values()], durationSec: Math.round(activeSec.current), status, abortReason, painDuring: painDuring.current });
    },
    [onFinish],
  );

  const goTo = useCallback(
    (i: number) => {
      setExtra(0);
      setElapsed(0);
      lastRep.current = 0;
      lastTick.current = -1;
      if (i >= steps.length) {
        sound(cue.done);
        say('Geschafft! Sehr gut gemacht.');
        finish('completed');
        return;
      }
      setIndex(i);
    },
    [steps.length, finish, say, sound],
  );

  /* ---------- Ansagen beim Schrittwechsel ---------- */
  useEffect(() => {
    if (!started || !step || announced.current === index) return;
    announced.current = index;
    if (step.kind === 'exercise') {
      const e = getExercise(step.exerciseId);
      sound(cue.go);
      const side = step.side === 'right' ? 'Rechte Seite. ' : step.side === 'left' ? 'Linke Seite. ' : '';
      const dose = step.reps ? `${step.reps} Wiederholungen.` : `${step.seconds} Sekunden.`;
      say(`${e.name}. ${side}${dose}`);
    } else if (step.kind === 'switch') {
      say('Seitenwechsel.');
    } else if (step.kind === 'rest') {
      const n = nextExStep ? getExercise(nextExStep.exerciseId).name : null;
      say(n ? `${step.label}. Als Nächstes: ${n}.` : `${step.label}.`);
    }
  }, [index, started, step, nextExStep, say, sound]);

  /* ---------- Taktgeber ---------- */
  useEffect(() => {
    if (!started || paused || sheet) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      if (leadIn > 0) {
        setLeadIn((v) => {
          const nv = v - dt;
          const whole = Math.ceil(nv);
          if (whole !== Math.ceil(v) && whole > 0 && whole <= 3) sound(cue.tick);
          return nv <= 0 ? 0 : nv;
        });
        return;
      }
      activeSec.current += dt;
      setElapsed((el) => el + dt);
    }, 100);
    return () => window.clearInterval(id);
  }, [started, paused, sheet, leadIn, sound]);

  /* ---------- Ereignisse innerhalb eines Schritts ---------- */
  useEffect(() => {
    if (!started || !step || leadIn > 0) return;
    const rem = stepDuration - elapsed;
    // Wiederholungen zählen
    if (step.kind === 'exercise' && step.reps) {
      const rep = Math.min(step.reps, Math.floor(elapsed / step.period) + 1);
      if (rep !== lastRep.current) {
        lastRep.current = rep;
        if (rep > 1) sound(cue.rep);
        if (profile.voiceCount && voiceOn && rep > 1) speak(String(rep), { interrupt: false });
      }
    }
    // Halbzeit bei längeren Zeitübungen
    if (step.kind === 'exercise' && !step.reps && step.seconds >= 30 && elapsed >= step.seconds / 2 && halfAnnounced.current !== index) {
      halfAnnounced.current = index;
      say('Halbzeit.', false);
    }
    // Letzte 3 Sekunden
    const whole = Math.ceil(rem);
    if (whole <= 3 && whole > 0 && whole !== lastTick.current) {
      lastTick.current = whole;
      sound(cue.tick);
    }
    if (rem <= 0) {
      if (step.kind === 'exercise') {
        recordExercise(step, 1);
        sound(cue.done);
      }
      goTo(index + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, leadIn]);

  useEffect(() => () => {
    stopSpeech();
    void wake.current.stop();
  }, []);

  /* ---------- Aktionen ---------- */
  const start = () => {
    unlockAudio();
    void wake.current.start();
    setStarted(true);
    const first = steps.find((s): s is ExerciseStep => s.kind === 'exercise');
    if (voiceOn && first) speak(`Los geht's in ${LEAD_IN} Sekunden. Zuerst: ${getExercise(first.exerciseId).name}.`, { interrupt: true });
  };

  const togglePause = () => {
    unlockAudio();
    setPaused((p) => {
      if (!p) stopSpeech();
      return !p;
    });
  };

  const blockEnd = (i: number): number => {
    // Ende des aktuellen Übungsblocks (inkl. Seitenwechsel + andere Seite)
    const s = steps[i];
    if (s?.kind !== 'exercise') return i;
    let j = i;
    if (steps[j + 1]?.kind === 'switch' && steps[j + 2]?.kind === 'exercise' && (steps[j + 2] as ExerciseStep).exerciseId === s.exerciseId) j += 2;
    return j;
  };

  const next = () => {
    if (step?.kind === 'exercise') recordExercise(step, elapsed / step.seconds);
    goTo(index + 1);
  };

  const prev = () => {
    for (let i = index - 1; i >= 0; i--) {
      if (steps[i].kind === 'exercise') {
        announced.current = -1;
        goTo(i);
        return;
      }
    }
    goTo(index); // gleiche Übung neu starten
    announced.current = -1;
  };

  const skip = () => {
    if (step?.kind !== 'exercise') return next();
    const l = log(step.exerciseId);
    if (!l.completed) l.skipped = true;
    say('Übung übersprungen.');
    goTo(blockEnd(index) + 1);
  };

  const blockStart = (i: number): number => {
    const s = steps[i];
    if (s?.kind === 'exercise' && s.side === 'left' && steps[i - 1]?.kind === 'switch') return i - 2;
    return i;
  };

  const doReplace = (alt: Exercise) => {
    if (step?.kind !== 'exercise') return;
    const from = blockStart(index);
    const oldId = step.exerciseId;
    const ns = replaceInSteps(steps, from, oldId, alt, workout.level);
    setSteps(ns);
    const l = log(alt.id);
    l.replacedFrom = oldId;
    const old = log(oldId);
    if (!old.completed) old.skipped = true;
    setSheet(null);
    announced.current = -1;
    setElapsed(0);
    lastRep.current = 0;
    setIndex(from);
    setPaused(false);
  };

  const alternatives = useMemo(() => {
    if (!ex) return [] as Exercise[];
    const used = [ex.id];
    const out: Exercise[] = [];
    for (let k = 0; k < 3; k++) {
      const a = findAlternative(ex, ctx, used);
      if (!a) break;
      out.push(a);
      used.push(a.id);
    }
    return out;
  }, [ex, ctx]);

  const painAlternatives = useMemo(() => (ex ? alternatives.filter((a) => a.kneeLoad <= ex.kneeLoad && checkExercise(a, ctx).ok) : []), [alternatives, ex, ctx]);

  const reportPain = () => {
    if (step?.kind === 'exercise') {
      const l = log(step.exerciseId);
      l.pain = true;
    }
    painDuring.current = true;
    stopSpeech();
    setSheet('pain');
  };

  /* ---------- Darstellung ---------- */
  if (!step) return null;
  const figureEx = ex ?? (nextExStep ? getExercise(nextExStep.exerciseId) : null);
  const figureStep = step.kind === 'exercise' ? step : nextExStep;
  const isRest = step.kind !== 'exercise';
  const currentRep = step.kind === 'exercise' && step.reps ? Math.min(step.reps, Math.floor(elapsed / step.period) + 1) : null;

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-beige-50 pt-safe">
      {/* Kopfzeile */}
      <div className="flex items-center gap-3 px-4 py-3">
        <button className="rounded-full p-2 text-ink-soft hover:bg-beige-100" aria-label="Training beenden" onClick={() => { setPaused(true); setSheet('quit'); }}>
          <X size={26} />
        </button>
        <div className="flex-1">
          <div className="mb-1 flex justify-between text-sm text-ink-soft">
            <span>
              Übung {Math.max(1, exPos)} von {exerciseSteps.length}
            </span>
            <span className="tabular-nums">noch {fmt(totalSec - doneSec)}</span>
          </div>
          <ProgressBar value={doneSec / totalSec} label="Trainingsfortschritt" />
        </div>
        <button className="rounded-full p-2 text-ink-soft hover:bg-beige-100" aria-label={voiceOn ? 'Sprachausgabe aus' : 'Sprachausgabe ein'} onClick={() => { setVoiceOn((v) => !v); stopSpeech(); }}>
          {voiceOn ? <Volume2 size={24} /> : <VolumeX size={24} />}
        </button>
      </div>

      <div className="flex flex-1 flex-col overflow-y-auto lg:flex-row lg:gap-6 lg:px-6">
        {/* Figur + Status */}
        <div className="flex flex-col px-4 lg:w-1/2">
          <div className={cx('relative mx-auto aspect-[4/3] w-full max-w-xl rounded-3xl bg-white ring-1 ring-beige-200', isRest && 'opacity-80')} style={{ maxHeight: '38dvh' }}>
            {figureEx && figureStep && (
              <ExerciseFigure
                anim={figureEx.anim}
                period={figureStep.period}
                playing={started && !paused && !sheet}
                mirrored={figureStep.side === 'left'}
              />
            )}
            {isRest && (
              <span className="absolute left-3 top-3 rounded-full bg-beige-100 px-3 py-1 text-sm font-medium text-ink-soft">Vorschau</span>
            )}
            {step.kind === 'exercise' && sideLabel(step.side) && (
              <span className="absolute left-3 top-3 rounded-full bg-sage-100 px-3 py-1 text-sm font-semibold text-sage-800">{sideLabel(step.side)}</span>
            )}
          </div>

          <div className="mt-4 text-center">
            {!started ? (
              <>
                <h1 className="text-2xl font-semibold">Bereit?</h1>
                <p className="mt-1 text-ink-soft">
                  {exerciseSteps.length} Übungsschritte · ca. {Math.round(totalSec / 60)} Minuten
                </p>
              </>
            ) : leadIn > 0 ? (
              <>
                {ex && <h1 className="text-2xl font-semibold">{ex.name}</h1>}
                <p className="text-ink-soft">Gleich geht's los – Ausgangsposition einnehmen</p>
                <div className="text-7xl font-semibold tabular-nums text-sage-700">{Math.ceil(leadIn)}</div>
              </>
            ) : step.kind === 'exercise' && ex ? (
              <>
                <h1 className="text-2xl font-semibold leading-tight">{ex.name}</h1>
                <p className="mt-1 text-ink-soft">
                  {step.phase === 'warmup' ? 'Aufwärmen' : step.phase === 'cooldown' ? 'Abschluss' : `Satz ${step.set} von ${step.sets}`}
                </p>
                {currentRep ? (
                  <div className="mt-2">
                    <div className="text-6xl font-semibold tabular-nums text-sage-700">
                      {currentRep}
                      <span className="text-3xl text-ink-faint"> / {step.reps}</span>
                    </div>
                    <div className="text-sm text-ink-soft">Wiederholungen · noch {fmt(remaining)}</div>
                  </div>
                ) : (
                  <div className="mt-2 text-6xl font-semibold tabular-nums text-sage-700">{fmt(remaining)}</div>
                )}
              </>
            ) : step.kind === 'switch' ? (
              <>
                <h1 className="text-2xl font-semibold">Seitenwechsel</h1>
                <div className="mt-2 text-6xl font-semibold tabular-nums text-sage-700">{fmt(remaining)}</div>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-semibold">{step.kind === 'rest' ? step.label : ''}</h1>
                <div className="mt-2 text-6xl font-semibold tabular-nums text-sage-700">{fmt(remaining)}</div>
                {nextExStep && (
                  <p className="mt-2 text-ink-soft">
                    Als Nächstes: <span className="font-medium text-ink">{getExercise(nextExStep.exerciseId).name}</span>
                    {nextExStep.reps ? ` · ${nextExStep.reps}×` : ` · ${nextExStep.seconds} s`}
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        {/* Anleitung */}
        <div className="px-4 pb-4 lg:w-1/2 lg:pt-0">
          {figureEx && (
            <div className="mx-auto mt-4 max-w-xl lg:mt-0">
              <button className="flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3 text-left ring-1 ring-beige-200 lg:hidden" onClick={() => setShowInfo((v) => !v)} aria-expanded={showInfo}>
                <span className="flex items-center gap-2 font-medium">
                  <Info size={20} className="text-sage-600" /> Anleitung & Hinweise
                </span>
                <ChevronRight size={20} className={cx('transition-transform', showInfo && 'rotate-90')} />
              </button>
              <div className={cx('mt-3 lg:block', showInfo ? 'block' : 'hidden')}>
                <ExerciseInfo ex={figureEx} step={figureStep ?? undefined} compact />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bedienung */}
      <div className="border-t border-beige-200 bg-white px-4 pt-3 pb-safe">
        {!started ? (
          <Button size="lg" className="mb-2 w-full" onClick={start}>
            <Play size={24} /> Training starten
          </Button>
        ) : (
          <div className="mx-auto max-w-xl">
            <div className="flex items-center justify-between gap-3">
              <button className="flex h-14 w-14 items-center justify-center rounded-full bg-beige-100 text-ink hover:bg-beige-200" onClick={prev} aria-label="Vorherige Übung">
                <ChevronLeft size={28} />
              </button>
              <button
                className="flex h-20 w-20 items-center justify-center rounded-full bg-sage-600 text-white shadow-md hover:bg-sage-700"
                onClick={togglePause}
                aria-label={paused ? 'Fortsetzen' : 'Pause'}
              >
                {paused ? <Play size={36} /> : <Pause size={36} />}
              </button>
              <button className="flex h-14 w-14 items-center justify-center rounded-full bg-beige-100 text-ink hover:bg-beige-200" onClick={next} aria-label="Nächster Schritt">
                <ChevronRight size={28} />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 pb-2">
              {isRest ? (
                <>
                  <Button variant="soft" size="sm" onClick={() => setExtra((e) => e + 15)}>
                    +15 s Pause
                  </Button>
                  <Button variant="soft" size="sm" onClick={next}>
                    <SkipForward size={18} /> Pause beenden
                  </Button>
                  <span />
                </>
              ) : (
                <>
                  <Button variant="soft" size="sm" onClick={() => { setPaused(true); setSheet('replace'); }} disabled={!alternatives.length}>
                    <Repeat2 size={18} /> Ersetzen
                  </Button>
                  <Button variant="soft" size="sm" onClick={skip}>
                    <SkipForward size={18} /> Überspringen
                  </Button>
                  <Button variant="danger" size="sm" onClick={reportPain}>
                    <AlertTriangle size={18} /> Schmerz
                  </Button>
                </>
              )}
            </div>
            {paused && <p className="pb-2 text-center text-sm text-ink-soft">Pausiert – tippe auf ▶, um fortzufahren.</p>}
          </div>
        )}
      </div>

      {/* Schmerz */}
      <Sheet open={sheet === 'pain'} onClose={() => setSheet(null)} title="Schmerzen gemeldet">
        <p className="leading-relaxed">
          Schmerz ist ein Warnsignal. <strong>Bitte brich diese Übung jetzt ab</strong> – trainiere nicht in den Schmerz hinein. Die Übung wird in den nächsten 14 Tagen nicht mehr eingeplant.
        </p>
        <p className="mt-3 text-sm text-ink-soft">
          Bei starken, plötzlichen oder anhaltenden Schmerzen, Schwellung oder Instabilität: Training beenden und ärztlich abklären lassen.
        </p>
        <div className="mt-5 grid gap-2">
          {painAlternatives.slice(0, 2).map((a) => (
            <Button key={a.id} variant="secondary" onClick={() => doReplace(a)}>
              Schonender: {a.name}
            </Button>
          ))}
          <Button variant="secondary" onClick={() => { setSheet(null); setPaused(false); skip(); }}>
            Übung überspringen
          </Button>
          <Button variant="danger" onClick={() => finish('aborted', 'Schmerzen')}>
            Training beenden
          </Button>
        </div>
      </Sheet>

      {/* Ersetzen */}
      <Sheet open={sheet === 'replace'} onClose={() => { setSheet(null); setPaused(false); }} title="Übung ersetzen">
        <p className="mb-3 text-ink-soft">Wähle eine Alternative. Sie wird auch künftig statt «{ex?.name}» eingeplant.</p>
        <div className="grid gap-2">
          {alternatives.map((a) => (
            <button key={a.id} onClick={() => doReplace(a)} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-left ring-1 ring-beige-200 hover:bg-sage-50">
              <div className="h-16 w-20 shrink-0">
                <ExerciseFigure anim={a.anim} playing={false} className="h-full w-full" />
              </div>
              <div>
                <div className="font-medium">{a.name}</div>
                <div className="text-sm text-ink-soft">Kniebelastung {a.kneeLoad}/3 · {a.muscles.slice(0, 2).join(', ')}</div>
              </div>
            </button>
          ))}
        </div>
      </Sheet>

      {/* Beenden */}
      <Sheet open={sheet === 'quit'} onClose={() => { setSheet(null); setPaused(false); }} title="Training beenden?">
        <p className="text-ink-soft">Bisher erledigte Übungen werden gespeichert.</p>
        <div className="mt-5 grid gap-2">
          <Button onClick={() => { setSheet(null); setPaused(false); }}>Weitertrainieren</Button>
          <Button variant="secondary" onClick={() => finish('aborted', 'Vorzeitig beendet')}>
            Training beenden
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
