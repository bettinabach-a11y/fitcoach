import { CheckCircle2, ChevronLeft, ChevronRight, Pencil, Play, RotateCcw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DEFAULT_COACH } from '../domain/coach';
import { addDays, formatShort, isoDate, mondayOf, weekdayOf } from '../domain/dates';
import { EXERCISES, EXERCISE_BY_ID } from '../domain/exercises';
import { PHASES, programPosition } from '../domain/program';
import { checkExercise } from '../domain/safety';
import { CATEGORY_LABEL, SESSION_LABEL, SLOT_LABEL, WEEKDAYS, type Category, type Exercise, type Profile } from '../domain/types';
import { db } from '../data/db';
import { useLive } from '../data/hooks';
import { removeAvoid, resetCoach, saveProfile } from '../data/repo';
import { ExerciseFigure } from '../figures/Figure';
import { Button, Card, cx, inputCls, Notice, SectionTitle, Sheet } from '../ui/kit';
import { ExerciseInfo } from './ExerciseInfo';
import type { TrainingTarget } from './TrainingFlow';
import { WeekPlanEditor } from './WeekPlanEditor';

type Tab = 'week' | 'library' | 'coach';

export function TrainingPage({ profile, onStart }: { profile: Profile; onStart: (t: TrainingTarget) => void }) {
  const [tab, setTab] = useState<Tab>('week');
  return (
    <div>
      <h1 className="pt-2 text-[1.7rem] font-semibold">Training</h1>
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-2xl bg-beige-100 p-1" role="tablist">
        {(
          [
            ['week', 'Wochenplan'],
            ['library', 'Übungen'],
            ['coach', 'Anpassungen'],
          ] as [Tab, string][]
        ).map(([t, l]) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cx('min-h-11 rounded-xl text-sm font-semibold', tab === t ? 'bg-white text-sage-800 shadow-sm' : 'text-ink-soft')}>
            {l}
          </button>
        ))}
      </div>
      <div className="mt-4">
        {tab === 'week' && <WeekView profile={profile} onStart={onStart} />}
        {tab === 'library' && <Library profile={profile} />}
        {tab === 'coach' && <CoachView />}
      </div>
    </div>
  );
}

function WeekView({ profile, onStart }: { profile: Profile; onStart: (t: TrainingTarget) => void }) {
  const today = isoDate();
  // Am Sonntag zeigt der Plan bereits die kommende Woche
  const [offset, setOffset] = useState(weekdayOf(today) === 6 ? 1 : 0);
  const monday = addDays(mondayOf(today), 7 * offset);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile.weekPlan);
  const sessions = useLive(() => db.sessions.where('date').between(monday, addDays(monday, 6), true, true).toArray(), [monday]);
  const pos = programPosition(profile.programStart, today);

  if (editing) {
    return (
      <div>
        <WeekPlanEditor value={draft} onChange={setDraft} />
        <div className="sticky bottom-24 mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => { setDraft(profile.weekPlan); setEditing(false); }}>
            Abbrechen
          </Button>
          <Button
            onClick={async () => {
              await saveProfile({ ...profile, weekPlan: draft });
              setEditing(false);
            }}
          >
            Speichern
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Card className="p-4">
        <div className="text-sm text-ink-soft">{pos.started ? `Woche ${pos.week} von 12` : `Start am ${formatShort(profile.programStart)}`}</div>
        <div className="font-semibold">Phase {pos.phase.index}: {pos.phase.name}</div>
        <p className="mt-1 text-sm text-ink-soft">{pos.phase.focus}</p>
        <div className="mt-3 grid grid-cols-3 gap-1 text-center text-xs">
          {PHASES.map((p) => (
            <div key={p.index} className={cx('rounded-lg px-1 py-1.5', p.index === pos.phase.index && pos.started ? 'bg-sage-600 text-white' : 'bg-beige-100 text-ink-soft')}>
              W{p.weeks[0]}–{p.weeks[1]}
              <br />
              {p.name.split(' ')[0]}
            </div>
          ))}
        </div>
      </Card>

      <div className="flex items-center justify-between">
        <button className="flex min-h-11 items-center rounded-xl px-2 text-sage-700 hover:bg-beige-100" onClick={() => setOffset((o) => o - 1)} aria-label="Vorherige Woche">
          <ChevronLeft />
        </button>
        <div className="text-center">
          <div className="font-semibold">{offset === 0 ? 'Diese Woche' : offset === 1 ? 'Nächste Woche' : offset === -1 ? 'Letzte Woche' : `Woche ab ${formatShort(monday)}`}</div>
          <div className="text-sm text-ink-soft">
            {formatShort(monday)} – {formatShort(addDays(monday, 6))}
          </div>
        </div>
        <button className="flex min-h-11 items-center rounded-xl px-2 text-sage-700 hover:bg-beige-100" onClick={() => setOffset((o) => o + 1)} aria-label="Nächste Woche">
          <ChevronRight />
        </button>
      </div>

      {WEEKDAYS.map((name, d) => {
        const date = addDays(monday, d);
        const isToday = date === today;
        const plan = profile.weekPlan[d];
        return (
          <Card key={name} className={cx('p-4', isToday && 'ring-2 ring-sage-400')}>
            <div className="flex items-baseline justify-between">
              <h3 className="font-semibold">
                {name} {isToday && <span className="ml-1 rounded-full bg-sage-100 px-2 py-0.5 text-xs text-sage-800">heute</span>}
              </h3>
              <span className="text-sm text-ink-soft">{formatShort(date)}</span>
            </div>
            {plan.length === 0 && <p className="mt-1 text-sm text-ink-soft">Regeneration oder freiwillige Bewegung</p>}
            <ul className="mt-2 space-y-2">
              {plan.map((p) => {
                const done = sessions?.some((s) => s.date === date && s.slot === p.slot && s.status === 'completed');
                return (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium">{SESSION_LABEL[p.type]}</div>
                      <div className="text-sm text-ink-soft">
                        {SLOT_LABEL[p.slot]} · {p.minutes} Min.
                      </div>
                    </div>
                    {done ? (
                      <CheckCircle2 className="text-sage-600" aria-label="erledigt" />
                    ) : (
                      date >= today && (
                        <Button variant={isToday ? 'primary' : 'soft'} size="sm" onClick={() => onStart({ slot: p.slot, type: p.type, minutes: p.minutes })} aria-label={`${SESSION_LABEL[p.type]} starten`}>
                          <Play size={16} /> Start
                        </Button>
                      )
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
      <Button variant="secondary" className="w-full" onClick={() => { setDraft(profile.weekPlan); setEditing(true); }}>
        <Pencil size={18} /> Wochenplan anpassen
      </Button>
      <SectionTitle>Freie Einheit</SectionTitle>
      <div className="grid grid-cols-2 gap-2">
        {(['mobility', 'core', 'strength', 'recovery', 'bellicon'] as const).map((t) => (
          <Button key={t} variant="soft" onClick={() => onStart({ slot: new Date().getHours() < 14 ? 'morning' : 'evening', type: t, minutes: t === 'strength' ? 20 : 10 })} disabled={t === 'bellicon' && !profile.equipment.bellicon}>
            {SESSION_LABEL[t]}
          </Button>
        ))}
      </div>
    </div>
  );
}

const CATS = Object.keys(CATEGORY_LABEL) as Category[];

function Library({ profile }: { profile: Profile }) {
  const today = isoDate();
  const coach = useLive(() => db.coach.get('coach'), []);
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [q, setQ] = useState('');
  const [onlySuitable, setOnlySuitable] = useState(false);
  const [open, setOpen] = useState<Exercise | null>(null);
  const ctx = { profile, today, avoid: coach?.avoid };
  const list = useMemo(
    () =>
      EXERCISES.filter((e) => (cat === 'all' || e.categories.includes(cat)) && (!q || e.name.toLowerCase().includes(q.toLowerCase()) || e.muscles.join(' ').toLowerCase().includes(q.toLowerCase())))
        .map((e) => ({ e, r: checkExercise(e, ctx) }))
        .filter((x) => !onlySuitable || x.r.ok),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cat, q, onlySuitable, profile, coach],
  );
  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" size={20} />
        <input className={cx(inputCls, 'pl-10')} placeholder="Übung oder Muskel suchen" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Übungen durchsuchen" />
      </div>
      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-2">
        {(['all', ...CATS] as const).map((c) => (
          <button key={c} onClick={() => setCat(c)} className={cx('shrink-0 rounded-full px-3 py-2 text-sm font-medium ring-1', cat === c ? 'bg-sage-600 text-white ring-transparent' : 'bg-white text-ink-soft ring-beige-300')}>
            {c === 'all' ? 'Alle' : CATEGORY_LABEL[c]}
          </button>
        ))}
      </div>
      <label className="mt-1 flex items-center gap-2 text-sm text-ink-soft">
        <input type="checkbox" className="h-5 w-5 accent-[#5a775d]" checked={onlySuitable} onChange={(e) => setOnlySuitable(e.target.checked)} />
        Nur für mich geeignete Übungen
      </label>
      <p className="mt-2 text-sm text-ink-faint">{list.length} Übungen</p>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {list.map(({ e, r }) => (
          <li key={e.id}>
            <button onClick={() => setOpen(e)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left ring-1 ring-beige-200 hover:bg-sage-50">
              <div className={cx('h-14 w-20 shrink-0 rounded-xl bg-beige-50', !r.ok && 'opacity-50')}>
                <ExerciseFigure anim={e.anim} playing={false} className="h-full w-full" />
              </div>
              <div className="min-w-0">
                <div className="font-medium">{e.name}</div>
                <div className="truncate text-sm text-ink-soft">{e.muscles.slice(0, 3).join(', ')}</div>
                {!r.ok && <div className={cx('mt-0.5 text-xs', r.equipmentOnly ? 'text-ink-faint' : 'text-alert-700')}>{r.equipmentOnly ? 'Gerät fehlt' : 'Für dich derzeit nicht empfohlen'}</div>}
              </div>
            </button>
          </li>
        ))}
      </ul>
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ''} wide>
        {open && (
          <div>
            <div className="mx-auto aspect-[4/3] max-h-72 w-full rounded-2xl bg-white ring-1 ring-beige-200">
              <ExerciseFigure anim={open.anim} period={open.dose.kind === 'reps' ? open.dose.tempo : open.dose.period ?? 3} />
            </div>
            {(() => {
              const r = checkExercise(open, ctx);
              return r.ok ? (
                <Notice tone="info">Diese Übung ist für dich geeignet.</Notice>
              ) : (
                <div className="mt-3">
                  <Notice tone={r.equipmentOnly ? 'info' : 'warn'}>
                    <ul className="list-disc pl-5">
                      {r.reasons.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </Notice>
                </div>
              );
            })()}
            <div className="mt-4">
              <ExerciseInfo ex={open} />
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function CoachView() {
  const today = isoDate();
  const coach = useLive(() => db.coach.get('coach'), []) ?? DEFAULT_COACH;
  const adaptations = useLive(() => db.adaptations.orderBy('createdAt').reverse().limit(50).toArray(), []);
  const avoid = Object.entries(coach.avoid).filter(([, until]) => until >= today);
  const reps = Object.entries(coach.replacements);
  const offsets = Object.entries(coach.levelOffset).filter(([, v]) => v !== 0);
  return (
    <div className="space-y-3">
      <p className="text-ink-soft">Hier siehst du, wie dein Coach das Training an deine Rückmeldungen anpasst – jeweils mit Begründung.</p>
      {offsets.length > 0 && (
        <Card>
          <h3 className="mb-2 font-semibold">Aktuelle Niveau-Anpassungen</h3>
          <ul className="space-y-1">
            {offsets.map(([t, v]) => (
              <li key={t} className="flex justify-between">
                <span>{SESSION_LABEL[t as keyof typeof SESSION_LABEL]}</span>
                <span className="font-semibold tabular-nums">{v > 0 ? `+${v}` : v}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {avoid.length > 0 && (
        <Card>
          <h3 className="mb-2 font-semibold">Pausierte Übungen</h3>
          <ul className="space-y-2">
            {avoid.map(([id, until]) => (
              <li key={id} className="flex items-center justify-between gap-2">
                <span>
                  {EXERCISE_BY_ID[id]?.name ?? id}
                  <span className="block text-sm text-ink-soft">bis {formatShort(until)}</span>
                </span>
                <Button variant="ghost" size="sm" onClick={() => removeAvoid(id)}>
                  Wieder aktivieren
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {reps.length > 0 && (
        <Card>
          <h3 className="mb-2 font-semibold">Ersetzte Übungen</h3>
          <ul className="space-y-1 text-sm">
            {reps.map(([from, to]) => (
              <li key={from}>
                {EXERCISE_BY_ID[from]?.name} → <span className="font-medium">{EXERCISE_BY_ID[to]?.name}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <SectionTitle>Verlauf</SectionTitle>
      {!adaptations?.length && <p className="text-sm text-ink-soft">Noch keine Anpassungen. Nach deinen ersten Rückmeldungen erscheinen sie hier.</p>}
      <ul className="space-y-2">
        {adaptations?.map((a) => (
          <li key={a.id} className="rounded-2xl bg-white p-3 ring-1 ring-beige-200">
            <div className="text-xs text-ink-faint">{formatShort(a.date)}</div>
            <div className="font-medium">{a.change}</div>
            <div className="text-sm text-ink-soft">Warum: {a.reason}</div>
          </li>
        ))}
      </ul>
      <Button
        variant="ghost"
        onClick={async () => {
          if (confirm('Alle Anpassungen des Coaches zurücksetzen? Der Verlauf bleibt erhalten.')) await resetCoach();
        }}
      >
        <RotateCcw size={18} /> Anpassungen zurücksetzen
      </Button>
    </div>
  );
}
