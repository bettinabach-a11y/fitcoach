import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { emptyProfile } from '../domain/defaults';
import { formatLong } from '../domain/dates';
import type { Profile } from '../domain/types';
import { saveProfile } from '../data/repo';
import { requestPersistence } from '../data/db';
import { Button, Card, Field, inputCls, ProgressBar } from '../ui/kit';
import { EquipmentFields, HealthFields, PersonalFields } from './ProfileFields';
import { WeekPlanEditor } from './WeekPlanEditor';

const STEPS = ['Willkommen', 'Über dich', 'Gesundheit', 'Geräte', 'Trainingszeiten'] as const;

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>(emptyProfile());
  const [accepted, setAccepted] = useState(false);
  const set = (patch: Partial<Profile>) => setP((x) => ({ ...x, ...patch }));

  const finish = async () => {
    await saveProfile(p);
    void requestPersistence();
    onDone();
  };

  return (
    <div className="mx-auto min-h-dvh max-w-xl px-4 pb-10 pt-safe">
      <div className="py-4">
        <div className="mb-2 flex justify-between text-sm text-ink-soft">
          <span>{STEPS[step]}</span>
          <span>
            Schritt {step + 1} von {STEPS.length}
          </span>
        </div>
        <ProgressBar value={(step + 1) / STEPS.length} label="Einrichtung" />
      </div>

      {step === 0 && (
        <div className="space-y-4">
          <h1 className="text-3xl font-semibold">Willkommen bei FitCoach</h1>
          <p className="text-lg leading-relaxed text-ink-soft">Dein persönlicher Trainingsbegleiter für zu Hause – knieschonend, knochenfreundlich und angepasst an deinen Alltag.</p>
          <Card>
            <h2 className="mb-2 flex items-center gap-2 font-semibold">
              <ShieldCheck className="text-sage-600" /> Deine Daten bleiben bei dir
            </h2>
            <p className="text-ink-soft">Alle Angaben werden nur auf diesem Gerät gespeichert. Es gibt kein Konto und keine Übertragung an Dritte.</p>
          </Card>
          <Card>
            <h2 className="mb-2 font-semibold">Wichtiger Hinweis</h2>
            <p className="text-ink-soft">
              FitCoach ersetzt keine ärztliche oder physiotherapeutische Beratung und stellt keine Diagnosen. Besprich ein neues Trainingsprogramm bei bestehenden Beschwerden mit deiner Ärztin oder deinem Arzt. Bei Schmerzen
              brichst du eine Übung ab – die App fordert dich nie auf, trotz Schmerzen weiterzumachen.
            </p>
            <label className="mt-4 flex cursor-pointer items-start gap-3">
              <input type="checkbox" className="mt-1 h-5 w-5 accent-[#5a775d]" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
              <span>Ich habe den Hinweis gelesen.</span>
            </label>
          </Card>
        </div>
      )}
      {step === 1 && <PersonalFields p={p} set={set} />}
      {step === 2 && (
        <div>
          <p className="mb-2 text-ink-soft">Diese Angaben steuern die Sicherheitsregeln. Du kannst sie später jederzeit im Profil ändern.</p>
          <HealthFields p={p} set={set} />
        </div>
      )}
      {step === 3 && (
        <div>
          <p className="mb-2 text-ink-soft">Welche Geräte hast du zu Hause? Der Trainingsplan nutzt nur, was vorhanden ist.</p>
          <EquipmentFields p={p} set={set} />
        </div>
      )}
      {step === 4 && (
        <div className="space-y-3">
          <Field label="Start des 12-Wochen-Programms" hint={formatLong(p.programStart)}>
            <input type="date" className={inputCls} value={p.programStart} onChange={(e) => e.target.value && set({ programStart: e.target.value })} />
          </Field>
          <p className="text-ink-soft">Standardplan: morgens 10 Minuten (Mo–Fr), abends 20 Minuten Kraft am Montag und Donnerstag. Passe ihn an deinen Alltag an.</p>
          <WeekPlanEditor value={p.weekPlan} onChange={(w) => set({ weekPlan: w })} />
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
          Zurück
        </Button>
        {step < STEPS.length - 1 ? (
          <Button onClick={() => setStep((s) => s + 1)} disabled={(step === 0 && !accepted) || (step === 1 && !p.name.trim())}>
            Weiter
          </Button>
        ) : (
          <Button onClick={finish}>Fertig</Button>
        )}
      </div>
      {step === 1 && !p.name.trim() && <p className="mt-2 text-center text-sm text-ink-soft">Bitte gib einen Vornamen ein.</p>}
    </div>
  );
}
