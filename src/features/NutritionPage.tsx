import { Droplets, Egg, Milk, Minus, Plus } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { addDays, formatShort, isoDate, num } from '../domain/dates';
import { CALCIUM_EXAMPLES, CALCIUM_PORTION_MG, nutritionTargets, PROTEIN_EXAMPLES, PROTEIN_PORTION_G } from '../domain/nutrition';
import type { Profile } from '../domain/types';
import { db } from '../data/db';
import { useLive } from '../data/hooks';
import { updateNutrition } from '../data/repo';
import { Card, Notice, ProgressBar, SectionTitle } from '../ui/kit';

export function NutritionPage({ profile }: { profile: Profile }) {
  const today = isoDate();
  const t = nutritionTargets(profile);
  const days = useLive(() => db.nutrition.where('date').aboveOrEqual(addDays(today, -6)).toArray(), [today]);
  const day = days?.find((d) => d.date === today) ?? { waterMl: 0, proteinPortions: 0, calciumPortions: 0 };
  const proteinG = day.proteinPortions * PROTEIN_PORTION_G;
  const calciumMg = day.calciumPortions * CALCIUM_PORTION_MG;

  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const d = days?.find((x) => x.date === date);
    return { tag: formatShort(date), Wasser: (d?.waterMl ?? 0) / 1000, Protein: (d?.proteinPortions ?? 0) * PROTEIN_PORTION_G };
  });

  return (
    <div className="space-y-4">
      <h1 className="pt-2 text-[1.7rem] font-semibold">Ernährung</h1>

      <Card>
        <h2 className="font-semibold">Deine Richtwerte pro Tag</h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Target label="Energie" value={`ca. ${num(t.kcal)} kcal`} sub={`Grundumsatz ${num(t.bmr)} kcal · Defizit ${t.deficit} kcal`} />
          <Target label="Protein" value={`${t.proteinMin}–${t.proteinMax} g`} sub="1,2–1,5 g pro kg Körpergewicht" />
          <Target label="Calcium" value={`${num(t.calciumMg)} mg`} sub="inkl. Präparat gemäss Verordnung" />
          <Target label="Flüssigkeit" value={`${num(t.waterMin / 1000)}–${num(t.waterMax / 1000)} l`} sub="30–35 ml pro kg" />
        </div>
        {t.notes.map((n) => (
          <p key={n} className="mt-3 text-sm text-warn-700">
            {n}
          </p>
        ))}
        <p className="mt-3 text-xs text-ink-faint">
          Schätzwerte: Grundumsatz nach Mifflin-St Jeor, Aktivitätsfaktor 1,4. Ein moderates Defizit (max. 500 kcal) schützt Muskeln und Knochen. Diese Werte ersetzen keine Ernährungsberatung.
        </p>
      </Card>

      <SectionTitle>Heute</SectionTitle>
      <Counter
        icon={<Droplets className="text-sky-600" />}
        label="Flüssigkeit"
        value={`${num(day.waterMl / 1000)} l`}
        progress={day.waterMl / t.waterMin}
        unitLabel="Glas (2,5 dl)"
        onMinus={() => updateNutrition(today, { waterMl: day.waterMl - 250 })}
        onPlus={() => updateNutrition(today, { waterMl: day.waterMl + 250 })}
      />
      <Counter
        icon={<Egg className="text-amber-600" />}
        label="Protein"
        value={`ca. ${proteinG} g`}
        progress={proteinG / t.proteinMin}
        unitLabel={`Portion (≈ ${PROTEIN_PORTION_G} g)`}
        onMinus={() => updateNutrition(today, { proteinPortions: day.proteinPortions - 1 })}
        onPlus={() => updateNutrition(today, { proteinPortions: day.proteinPortions + 1 })}
      />
      <Counter
        icon={<Milk className="text-ink-soft" />}
        label="Calcium aus Lebensmitteln"
        value={`ca. ${calciumMg} mg`}
        progress={calciumMg / t.calciumMg}
        unitLabel={`Portion (≈ ${CALCIUM_PORTION_MG} mg)`}
        onMinus={() => updateNutrition(today, { calciumPortions: day.calciumPortions - 1 })}
        onPlus={() => updateNutrition(today, { calciumPortions: day.calciumPortions + 1 })}
      />

      <SectionTitle>Letzte 7 Tage</SectionTitle>
      <Card className="p-3">
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={week} margin={{ left: -18, right: 6, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ebe3d3" vertical={false} />
              <XAxis dataKey="tag" tick={{ fontSize: 12, fill: '#5b6166' }} />
              <YAxis tick={{ fontSize: 12, fill: '#5b6166' }} />
              <Tooltip formatter={(v) => [`${num(Number(v))} l`, 'Flüssigkeit']} />
              <Bar dataKey="Wasser" fill="#86a688" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="px-2 text-sm text-ink-soft">Flüssigkeit in Litern pro Tag</p>
        <div className="mt-4 h-52">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={week} margin={{ left: -18, right: 6, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ebe3d3" vertical={false} />
              <XAxis dataKey="tag" tick={{ fontSize: 12, fill: '#5b6166' }} />
              <YAxis tick={{ fontSize: 12, fill: '#5b6166' }} />
              <Tooltip formatter={(v) => [`ca. ${v} g`, 'Protein']} />
              <Bar dataKey="Protein" fill="#c9a96b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="px-2 text-sm text-ink-soft">Protein in Gramm (Schätzung aus Portionen)</p>
      </Card>

      <SectionTitle>So erreichst du deine Ziele</SectionTitle>
      <Card>
        <h3 className="font-semibold">Eine Proteinportion (≈ 20 g) ist zum Beispiel</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">
          {PROTEIN_EXAMPLES.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-ink-soft">Tipp: Protein auf 3–4 Mahlzeiten verteilen, je 25–30 g – das unterstützt den Muskelaufbau besonders gut.</p>
      </Card>
      <Card>
        <h3 className="font-semibold">Eine Calciumportion (≈ 250–300 mg) ist zum Beispiel</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">
          {CALCIUM_EXAMPLES.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Card>
      <Notice tone="info">Alle Nährwerte sind Schätzwerte (gerundete Durchschnittswerte gängiger Lebensmittel). Die Mahlzeitenerfassung und Rezeptvorschläge folgen in Etappe 2.</Notice>
    </div>
  );
}

function Target({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-beige-50 p-3">
      <div className="text-sm text-ink-soft">{label}</div>
      <div className="text-lg font-semibold">{value}</div>
      <div className="text-xs text-ink-faint">{sub}</div>
    </div>
  );
}

function Counter({ icon, label, value, progress, unitLabel, onMinus, onPlus }: { icon: React.ReactNode; label: string; value: string; progress: number; unitLabel: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        {icon}
        <div className="flex-1">
          <div className="text-sm text-ink-soft">{label}</div>
          <div className="text-xl font-semibold tabular-nums">{value}</div>
        </div>
        <button onClick={onMinus} className="flex h-12 w-12 items-center justify-center rounded-full bg-beige-100 hover:bg-beige-200" aria-label={`${unitLabel} entfernen`}>
          <Minus size={22} />
        </button>
        <button onClick={onPlus} className="flex h-12 w-12 items-center justify-center rounded-full bg-sage-600 text-white hover:bg-sage-700" aria-label={`${unitLabel} hinzufügen`}>
          <Plus size={22} />
        </button>
      </div>
      <ProgressBar className="mt-3" value={progress} label={label} />
      <div className="mt-1 text-xs text-ink-faint">+ / – = 1 {unitLabel}</div>
    </Card>
  );
}
