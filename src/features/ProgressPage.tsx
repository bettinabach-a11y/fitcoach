import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { addDays, formatShort, isoDate, mondayOf, num } from '../domain/dates';
import type { Profile } from '../domain/types';
import { db } from '../data/db';
import { useLive } from '../data/hooks';
import { addBodyEntry } from '../data/repo';
import { Button, Card, cx, Field, Notice, NumberInput, SectionTitle, Stat } from '../ui/kit';

type Range = 'week' | 'month' | 'all';
const RANGE_DAYS: Record<Range, number> = { week: 7, month: 31, all: 3650 };

const AXIS = { fontSize: 12, fill: '#5b6166' };
const SAGE = '#5a775d';

export function ProgressPage({ profile }: { profile: Profile }) {
  const today = isoDate();
  const [range, setRange] = useState<Range>('month');
  const from = addDays(today, -RANGE_DAYS[range] + 1);
  const data = useLive(async () => {
    const [body, checkIns, sessions] = await Promise.all([
      db.body.where('date').aboveOrEqual(from).sortBy('date'),
      db.checkIns.where('date').aboveOrEqual(from).sortBy('date'),
      db.sessions.where('date').aboveOrEqual(from).sortBy('date'),
    ]);
    return { body, checkIns, sessions };
  }, [from]);

  const [weight, setWeight] = useState(profile.weightKg);
  const [waist, setWaist] = useState<number>(NaN);
  const [hip, setHip] = useState<number>(NaN);
  const [saved, setSaved] = useState(false);

  if (!data) return <div className="p-6 text-ink-soft">Lade …</div>;

  const completed = data.sessions.filter((s) => s.status === 'completed');
  // Check-ins pro Tag zusammenfassen (letzter Eintrag des Tages)
  const byDay = new Map<string, (typeof data.checkIns)[number]>();
  for (const c of data.checkIns) byDay.set(c.date, c);
  const daily = [...byDay.values()].map((c) => ({ tag: formatShort(c.date), Knie: c.kneePain, Energie: c.energy, Schlaf: c.sleep }));

  // Einheiten pro Woche
  const weeks = new Map<string, number>();
  for (const s of completed) weeks.set(mondayOf(s.date), (weeks.get(mondayOf(s.date)) ?? 0) + 1);
  const weekly = [...weeks.entries()].sort().map(([w, n]) => ({ woche: formatShort(w), Einheiten: n }));

  // Wiederholungen & Gewichte (Kraftentwicklung)
  const strength = completed
    .filter((s) => s.type === 'strength')
    .map((s) => ({
      tag: formatShort(s.date),
      Wiederholungen: s.exercises.reduce((n, e) => n + (e.reps ?? 0), 0),
      Gewicht: Math.max(0, ...s.exercises.map((e) => e.weightKg ?? 0)),
    }));

  const bodyRows = data.body.map((b) => ({ tag: formatShort(b.date), Gewicht: b.weightKg, Bauch: b.waistCm, Hüfte: b.hipCm }));
  const totalMin = Math.round(completed.reduce((s, x) => s + x.durationSec, 0) / 60);

  return (
    <div className="space-y-4">
      <h1 className="pt-2 text-[1.7rem] font-semibold">Fortschritt</h1>

      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-beige-100 p-1" role="tablist" aria-label="Zeitraum">
        {(
          [
            ['week', 'Woche'],
            ['month', 'Monat'],
            ['all', 'Gesamt'],
          ] as [Range, string][]
        ).map(([r, l]) => (
          <button key={r} role="tab" aria-selected={range === r} onClick={() => setRange(r)} className={cx('min-h-11 rounded-xl text-sm font-semibold', range === r ? 'bg-white text-sage-800 shadow-sm' : 'text-ink-soft')}>
            {l}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Einheiten" value={completed.length} sub="im Zeitraum" />
        <Stat label="Trainingszeit" value={`${totalMin} Min.`} sub="im Zeitraum" />
      </div>

      <SectionTitle>Körpermasse erfassen</SectionTitle>
      <Card>
        <div className="grid grid-cols-3 gap-2">
          <Field label="Gewicht">
            <NumberInput value={weight} onChange={setWeight} step={0.1} unit="kg" />
          </Field>
          <Field label="Bauch">
            <NumberInput value={waist} onChange={setWaist} step={0.5} unit="cm" />
          </Field>
          <Field label="Hüfte">
            <NumberInput value={hip} onChange={setHip} step={0.5} unit="cm" />
          </Field>
        </div>
        <p className="text-xs text-ink-faint">Bauchumfang auf Höhe des Bauchnabels, Hüftumfang an der breitesten Stelle messen – am besten morgens.</p>
        <Button
          className="mt-3 w-full"
          onClick={async () => {
            await addBodyEntry(
              { date: today, weightKg: weight > 20 ? weight : undefined, waistCm: Number.isFinite(waist) ? waist : undefined, hipCm: Number.isFinite(hip) ? hip : undefined },
              profile,
            );
            setSaved(true);
            setTimeout(() => setSaved(false), 2500);
          }}
        >
          Speichern
        </Button>
        {saved && <p className="mt-2 text-center text-sm text-sage-700">Gespeichert.</p>}
      </Card>

      <ChartCard title="Körpergewicht (kg)" empty={!bodyRows.some((r) => r.Gewicht)}>
        <LineChart data={bodyRows.filter((r) => r.Gewicht)} margin={{ left: -12, right: 8, top: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ebe3d3" vertical={false} />
          <XAxis dataKey="tag" tick={AXIS} />
          <YAxis tick={AXIS} domain={['dataMin - 1', 'dataMax + 1']} />
          <Tooltip formatter={(v) => [`${num(Number(v))} kg`, 'Gewicht']} />
          <Line type="monotone" dataKey="Gewicht" stroke={SAGE} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
        </LineChart>
      </ChartCard>

      <ChartCard title="Bauchumfang (cm)" empty={!bodyRows.some((r) => r.Bauch)}>
        <LineChart data={bodyRows.filter((r) => r.Bauch)} margin={{ left: -12, right: 8, top: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ebe3d3" vertical={false} />
          <XAxis dataKey="tag" tick={AXIS} />
          <YAxis tick={AXIS} domain={['dataMin - 2', 'dataMax + 2']} />
          <Tooltip formatter={(v) => [`${v} cm`, 'Bauch']} />
          <Line type="monotone" dataKey="Bauch" stroke={SAGE} strokeWidth={2} dot={{ r: 4 }} />
        </LineChart>
      </ChartCard>

      <ChartCard title="Hüftumfang (cm)" empty={!bodyRows.some((r) => r.Hüfte)}>
        <LineChart data={bodyRows.filter((r) => r.Hüfte)} margin={{ left: -12, right: 8, top: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ebe3d3" vertical={false} />
          <XAxis dataKey="tag" tick={AXIS} />
          <YAxis tick={AXIS} domain={['dataMin - 2', 'dataMax + 2']} />
          <Tooltip formatter={(v) => [`${v} cm`, 'Hüfte']} />
          <Line type="monotone" dataKey="Hüfte" stroke={SAGE} strokeWidth={2} dot={{ r: 4 }} />
        </LineChart>
      </ChartCard>

      <ChartCard title="Trainingshäufigkeit (Einheiten pro Woche)" empty={!weekly.length}>
        <BarChart data={weekly} margin={{ left: -18, right: 8, top: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ebe3d3" vertical={false} />
          <XAxis dataKey="woche" tick={AXIS} />
          <YAxis tick={AXIS} allowDecimals={false} />
          <Tooltip formatter={(v) => [v, 'Einheiten']} labelFormatter={(l) => `Woche ab ${l}`} />
          <Bar dataKey="Einheiten" fill="#86a688" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartCard>

      <ChartCard title="Knieschmerzen (0–10)" empty={!daily.length}>
        <LineChart data={daily} margin={{ left: -18, right: 8, top: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ebe3d3" vertical={false} />
          <XAxis dataKey="tag" tick={AXIS} />
          <YAxis tick={AXIS} domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} />
          <Tooltip formatter={(v) => [`${v} / 10`, 'Knieschmerz']} />
          <Line type="monotone" dataKey="Knie" stroke="#b4483a" strokeWidth={2} dot={{ r: 4 }} />
        </LineChart>
      </ChartCard>

      <ChartCard title="Energielevel (1–5)" empty={!daily.length}>
        <LineChart data={daily} margin={{ left: -18, right: 8, top: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ebe3d3" vertical={false} />
          <XAxis dataKey="tag" tick={AXIS} />
          <YAxis tick={AXIS} domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} />
          <Tooltip formatter={(v) => [`${v} / 5`, 'Energie']} />
          <Line type="monotone" dataKey="Energie" stroke={SAGE} strokeWidth={2} dot={{ r: 4 }} />
        </LineChart>
      </ChartCard>

      <ChartCard title="Schlafqualität (1–5)" empty={!daily.length}>
        <LineChart data={daily} margin={{ left: -18, right: 8, top: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ebe3d3" vertical={false} />
          <XAxis dataKey="tag" tick={AXIS} />
          <YAxis tick={AXIS} domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} />
          <Tooltip formatter={(v) => [`${v} / 5`, 'Schlaf']} />
          <Line type="monotone" dataKey="Schlaf" stroke="#6a7fa0" strokeWidth={2} dot={{ r: 4 }} />
        </LineChart>
      </ChartCard>

      <ChartCard title="Krafttraining: Wiederholungen pro Einheit" empty={!strength.length}>
        <BarChart data={strength} margin={{ left: -12, right: 8, top: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ebe3d3" vertical={false} />
          <XAxis dataKey="tag" tick={AXIS} />
          <YAxis tick={AXIS} allowDecimals={false} />
          <Tooltip formatter={(v) => [v, 'Wiederholungen']} />
          <Bar dataKey="Wiederholungen" fill="#86a688" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartCard>

      <ChartCard title="Krafttraining: verwendetes Gewicht (kg)" empty={!strength.some((s) => s.Gewicht > 0)}>
        <LineChart data={strength} margin={{ left: -18, right: 8, top: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ebe3d3" vertical={false} />
          <XAxis dataKey="tag" tick={AXIS} />
          <YAxis tick={AXIS} />
          <Tooltip formatter={(v) => [`${num(Number(v))} kg`, 'Gewicht']} />
          <Line type="stepAfter" dataKey="Gewicht" stroke={SAGE} strokeWidth={2} dot={{ r: 4 }} />
        </LineChart>
      </ChartCard>

      <Notice tone="info">Proteinversorgung siehst du unter «Ernährung». Fortschrittsfotos und der Wochen-Check-in folgen in Etappe 2.</Notice>
    </div>
  );
}

function ChartCard({ title, empty, children }: { title: string; empty: boolean; children: React.ReactElement }) {
  return (
    <Card className="p-3">
      <h3 className="px-2 pb-2 pt-1 font-semibold">{title}</h3>
      {empty ? (
        <p className="px-2 pb-3 text-sm text-ink-soft">Noch keine Daten im gewählten Zeitraum.</p>
      ) : (
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            {children}
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
