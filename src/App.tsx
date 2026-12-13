import { Apple, Dumbbell, Home, LineChart, UserRound } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { db } from './data/db';
import { useLive } from './data/hooks';
import { Onboarding } from './features/Onboarding';
import { ProfilePage } from './features/ProfilePage';
import { Today } from './features/Today';
import { TrainingFlow, type TrainingTarget } from './features/TrainingFlow';
import { TrainingPage } from './features/TrainingPage';
import { cx } from './ui/kit';

// Seiten mit Diagrammen erst bei Bedarf laden (kleinerer Start-Download)
const NutritionPage = lazy(() => import('./features/NutritionPage').then((m) => ({ default: m.NutritionPage })));
const ProgressPage = lazy(() => import('./features/ProgressPage').then((m) => ({ default: m.ProgressPage })));

type Tab ='heute' | 'training' | 'ernaehrung' | 'fortschritt' | 'profil';

const TABS: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'heute', label: 'Heute', icon: Home },
  { id: 'training', label: 'Training', icon: Dumbbell },
  { id: 'ernaehrung', label: 'Ernährung', icon: Apple },
  { id: 'fortschritt', label: 'Fortschritt', icon: LineChart },
  { id: 'profil', label: 'Profil', icon: UserRound },
];

const readHash = (): Tab => {
  const h = location.hash.replace('#', '') as Tab;
  return TABS.some((t) => t.id === h) ? h : 'heute';
};

export function App() {
  const profile = useLive(async () => (await db.profile.get('me')) ?? null, []);
  const [tab, setTab] = useState<Tab>(readHash);
  const [training, setTraining] = useState<TrainingTarget | null>(null);

  useEffect(() => {
    const on = () => setTab(readHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const go = (t: Tab) => {
    if (location.hash !== `#${t}`) history.pushState(null, '', `#${t}`);
    setTab(t);
    window.scrollTo({ top: 0 });
  };

  if (profile === undefined) return <div className="p-8 text-ink-soft">Lade …</div>;
  if (profile === null) return <Onboarding onDone={() => go('heute')} />;

  return (
    <div className="mx-auto min-h-dvh max-w-5xl md:flex">
      {/* Seitennavigation ab Tablet-Querformat */}
      <nav className="hidden w-56 shrink-0 flex-col gap-1 px-3 pt-8 md:flex" aria-label="Hauptnavigation">
        <div className="mb-6 px-3 text-xl font-semibold text-sage-800">FitCoach</div>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => go(id)} aria-current={tab === id ? 'page' : undefined} className={cx('flex min-h-12 items-center gap-3 rounded-2xl px-3 text-left font-medium', tab === id ? 'bg-sage-100 text-sage-800' : 'text-ink-soft hover:bg-beige-100')}>
            <Icon size={22} /> {label}
          </button>
        ))}
      </nav>

      <main className="flex-1 px-4 pb-28 pt-safe md:pb-10 md:pt-6">
        <div className="mx-auto max-w-3xl">
          {tab === 'heute' && <Today profile={profile} onStart={setTraining} />}
          {tab === 'training' && <TrainingPage profile={profile} onStart={setTraining} />}
          <Suspense fallback={<div className="p-6 text-ink-soft">Lade …</div>}>
            {tab === 'ernaehrung' && <NutritionPage profile={profile} />}
            {tab === 'fortschritt' && <ProgressPage profile={profile} />}
          </Suspense>
          {tab === 'profil' && <ProfilePage profile={profile} />}
        </div>
      </main>

      {/* Untere Navigation (iPhone / schmale Fenster) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-beige-200 bg-white/95 backdrop-blur pb-safe md:hidden" aria-label="Hauptnavigation">
        <div className="mx-auto grid max-w-xl grid-cols-5">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => go(id)} aria-current={tab === id ? 'page' : undefined} className={cx('flex min-h-16 flex-col items-center justify-center gap-1 text-[0.72rem] font-medium', tab === id ? 'text-sage-700' : 'text-ink-faint')}>
              <Icon size={24} strokeWidth={tab === id ? 2.4 : 1.8} />
              {label}
            </button>
          ))}
        </div>
      </nav>

      {training && <TrainingFlow target={training} profile={profile} onClose={() => setTraining(null)} />}
    </div>
  );
}
