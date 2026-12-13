import { Download, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isoDate, num } from '../domain/dates';
import type { Profile } from '../domain/types';
import { db } from '../data/db';
import { BackupError, deleteAllData, downloadJson, exportData, importData } from '../data/backup';
import { saveProfile } from '../data/repo';
import { PLANNED_EXTENSIONS } from '../integrations';
import { speechAvailable } from '../player/media';
import { Button, Card, Field, inputCls, Notice, SectionTitle, Sheet, Toggle } from '../ui/kit';
import { EquipmentFields, HealthFields, PersonalFields } from './ProfileFields';
import { WeekPlanEditor } from './WeekPlanEditor';

type Section = null | 'personal' | 'health' | 'equipment' | 'plan';

export function ProfilePage({ profile }: { profile: Profile }) {
  const [section, setSection] = useState<Section>(null);
  const [draft, setDraft] = useState(profile);
  const [msg, setMsg] = useState<{ tone: 'info' | 'alert'; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => setDraft(profile), [profile]);
  const set = (patch: Partial<Profile>) => setDraft((d) => ({ ...d, ...patch }));
  const open = (s: Section) => {
    setDraft(profile);
    setSection(s);
  };
  const save = async () => {
    await saveProfile(draft);
    setSection(null);
  };
  const quick = (patch: Partial<Profile>) => saveProfile({ ...profile, ...patch });

  const titles: Record<Exclude<Section, null>, string> = {
    personal: 'Persönliche Angaben',
    health: 'Gesundheit',
    equipment: 'Trainingsgeräte',
    plan: 'Wochenplan',
  };

  const doExport = async () => {
    const data = await exportData(db);
    downloadJson(data, `fitcoach-sicherung-${isoDate()}.json`);
    setMsg({ tone: 'info', text: 'Sicherung wurde als Datei gespeichert. Bewahre sie an einem sicheren Ort auf – sie enthält Gesundheitsdaten.' });
  };

  const doImport = async (file: File) => {
    try {
      const raw = JSON.parse(await file.text());
      if (!confirm('Alle aktuellen Daten auf diesem Gerät werden durch die Sicherung ersetzt. Fortfahren?')) return;
      await importData(db, raw);
      setMsg({ tone: 'info', text: 'Sicherung erfolgreich wiederhergestellt.' });
    } catch (e) {
      setMsg({ tone: 'alert', text: e instanceof BackupError ? e.message : 'Die Datei konnte nicht gelesen werden.' });
    }
  };

  return (
    <div className="space-y-2">
      <h1 className="pt-2 text-[1.7rem] font-semibold">Profil</h1>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

      <SectionTitle>Meine Angaben</SectionTitle>
      <Card className="divide-y divide-beige-200 p-0">
        <Row label="Persönliche Angaben" value={`${profile.name || '–'} · ${profile.age} J. · ${profile.heightCm} cm · ${num(profile.weightKg)} kg`} onClick={() => open('personal')} />
        <Row
          label="Gesundheit"
          value={[profile.osteopenia && 'Osteopenie', profile.kneePain && `Knie ${profile.kneeSide === 'left' ? 'links' : profile.kneeSide === 'right' ? 'rechts' : 'beidseits'}`].filter(Boolean).join(' · ') || 'keine Angaben'}
          onClick={() => open('health')}
        />
        <Row label="Trainingsgeräte" value={`${Object.values(profile.equipment).filter(Boolean).length} aktiv`} onClick={() => open('equipment')} />
        <Row label="Wochenplan" value={`${profile.weekPlan.reduce((n, d) => n + d.length, 0)} Einheiten pro Woche`} onClick={() => open('plan')} />
      </Card>

      <SectionTitle>Programm</SectionTitle>
      <Card>
        <Field label="Start des 12-Wochen-Programms">
          <input type="date" className={inputCls} value={profile.programStart} onChange={(e) => e.target.value && quick({ programStart: e.target.value })} />
        </Field>
      </Card>

      <SectionTitle>Training & Ton</SectionTitle>
      <Card className="divide-y divide-beige-200 py-1">
        <Toggle checked={profile.sounds} onChange={(v) => quick({ sounds: v })} label="Akustische Signale" description="Töne bei Start, Ende und Countdown" />
        <Toggle checked={profile.voice} onChange={(v) => quick({ voice: v })} label="Sprachausgabe" description={speechAvailable() ? 'Ansagen von Übung, Seitenwechsel und Pause' : 'Wird von diesem Browser nicht unterstützt'} />
        <Toggle checked={profile.voiceCount} onChange={(v) => quick({ voiceCount: v })} label="Wiederholungen laut zählen" />
      </Card>

      <SectionTitle>Daten & Datenschutz</SectionTitle>
      <Card>
        <p className="flex gap-2 text-sm text-ink-soft">
          <ShieldCheck size={20} className="shrink-0 text-sage-600" />
          Alle Daten werden ausschliesslich lokal auf diesem Gerät gespeichert. Es gibt keine Cloud-Synchronisation und keine Übertragung an Dritte.
        </p>
        <div className="mt-4 grid gap-2">
          <Button variant="secondary" onClick={doExport}>
            <Download size={18} /> Daten exportieren (Sicherung)
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload size={18} /> Sicherung importieren
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void doImport(f);
              e.target.value = '';
            }}
          />
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={18} /> Alle Daten löschen
          </Button>
        </div>
        <p className="mt-3 text-xs text-ink-faint">Tipp: Exportiere regelmässig eine Sicherung, z. B. einmal pro Woche. Beim Löschen der Browserdaten oder der App gehen lokale Daten sonst verloren.</p>
      </Card>

      <SectionTitle>Wichtiger Hinweis</SectionTitle>
      <Card className="text-sm leading-relaxed text-ink-soft">
        FitCoach ist ein Trainingsbegleiter und kein Medizinprodukt. Die App stellt keine Diagnosen und ersetzt keine ärztliche oder physiotherapeutische Beratung. Bei Schmerzen, Schwellungen, Schwindel, Brustschmerzen oder Atemnot das Training abbrechen und ärztlich abklären lassen – im Notfall 144 wählen.
      </Card>

      <SectionTitle>Geplante Erweiterungen</SectionTitle>
      <Card>
        <p className="mb-3 text-sm text-ink-soft">Noch nicht verfügbar. Vorbereitet in der Architektur; benötigt jeweils:</p>
        <ul className="space-y-2 text-sm">
          {PLANNED_EXTENSIONS.map((x) => (
            <li key={x.name}>
              <span className="font-medium">{x.name}</span>
              <span className="block text-ink-soft">{x.needs}</span>
            </li>
          ))}
        </ul>
      </Card>
      <p className="py-4 text-center text-xs text-ink-faint">FitCoach Version {__APP_VERSION__}</p>

      <Sheet open={section !== null} onClose={() => setSection(null)} title={section ? titles[section] : ''} wide={section === 'plan'}>
        {section === 'personal' && <PersonalFields p={draft} set={set} />}
        {section === 'health' && <HealthFields p={draft} set={set} />}
        {section === 'equipment' && <EquipmentFields p={draft} set={set} />}
        {section === 'plan' && <WeekPlanEditor value={draft.weekPlan} onChange={(w) => set({ weekPlan: w })} />}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => setSection(null)}>
            Abbrechen
          </Button>
          <Button onClick={save}>Speichern</Button>
        </div>
      </Sheet>

      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Alle Daten löschen?">
        <p>
          Profil, Check-ins, Trainings, Messwerte und Anpassungen werden <strong>unwiderruflich</strong> von diesem Gerät gelöscht. Exportiere vorher eine Sicherung, wenn du die Daten behalten möchtest.
        </p>
        <Field label="Zur Bestätigung LÖSCHEN eingeben">
          <input className={inputCls} value={deleteText} onChange={(e) => setDeleteText(e.target.value)} />
        </Field>
        <Button
          variant="danger"
          className="mt-3 w-full"
          disabled={deleteText.trim().toUpperCase() !== 'LÖSCHEN'}
          onClick={async () => {
            await deleteAllData(db);
            setConfirmDelete(false);
            location.reload();
          }}
        >
          Endgültig löschen
        </Button>
      </Sheet>
    </div>
  );
}

function Row({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-beige-50">
      <span>
        <span className="block font-medium">{label}</span>
        <span className="block text-sm text-ink-soft">{value}</span>
      </span>
      <span className="text-ink-faint" aria-hidden>
        ›
      </span>
    </button>
  );
}
