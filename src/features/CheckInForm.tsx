import { useState } from 'react';
import { RED_FLAG_LABEL, type CheckIn, type Profile, type RedFlag } from '../domain/types';
import { Button, cx, inputCls, painTone, ScaleInput, Toggle } from '../ui/kit';

export type CheckInDraft = Omit<CheckIn, 'id' | 'createdAt' | 'date'>;

const SORENESS = ['Keiner', 'Leicht', 'Deutlich', 'Stark'];

export function CheckInForm({ profile, initial, onSubmit, submitLabel = 'Weiter' }: { profile: Profile; initial?: Partial<CheckInDraft>; onSubmit: (c: CheckInDraft) => void; submitLabel?: string }) {
  const [mood, setMood] = useState<number | null>(initial?.mood ?? null);
  const [energy, setEnergy] = useState<number | null>(initial?.energy ?? null);
  const [sleep, setSleep] = useState<number | null>(initial?.sleep ?? null);
  const [kneePain, setKneePain] = useState<number | null>(initial?.kneePain ?? null);
  const [nightPain, setNightPain] = useState<boolean>(initial?.nightPain ?? false);
  const [soreness, setSoreness] = useState<number>(initial?.soreness ?? 0);
  const [newComplaints, setNew] = useState(initial?.newComplaints ?? '');
  const [hasNew, setHasNew] = useState(Boolean(initial?.newComplaints));
  const [flags, setFlags] = useState<RedFlag[]>(initial?.redFlags ?? []);
  const [showFlags, setShowFlags] = useState(false);

  const ready = mood !== null && energy !== null && sleep !== null && kneePain !== null;
  const toggleFlag = (f: RedFlag) => setFlags((fs) => (fs.includes(f) ? fs.filter((x) => x !== f) : [...fs, f]));

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        onSubmit({ mood: mood!, energy: energy!, sleep: sleep!, kneePain: kneePain!, nightPain, soreness, newComplaints: hasNew ? newComplaints.trim() : '', redFlags: flags });
      }}
    >
      <Q title="Wie fühlst du dich heute?">
        <ScaleInput ariaLabel="Befinden" value={mood} onChange={setMood} labels={['schlecht', 'sehr gut']} />
      </Q>
      <Q title="Wie hoch ist dein Energielevel?">
        <ScaleInput ariaLabel="Energie" value={energy} onChange={setEnergy} labels={['sehr tief', 'sehr hoch']} />
      </Q>
      <Q title="Wie hast du geschlafen?">
        <ScaleInput ariaLabel="Schlafqualität" value={sleep} onChange={setSleep} labels={['schlecht', 'sehr gut']} />
      </Q>
      <Q title={`Wie stark sind deine Knieschmerzen gerade? (0–10)`}>
        <ScaleInput ariaLabel="Knieschmerzen 0 bis 10" value={kneePain} onChange={setKneePain} min={0} max={10} labels={['keine', 'stärkste']} tone={painTone} />
        {profile.kneePain && (
          <div className="mt-2">
            <Toggle checked={nightPain} onChange={setNightPain} label="Knieschmerzen letzte Nacht" />
          </div>
        )}
      </Q>
      <Q title="Hast du Muskelkater?">
        <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Muskelkater">
          {SORENESS.map((s, i) => (
            <button
              type="button"
              key={s}
              role="radio"
              aria-checked={soreness === i}
              onClick={() => setSoreness(i)}
              className={cx('min-h-12 rounded-xl text-sm font-semibold ring-1', soreness === i ? 'bg-sage-600 text-white ring-transparent' : 'bg-white ring-beige-300')}
            >
              {s}
            </button>
          ))}
        </div>
      </Q>
      <Q title="Sind neue Beschwerden aufgetreten?">
        <div className="grid grid-cols-2 gap-1.5">
          {['Nein', 'Ja'].map((l, i) => (
            <button
              type="button"
              key={l}
              onClick={() => setHasNew(i === 1)}
              className={cx('min-h-12 rounded-xl font-semibold ring-1', hasNew === (i === 1) ? 'bg-sage-600 text-white ring-transparent' : 'bg-white ring-beige-300')}
            >
              {l}
            </button>
          ))}
        </div>
        {hasNew && <textarea className={cx(inputCls, 'mt-2 min-h-20 py-2')} placeholder="Wo und wie? (z. B. Schulter rechts beim Heben)" value={newComplaints} onChange={(e) => setNew(e.target.value)} />}
      </Q>

      <div className="rounded-2xl bg-white p-4 ring-1 ring-beige-200">
        <button type="button" className="w-full text-left font-medium" onClick={() => setShowFlags((v) => !v)} aria-expanded={showFlags}>
          Warnzeichen {flags.length > 0 ? `(${flags.length} ausgewählt)` : '– trifft etwas davon zu?'}
        </button>
        {(showFlags || flags.length > 0) && (
          <div className="mt-2 space-y-1">
            {(Object.keys(RED_FLAG_LABEL) as RedFlag[]).map((f) => (
              <label key={f} className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" className="h-5 w-5 accent-[#b4483a]" checked={flags.includes(f)} onChange={() => toggleFlag(f)} />
                <span>{RED_FLAG_LABEL[f]}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={!ready}>
        {submitLabel}
      </Button>
      {!ready && <p className="text-center text-sm text-ink-soft">Bitte die ersten vier Fragen beantworten.</p>}
    </form>
  );
}

function Q({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}
