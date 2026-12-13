import { Plus, Trash2 } from 'lucide-react';
import { uid } from '../domain/dates';
import { SESSION_LABEL, SLOT_LABEL, WEEKDAYS, type PlannedSession, type SessionType, type Slot, type WeekPlan } from '../domain/types';
import { Button, inputCls } from '../ui/kit';
import { defaultWeekPlan } from '../domain/defaults';

const TYPES = Object.keys(SESSION_LABEL) as SessionType[];
const MINUTES = [5, 10, 15, 20, 30];

export function WeekPlanEditor({ value, onChange }: { value: WeekPlan; onChange: (w: WeekPlan) => void }) {
  const update = (day: number, fn: (list: PlannedSession[]) => PlannedSession[]) => {
    const next = value.map((d, i) => (i === day ? fn([...d]) : d));
    next[day].sort((a, b) => (a.slot === b.slot ? 0 : a.slot === 'morning' ? -1 : 1));
    onChange(next);
  };
  return (
    <div className="space-y-3">
      {WEEKDAYS.map((name, day) => (
        <div key={name} className="rounded-2xl bg-white p-3 ring-1 ring-beige-200">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">{name}</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => update(day, (l) => [...l, { id: uid(), slot: l.some((x) => x.slot === 'morning') ? 'evening' : 'morning', type: 'mobility', minutes: 10 }])}
            >
              <Plus size={18} /> Einheit
            </Button>
          </div>
          {value[day].length === 0 && <p className="text-sm text-ink-soft">Regeneration / freiwillige Bewegung</p>}
          <div className="space-y-2">
            {value[day].map((s) => (
              <div key={s.id} className="grid grid-cols-[1fr_1.6fr_1fr_auto] items-center gap-2">
                <select aria-label="Tageszeit" className={inputCls} value={s.slot} onChange={(e) => update(day, (l) => l.map((x) => (x.id === s.id ? { ...x, slot: e.target.value as Slot } : x)))}>
                  {(['morning', 'evening'] as Slot[]).map((sl) => (
                    <option key={sl} value={sl}>
                      {SLOT_LABEL[sl]}
                    </option>
                  ))}
                </select>
                <select aria-label="Art der Einheit" className={inputCls} value={s.type} onChange={(e) => update(day, (l) => l.map((x) => (x.id === s.id ? { ...x, type: e.target.value as SessionType } : x)))}>
                  {TYPES.map((t) => (
                    <option key={t} value={t}>
                      {SESSION_LABEL[t]}
                    </option>
                  ))}
                </select>
                <select aria-label="Dauer" className={inputCls} value={s.minutes} onChange={(e) => update(day, (l) => l.map((x) => (x.id === s.id ? { ...x, minutes: Number(e.target.value) } : x)))}>
                  {MINUTES.map((m) => (
                    <option key={m} value={m}>
                      {m} Min.
                    </option>
                  ))}
                </select>
                <button className="rounded-full p-2 text-ink-soft hover:bg-alert-50 hover:text-alert-700" aria-label="Einheit entfernen" onClick={() => update(day, (l) => l.filter((x) => x.id !== s.id))}>
                  <Trash2 size={20} />
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}
      <Button variant="ghost" onClick={() => onChange(defaultWeekPlan())}>
        Standardplan wiederherstellen
      </Button>
    </div>
  );
}
