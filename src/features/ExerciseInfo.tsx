import { HeartPulse, Wind, AlertCircle, Dumbbell, Repeat, Clock, Pause as PauseIcon, ArrowLeftRight } from 'lucide-react';
import { EXERCISE_BY_ID } from '../domain/exercises';
import { doseFor, type ExerciseStep } from '../domain/planner';
import { EQUIPMENT_LABEL, type Exercise } from '../domain/types';
import { cx } from '../ui/kit';

const LOAD = ['keine', 'gering', 'mittel', 'hoch'];

export function LoadBadge({ label, value }: { label: string; value: number }) {
  const tone = value === 0 ? 'bg-sage-100 text-sage-800' : value === 1 ? 'bg-sage-50 text-sage-800' : value === 2 ? 'bg-warn-50 text-warn-700' : 'bg-alert-50 text-alert-700';
  return (
    <span className={cx('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium', tone)}>
      {label}: {LOAD[value]}
    </span>
  );
}

export function ExerciseInfo({ ex, step, compact, level = 1 }: { ex: Exercise; step?: ExerciseStep; compact?: boolean; level?: number }) {
  const dose = doseFor(ex, level);
  const reps = step?.reps ?? dose.reps;
  const seconds = step?.seconds ?? dose.seconds;
  const sets = step?.sets ?? ex.dose.sets[0];
  const alt = ex.alternatives.map((id) => EXERCISE_BY_ID[id]).filter(Boolean);
  return (
    <div className="space-y-4 text-[0.97rem] leading-relaxed">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Fact icon={<Repeat size={16} />} label={reps ? 'Wiederholungen' : 'Dauer'} value={reps ? `${reps}×` : `${seconds} s`} />
        <Fact icon={<Dumbbell size={16} />} label="Sätze" value={String(sets)} />
        <Fact icon={<Clock size={16} />} label="Zeit pro Satz" value={`${seconds} s${ex.perSide ? ' / Seite' : ''}`} />
        <Fact icon={<PauseIcon size={16} />} label="Pause" value={`${ex.rest} s`} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        <LoadBadge label="Knie" value={ex.kneeLoad} />
        <LoadBadge label="Wirbelsäule" value={ex.spineLoad} />
        {ex.perSide && (
          <span className="inline-flex items-center gap-1 rounded-full bg-beige-100 px-2.5 py-1 text-xs font-medium text-ink-soft">
            <ArrowLeftRight size={12} /> pro Seite
          </span>
        )}
        {ex.equipment.map((e) => (
          <span key={e} className="rounded-full bg-beige-100 px-2.5 py-1 text-xs font-medium text-ink-soft">
            {EQUIPMENT_LABEL[e]}
          </span>
        ))}
      </div>

      <Block title="Ausgangsposition">{ex.start}</Block>
      <Block title="Bewegungsablauf">
        <ol className="list-decimal space-y-1 pl-5">
          {ex.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </Block>
      <Block title="Atmung" icon={<Wind size={16} />}>
        {ex.breathing}
      </Block>
      {ex.mistakes.length > 0 && (
        <Block title="Häufige Fehler" icon={<AlertCircle size={16} />}>
          <ul className="list-disc space-y-0.5 pl-5">
            {ex.mistakes.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </Block>
      )}
      <Block title="Beanspruchte Muskeln">{ex.muscles.join(', ')}</Block>
      {(ex.health.length > 0 || ex.restrictions.length > 0) && (
        <Block title="Gesundheitliche Hinweise" icon={<HeartPulse size={16} />}>
          <ul className="list-disc space-y-0.5 pl-5">
            {ex.health.map((h) => (
              <li key={h}>{h}</li>
            ))}
            {ex.restrictions.map((r) => (
              <li key={r} className="text-alert-700">
                {r}
              </li>
            ))}
          </ul>
        </Block>
      )}
      {alt.length > 0 && !compact && <Block title="Alternativen">{alt.map((a) => a.name).join(' · ')}</Block>}
      {alt.length > 0 && compact && <Block title="Alternative">{alt[0].name}</Block>}
    </div>
  );
}

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white px-3 py-2 ring-1 ring-beige-200">
      <div className="flex items-center gap-1 text-xs text-ink-soft">
        {icon} {label}
      </div>
      <div className="text-lg font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function Block({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-1 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-sage-700">
        {icon}
        {title}
      </h3>
      <div>{children}</div>
    </section>
  );
}
