import { Activity, CalendarCheck2, CheckCircle2, Droplets, Egg, HeartPulse, Play, Scale, Sparkles, Stethoscope, Sun, Moon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { recommendation, DEFAULT_COACH } from '../domain/coach';
import { addDays, formatLong, greeting, isoDate, mondayOf, weekdayOf, num } from '../domain/dates';
import { nutritionTargets } from '../domain/nutrition';
import { programPosition, PROGRAM_WEEKS } from '../domain/program';
import { isConservative, medicalHint } from '../domain/safety';
import { SESSION_LABEL, SLOT_LABEL, type PlannedSession, type Profile, type SessionType } from '../domain/types';
import { db } from '../data/db';
import { useLive } from '../data/hooks';
import { reportPainAfter } from '../data/repo';
import { Button, Card, cx, Notice, ProgressBar, Stat } from '../ui/kit';
import type { TrainingTarget } from './TrainingFlow';

export function Today({ profile, onStart }: { profile: Profile; onStart: (t: TrainingTarget) => void }) {
  const today = isoDate();
  const wd = weekdayOf(today);
  const monday = mondayOf(today);
  const data = useLive(async () => {
    const [sessions, checkIns, coach, adaptations, lastBody] = await Promise.all([
      db.sessions.where('date').aboveOrEqual(addDays(today, -14)).toArray(),
      db.checkIns.where('date').aboveOrEqual(addDays(today, -14)).sortBy('date'),
      db.coach.get('coach'),
      db.adaptations.orderBy('date').reverse().limit(3).toArray(),
      db.body.orderBy('date').reverse().first(),
    ]);
    return { sessions, checkIns, coach: coach ?? DEFAULT_COACH, adaptations, lastBody };
  }, [today]);

  const [painReported, setPainReported] = useState<string | null>(null);
  const pos = programPosition(profile.programStart, today);
  const planned = profile.weekPlan[wd] ?? [];
  const nt = useMemo(() => nutritionTargets(profile), [profile]);

  if (!data) return <div className="p-6 text-ink-soft">Lade …</div>;

  const todays = data.sessions.filter((s) => s.date === today && s.status === 'completed');
  const doneSlot = (p: PlannedSession) => todays.some((s) => s.slot === p.slot);
  const nextSession = planned.find((p) => !doneSlot(p));
  const weekSessions = data.sessions.filter((s) => s.date >= monday && s.status === 'completed');
  const plannedThisWeek = profile.weekPlan.reduce((n, d) => n + d.length, 0);
  const lastCheckIn = data.checkIns[data.checkIns.length - 1];
  const hint = medicalHint(profile, data.checkIns, today);
  const conservative = isConservative(profile);
  const latestAdaptation = data.adaptations[0];
  const lastCompleted = [...data.sessions].filter((s) => s.status === 'completed' && s.date >= addDays(today, -1)).sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''))[0];
  const hourSlot = new Date().getHours() < 14 ? 'morning' : 'evening';
  const free: SessionType = wd >= 5 ? 'mobility' : 'core';

  return (
    <div className="space-y-4">
      <header className="pt-2">
        <h1 className="text-[1.7rem] font-semibold leading-tight">
          {greeting()}
          {profile.name ? `, ${profile.name}` : ''}
        </h1>
        <p className="text-ink-soft">{formatLong(today)}</p>
      </header>

      {hint.show && (
        <Notice tone="warn" icon={<Stethoscope size={22} />}>
          {hint.text}
        </Notice>
      )}

      {/* Heutige Einheit */}
      <Card className="bg-gradient-to-br from-sage-600 to-sage-700 text-white ring-0">
        <div className="text-sm text-sage-100">Heute</div>
        {planned.length === 0 ? (
          <>
            <h2 className="mt-1 text-2xl font-semibold">Regeneration</h2>
            <p className="mt-1 text-sage-50">Kein geplantes Training. Ein Spaziergang oder sanfte Bewegung tut gut.</p>
            <Button variant="secondary" size="lg" className="mt-4 w-full" onClick={() => onStart({ slot: hourSlot, type: free, minutes: 10 })}>
              <Play size={22} /> Freiwillig: {SESSION_LABEL[free]} (10 Min.)
            </Button>
          </>
        ) : (
          <>
            <ul className="mt-2 space-y-2">
              {planned.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  {p.slot === 'morning' ? <Sun size={20} className="shrink-0 text-sage-100" /> : <Moon size={20} className="shrink-0 text-sage-100" />}
                  <div className="flex-1">
                    <div className={cx('text-lg font-semibold', doneSlot(p) && 'line-through opacity-70')}>{SESSION_LABEL[p.type]}</div>
                    <div className="text-sm text-sage-100">
                      {SLOT_LABEL[p.slot]} · {p.minutes} Minuten
                    </div>
                  </div>
                  {doneSlot(p) && <CheckCircle2 size={24} aria-label="erledigt" />}
                </li>
              ))}
            </ul>
            {nextSession ? (
              <button
                onClick={() => onStart({ slot: nextSession.slot, type: nextSession.type, minutes: nextSession.minutes })}
                className="mt-4 flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl bg-white text-xl font-semibold text-sage-800 shadow-sm hover:bg-sage-50"
              >
                <Play size={26} /> Training starten
              </button>
            ) : (
              <p className="mt-4 rounded-2xl bg-white/15 p-3 text-center font-medium">Alle Einheiten für heute erledigt. Bravo!</p>
            )}
          </>
        )}
        {!pos.started && <p className="mt-3 text-sm text-sage-100">Programmstart in {pos.daysUntilStart} Tag{pos.daysUntilStart === 1 ? '' : 'en'} – du kannst schon jetzt ausprobieren.</p>}
      </Card>

      {/* Kennzahlen */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          icon={<CalendarCheck2 size={16} />}
          label="Diese Woche"
          value={
            <>
              {weekSessions.length}
              <span className="text-base font-normal text-ink-soft"> / {plannedThisWeek}</span>
            </>
          }
          sub={<ProgressBar value={weekSessions.length / Math.max(1, plannedThisWeek)} label="Wochenfortschritt" />}
        />
        <Stat
          icon={<Activity size={16} />}
          label="Programm"
          value={
            pos.started ? (
              <>
                Woche {pos.week}
                <span className="text-base font-normal text-ink-soft"> / {PROGRAM_WEEKS}</span>
              </>
            ) : (
              'Start bald'
            )
          }
          sub={
            <>
              <ProgressBar value={pos.progress} label="Programmfortschritt" />
              <span className="mt-1 block">{pos.phase.name}</span>
            </>
          }
        />
        <Stat icon={<Scale size={16} />} label="Gewicht" value={`${num(data.lastBody?.weightKg ?? profile.weightKg)} kg`} sub={data.lastBody ? `gemessen ${data.lastBody.date.split('-').reverse().join('.')}` : 'aus dem Profil'} />
        <Stat
          icon={<HeartPulse size={16} />}
          label="Knieschmerz"
          value={lastCheckIn ? `${lastCheckIn.kneePain} / 10` : '–'}
          sub={lastCheckIn ? (lastCheckIn.date === today ? 'heute' : `am ${lastCheckIn.date.split('-').reverse().join('.')}`) : 'noch kein Check-in'}
        />
        <Stat icon={<Egg size={16} />} label="Protein / Tag" value={`${nt.proteinMin}–${nt.proteinMax} g`} sub="Richtwert" />
        <Stat icon={<Droplets size={16} />} label="Flüssigkeit / Tag" value={`${num(nt.waterMin / 1000)}–${num(nt.waterMax / 1000)} l`} sub="Richtwert" />
      </div>

      <Card>
        <h2 className="mb-1 flex items-center gap-2 font-semibold">
          <Sparkles size={18} className="text-sage-600" /> Empfehlung
        </h2>
        <p className="leading-relaxed text-ink-soft">
          {recommendation({ completedThisWeek: weekSessions.length, plannedThisWeek, lastCheckIn: lastCheckIn?.date === today ? lastCheckIn : undefined, conservative, weekday: wd })}
        </p>
        {latestAdaptation && (
          <p className="mt-3 border-t border-beige-200 pt-3 text-sm text-ink-soft">
            <span className="font-medium text-ink">Letzte Anpassung:</span> {latestAdaptation.change} <span className="italic">({latestAdaptation.reason})</span>
          </p>
        )}
      </Card>

      {lastCompleted && !lastCompleted.painAfter && painReported !== lastCompleted.id && (
        <Card className="flex items-center justify-between gap-3">
          <p className="text-sm text-ink-soft">
            Schmerzen nach dem letzten Training ({SESSION_LABEL[lastCompleted.type]})?
          </p>
          <Button
            variant="danger"
            size="sm"
            onClick={async () => {
              await reportPainAfter(lastCompleted.id);
              setPainReported(lastCompleted.id);
            }}
          >
            Melden
          </Button>
        </Card>
      )}
      {painReported && <Notice tone="info">Danke. Die Belastung wird reduziert. Bei anhaltenden Schmerzen bitte ärztlich abklären lassen.</Notice>}
    </div>
  );
}
