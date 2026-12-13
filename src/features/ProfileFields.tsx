import { EQUIPMENT_LABEL, type EquipmentId, type Profile } from '../domain/types';
import { cx, Field, inputCls, NumberInput, Toggle } from '../ui/kit';

type P = { p: Profile; set: (patch: Partial<Profile>) => void };

export function PersonalFields({ p, set }: P) {
  return (
    <div>
      <Field label="Vorname (für die Begrüssung)">
        <input className={inputCls} value={p.name} onChange={(e) => set({ name: e.target.value })} autoComplete="given-name" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Geschlecht" hint="für die Kalorienberechnung">
          <select className={inputCls} value={p.sex} onChange={(e) => set({ sex: e.target.value as Profile['sex'] })}>
            <option value="female">weiblich</option>
            <option value="male">männlich</option>
          </select>
        </Field>
        <Field label="Alter">
          <NumberInput value={p.age} onChange={(v) => set({ age: Math.round(v) })} unit="Jahre" />
        </Field>
        <Field label="Grösse">
          <NumberInput value={p.heightCm} onChange={(v) => set({ heightCm: Math.round(v) })} unit="cm" />
        </Field>
        <Field label="Gewicht">
          <NumberInput value={p.weightKg} onChange={(v) => set({ weightKg: v })} step={0.1} unit="kg" />
        </Field>
      </div>
      <Field label="Trainingsniveau">
        <select className={inputCls} value={p.level} onChange={(e) => set({ level: e.target.value as Profile['level'] })}>
          <option value="beginner">Anfänger/in</option>
          <option value="returning">Wiedereinstieg</option>
          <option value="trained">Regelmässig trainiert</option>
        </select>
      </Field>
      <Field label="Ziel: Abnahme pro Woche" hint="Empfohlen: 0,25–0,5 kg. 0 = Gewicht halten.">
        <select className={inputCls} value={p.targetLossPerWeek} onChange={(e) => set({ targetLossPerWeek: Number(e.target.value) })}>
          <option value={0}>Gewicht halten</option>
          <option value={0.25}>0,25 kg</option>
          <option value={0.3}>0,3 kg</option>
          <option value={0.4}>0,4 kg</option>
          <option value={0.5}>0,5 kg</option>
        </select>
      </Field>
    </div>
  );
}

export function HealthFields({ p, set }: P) {
  return (
    <div className="divide-y divide-beige-200">
      <Toggle checked={p.osteopenia} onChange={(v) => set({ osteopenia: v })} label="Osteopenie / Osteoporose" description="Keine belastete Rumpfbeugung oder -rotation." />
      <Toggle checked={p.kneePain} onChange={(v) => set({ kneePain: v })} label="Kniebeschwerden" description="Keine Sprünge, keine tiefen Kniebeugen, keine belasteten Ausfallschritte." />
      {p.kneePain && (
        <div className="py-2">
          <Field label="Betroffenes Knie">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['left', 'Links'],
                  ['right', 'Rechts'],
                  ['both', 'Beide'],
                ] as const
              ).map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => set({ kneeSide: v })}
                  className={cx('min-h-11 rounded-xl font-semibold ring-1', p.kneeSide === v ? 'bg-sage-600 text-white ring-transparent' : 'bg-white ring-beige-300')}
                >
                  {l}
                </button>
              ))}
            </div>
          </Field>
          <Toggle checked={p.kneeNightPain} onChange={(v) => set({ kneeNightPain: v })} label="Regelmässige nächtliche Knieschmerzen" />
          <Toggle
            checked={p.kneeMedicallyKnown}
            onChange={(v) => set({ kneeMedicallyKnown: v })}
            label="Beschwerden sind ärztlich bekannt"
            description="z. B. diagnostizierte Arthrose. Die App simuliert keine ärztliche Freigabe – diese Angabe steuert nur, wie oft an eine Abklärung erinnert wird."
          />
        </div>
      )}
      <Field label="Weitere Hinweise (nur für dich)">
        <textarea className={cx(inputCls, 'min-h-20 py-2')} value={p.notes} onChange={(e) => set({ notes: e.target.value })} />
      </Field>
    </div>
  );
}

const EQUIP = Object.keys(EQUIPMENT_LABEL) as EquipmentId[];

export function EquipmentFields({ p, set }: P) {
  return (
    <div className="divide-y divide-beige-200">
      {EQUIP.map((e) => (
        <Toggle key={e} checked={p.equipment[e]} onChange={(v) => set({ equipment: { ...p.equipment, [e]: v } })} label={EQUIPMENT_LABEL[e]} description={e === 'rower' || e === 'reformer' || e === 'multigym' ? 'Wird gespeichert; passende Übungen folgen in einer späteren Version.' : undefined} />
      ))}
      {p.equipment.bottles && (
        <Field label="Gewicht der Wasserflaschen" hint="0,5 l ≈ 0,5 kg, 1,5 l ≈ 1,5 kg">
          <NumberInput value={p.bottleKg} onChange={(v) => set({ bottleKg: v })} step={0.25} unit="kg" />
        </Field>
      )}
      {p.equipment.dumbbells && (
        <Field label="Gewicht der Kurzhanteln">
          <NumberInput value={p.dumbbellKg} onChange={(v) => set({ dumbbellKg: v })} step={0.5} unit="kg" />
        </Field>
      )}
    </div>
  );
}
