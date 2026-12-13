import { X } from 'lucide-react';
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export function Card({ children, className, ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(60,50,30,0.08)] ring-1 ring-beige-200', className)} {...rest}>
      {children}
    </div>
  );
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'md' | 'lg' | 'sm' }) {
  const base = 'inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed';
  const sizes = { sm: 'min-h-10 px-3 text-sm', md: 'min-h-12 px-5 text-base', lg: 'min-h-16 px-6 text-lg' };
  const variants: Record<Variant, string> = {
    primary: 'bg-sage-600 text-white hover:bg-sage-700 active:bg-sage-800',
    secondary: 'bg-white text-sage-800 ring-1 ring-sage-300 hover:bg-sage-50',
    soft: 'bg-sage-100 text-sage-800 hover:bg-sage-200',
    ghost: 'text-sage-700 hover:bg-sage-50',
    danger: 'bg-white text-alert-700 ring-1 ring-alert-200 hover:bg-alert-50',
  };
  return (
    <button className={cx(base, sizes[size], variants[variant], className)} {...rest}>
      {children}
    </button>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 mt-6 flex items-center justify-between px-1">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-soft">{children}</h2>
      {action}
    </div>
  );
}

export function ProgressBar({ value, className, label }: { value: number; className?: string; label?: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className={cx('h-2.5 w-full overflow-hidden rounded-full bg-beige-200', className)} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} aria-label={label}>
      <div className="h-full rounded-full bg-sage-500 transition-[width] duration-500" style={{ width: `${v * 100}%` }} />
    </div>
  );
}

export function Notice({ tone = 'info', children, icon }: { tone?: 'info' | 'warn' | 'alert'; children: ReactNode; icon?: ReactNode }) {
  const tones = {
    info: 'bg-sage-50 text-sage-900 ring-sage-200',
    warn: 'bg-warn-50 text-warn-700 ring-warn-200',
    alert: 'bg-alert-50 text-alert-700 ring-alert-200',
  };
  return (
    <div className={cx('flex gap-3 rounded-2xl p-4 text-[0.95rem] leading-relaxed ring-1', tones[tone])} role={tone === 'alert' ? 'alert' : 'status'}>
      {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
      <div>{children}</div>
    </div>
  );
}

/** Auswahl 1–5 (oder beliebiger Bereich) mit grossen Tasten */
export function ScaleInput({
  value,
  onChange,
  min = 1,
  max = 5,
  labels,
  ariaLabel,
  tone,
}: {
  value: number | null;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  labels?: [string, string];
  ariaLabel: string;
  tone?: (v: number) => string;
}) {
  const vals = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <div>
      <div role="radiogroup" aria-label={ariaLabel} className="flex gap-1.5">
        {vals.map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={value === v}
            onClick={() => onChange(v)}
            className={cx(
              'min-h-12 flex-1 rounded-xl text-base font-semibold ring-1 transition-colors',
              value === v ? cx('text-white ring-transparent', tone ? tone(v) : 'bg-sage-600') : 'bg-white text-ink ring-beige-300 hover:bg-beige-100',
            )}
          >
            {v}
          </button>
        ))}
      </div>
      {labels && (
        <div className="mt-1 flex justify-between text-xs text-ink-soft">
          <span>{labels[0]}</span>
          <span>{labels[1]}</span>
        </div>
      )}
    </div>
  );
}

export const painTone = (v: number) => (v <= 3 ? 'bg-sage-600' : v <= 5 ? 'bg-[#b9893a]' : 'bg-alert-600');

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-3">
      <span>
        <span className="block font-medium">{label}</span>
        {description && <span className="mt-0.5 block text-sm text-ink-soft">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-8 w-14 rounded-full bg-beige-300 transition-colors peer-checked:bg-sage-600 peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-sage-400" />
        <span className="absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform peer-checked:translate-x-6" />
      </span>
    </label>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block py-2">
      <span className="mb-1 block text-sm font-medium text-ink-soft">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-faint">{hint}</span>}
    </label>
  );
}

export const inputCls =
  'w-full min-h-12 rounded-xl bg-white px-3 text-base ring-1 ring-beige-300 focus:outline-none focus:ring-2 focus:ring-sage-400';

export function NumberInput({ value, onChange, step = 1, min, max, unit }: { value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; unit?: string }) {
  return (
    <div className="flex items-center gap-2">
      <input
        type="number"
        inputMode="decimal"
        className={inputCls}
        value={Number.isFinite(value) ? value : ''}
        step={step}
        min={min}
        max={max}
        onChange={(e) => {
          const v = parseFloat(e.target.value.replace(',', '.'));
          if (!Number.isNaN(v)) onChange(v);
        }}
      />
      {unit && <span className="shrink-0 text-ink-soft">{unit}</span>}
    </div>
  );
}

/** Vollbild-Dialog (mobil) bzw. zentrierter Dialog (Desktop) */
export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx('flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-beige-50 shadow-xl sm:rounded-3xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-beige-200 px-5 py-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-full p-2 text-ink-soft hover:bg-beige-100" aria-label="Schliessen">
            <X size={22} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 pb-safe">{children}</div>
      </div>
    </div>
  );
}

export function Stat({ label, value, sub, icon }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-sm text-ink-soft">
        {icon}
        <span>{label}</span>
      </div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      {sub && <div className="mt-1 text-sm text-ink-soft">{sub}</div>}
    </Card>
  );
}
