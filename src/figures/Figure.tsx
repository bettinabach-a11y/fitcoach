import { useEffect, useRef, useState } from 'react';
import { ANIMATIONS, type AnimKey, type AnimSpec, type Props } from './poses';
import { GROUND_Y, interpolate, solve, type Joints, type Pose, type Vec } from './skeleton';

const NEAR = '#3f5a44';
const FAR = '#9db3a0';
const PROP = '#c9bfae';
const PROP_DARK = '#a89c87';

const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

/** Berechnet die Pose zu einem Zeitpunkt (Sekunden) */
export function poseAt(spec: AnimSpec, seconds: number, period: number): Pose {
  const f = spec.frames;
  const s = Number.isFinite(seconds) ? seconds : 0;
  if (spec.mode === 'hold' || f.length < 2) {
    const t = ease((Math.sin((s / 4) * Math.PI * 2) + 1) / 2);
    return interpolate(f[0], f[1] ?? f[0], t);
  }
  const p = Math.max(0.4, Number.isFinite(period) ? period : 3);
  const phase = (((s % p) + p) % p) / p; // 0..1 pro Wiederholung, auch bei negativer Zeit
  const seq = spec.mode === 'pingpong' ? [...f, ...f.slice(0, -1).reverse()] : [...f, f[0]];
  const segs = seq.length - 1;
  const x = phase * segs;
  const i = Math.max(0, Math.min(segs - 1, Math.floor(x)));
  return interpolate(seq[i], seq[i + 1], ease(x - i));
}

function line(a: Vec, b: Vec, color: string, w: number, key: string) {
  return <line key={key} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={w} strokeLinecap="round" />;
}

function Limbs({ j, side }: { j: Joints; side: 'N' | 'F' }) {
  const c = side === 'N' ? NEAR : FAR;
  const s = side === 'N' ? j.shoulderN : j.shoulderF;
  const e = side === 'N' ? j.elbowN : j.elbowF;
  const h = side === 'N' ? j.handN : j.handF;
  const hp = side === 'N' ? j.hipN : j.hipF;
  const k = side === 'N' ? j.kneeN : j.kneeF;
  const a = side === 'N' ? j.ankleN : j.ankleF;
  const t = side === 'N' ? j.toeN : j.toeF;
  return (
    <g>
      {line(hp, k, c, 7, 'th')}
      {line(k, a, c, 6, 'sh')}
      {line(a, t, c, 5, 'ft')}
      {line(s, e, c, 6, 'ua')}
      {line(e, h, c, 5, 'fa')}
    </g>
  );
}

function Weight({ at, kind, color }: { at: Vec; kind: 'bottle' | 'dumbbell'; color: string }) {
  if (kind === 'bottle') {
    return <rect x={at[0] - 2.5} y={at[1] - 6} width={5} height={11} rx={1.8} fill="#9fc3d6" stroke={color} strokeWidth={0.8} />;
  }
  return (
    <g>
      <line x1={at[0] - 5} y1={at[1]} x2={at[0] + 5} y2={at[1]} stroke="#555" strokeWidth={2} />
      <rect x={at[0] - 7} y={at[1] - 3.5} width={3} height={7} rx={1} fill="#666" />
      <rect x={at[0] + 4} y={at[1] - 3.5} width={3} height={7} rx={1} fill="#666" />
    </g>
  );
}

function Background({ props }: { props?: Props }) {
  if (!props) return null;
  const out: React.ReactNode[] = [];
  if (props.mat) out.push(<rect key="mat" x={30} y={GROUND_Y - 2} width={140} height={3} rx={1.5} fill="#cfdccf" />);
  if (props.wall !== undefined) {
    out.push(<rect key="wall" x={props.wall} y={20} width={6} height={GROUND_Y - 20} fill={PROP} />);
  }
  if (props.bellicon) {
    out.push(
      <g key="bel">
        <line x1={68} y1={118} x2={64} y2={GROUND_Y} stroke={PROP_DARK} strokeWidth={3} strokeLinecap="round" />
        <line x1={132} y1={118} x2={136} y2={GROUND_Y} stroke={PROP_DARK} strokeWidth={3} strokeLinecap="round" />
        <line x1={100} y1={119} x2={100} y2={GROUND_Y} stroke={PROP_DARK} strokeWidth={3} strokeLinecap="round" />
        <ellipse cx={100} cy={116} rx={40} ry={4.5} fill="#e7dfcf" stroke={PROP_DARK} strokeWidth={2} />
      </g>,
    );
  }
  if (props.chair) {
    const { x, back } = props.chair;
    const seatY = 111;
    const bx = back === 'left' ? x : x + 30;
    out.push(
      <g key="chair" stroke={PROP_DARK} strokeWidth={3} strokeLinecap="round">
        <line x1={x} y1={seatY} x2={x + 30} y2={seatY} />
        <line x1={x + 2} y1={seatY} x2={x + 2} y2={GROUND_Y} />
        <line x1={x + 28} y1={seatY} x2={x + 28} y2={GROUND_Y} />
        <line x1={bx} y1={seatY} x2={bx} y2={80} />
      </g>,
    );
  }
  return <g>{out}</g>;
}

export function FigureSvg({ p, props, mirrored = false, className }: { p: Pose; props?: Props; mirrored?: boolean; className?: string }) {
  const j = solve(p);
  const neckBase = j.shoulder;
  const torsoPath = `M ${j.hip[0]} ${j.hip[1]} Q ${j.spineMid[0]} ${j.spineMid[1]} ${neckBase[0]} ${neckBase[1]}`;
  return (
    <svg viewBox="0 0 200 150" className={className} role="img" aria-hidden="true">
      <g transform={mirrored ? 'translate(200 0) scale(-1 1)' : undefined}>
        <line x1={10} y1={GROUND_Y + 1.5} x2={190} y2={GROUND_Y + 1.5} stroke="#e4ddd0" strokeWidth={2} />
        <Background props={props} />
        <Limbs j={j} side="F" />
        {props?.weights && <Weight at={j.handF} kind={props.weights} color={FAR} />}
        <path d={torsoPath} stroke={NEAR} strokeWidth={9} fill="none" strokeLinecap="round" />
        {line(j.shoulder, j.neck, NEAR, 6, 'neck')}
        <circle cx={j.headC[0]} cy={j.headC[1]} r={8} fill={NEAR} />
        <Limbs j={j} side="N" />
        {props?.weights && <Weight at={j.handN} kind={props.weights} color={NEAR} />}
        {props?.band === 'hands' && line(j.handN, j.handF, '#d08770', 2, 'band')}
        {props?.band === 'feet' && (
          <g>
            {line(j.handN, j.toeN, '#d08770', 1.6, 'b1')}
            {line(j.handF, j.toeF, '#d08770', 1.6, 'b2')}
          </g>
        )}
        {Array.isArray(props?.band) && (
          <g>
            <circle cx={props.band[0]} cy={props.band[1]} r={2.5} fill="#d08770" />
            {line(j.handN, props.band as Vec, '#d08770', 1.8, 'b3')}
          </g>
        )}
        {props?.bandKnees && line(j.kneeN, j.kneeF, '#d08770', 3, 'bk')}
      </g>
    </svg>
  );
}

/**
 * Animierte Übungsfigur. `period` = Sekunden pro Wiederholung.
 */
export function ExerciseFigure({
  anim,
  playing = true,
  period = 3,
  mirrored = false,
  className = 'w-full h-full',
}: {
  anim: AnimKey;
  playing?: boolean;
  period?: number;
  mirrored?: boolean;
  className?: string;
}) {
  const spec = ANIMATIONS[anim] as AnimSpec;
  const [t, setT] = useState(0);
  const elapsed = useRef(0);
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (!playing || reduced) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      elapsed.current += Math.max(0, now - last) / 1000;
      last = now;
      setT(elapsed.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, reduced]);

  useEffect(() => {
    elapsed.current = 0;
    setT(0);
  }, [anim]);

  // Bei reduzierter Bewegung: Endposition zeigen (Bewegungsziel)
  const p = reduced ? poseAt(spec, period / 2, period) : poseAt(spec, t, period);
  return <FigureSvg p={p} props={spec.props} mirrored={mirrored} className={className} />;
}
