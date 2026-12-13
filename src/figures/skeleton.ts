/**
 * Einfaches 2D-Skelett für schematische Übungsfiguren.
 *
 * Winkelkonvention (Grad): 0 = nach oben, 90 = nach vorne (rechts im Bild),
 * 180 = nach unten, -90 = nach hinten (links im Bild).
 * Die Figur schaut in der Seitenansicht nach rechts.
 */

export type Vec = [number, number];

export const GROUND_Y = 132;

export const LEN = {
  torso: 36,
  neck: 5,
  head: 8,
  upperArm: 19,
  forearm: 17,
  thigh: 26,
  shin: 25,
  foot: 7,
};

export interface Pose {
  /** Position der Hüfte */
  hip: Vec;
  /** Rumpfwinkel (Hüfte → Schulter) */
  torso: number;
  /** Kopfwinkel (Hals → Kopf); Standard: wie Rumpf */
  head?: number;
  /** Krümmung der Wirbelsäule: -1 (hohl) … 1 (rund) */
  curve?: number;
  armN: [number, number];
  armF: [number, number];
  legN: [number, number];
  legF: [number, number];
  /** Optionale Fusswinkel (absolut); Standard: Schienbein - 90 */
  footN?: number;
  footF?: number;
  /** Frontalansicht: Gliedmassen seitlich versetzt */
  front?: boolean;
}

const rad = (deg: number) => (deg * Math.PI) / 180;

export function dir(angle: number): Vec {
  return [Math.sin(rad(angle)), -Math.cos(rad(angle))];
}

export function add(p: Vec, angle: number, len: number): Vec {
  const d = dir(angle);
  return [p[0] + d[0] * len, p[1] + d[1] * len];
}

/** Winkel eines Vektors in unserer Konvention */
export function angleOf(v: Vec): number {
  return (Math.atan2(v[0], -v[1]) * 180) / Math.PI;
}

/**
 * Zwei-Glieder-Inverskinematik: Winkel für Ober- und Unterglied,
 * damit das Ende `target` erreicht. `bend` wählt die Beugerichtung (+1 / -1).
 */
export function ik(from: Vec, target: Vec, l1: number, l2: number, bend: 1 | -1): [number, number] {
  const dx = target[0] - from[0];
  const dy = target[1] - from[1];
  let d = Math.hypot(dx, dy);
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const base = angleOf([dx, dy]);
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const alpha = (Math.acos(Math.min(1, Math.max(-1, cosA))) * 180) / Math.PI;
  const a1 = base + bend * alpha;
  const joint = add(from, a1, l1);
  const a2 = angleOf([target[0] - joint[0], target[1] - joint[1]]);
  return [a1, a2];
}

export interface Joints {
  hip: Vec;
  hipN: Vec;
  hipF: Vec;
  shoulder: Vec;
  shoulderN: Vec;
  shoulderF: Vec;
  spineMid: Vec;
  neck: Vec;
  headC: Vec;
  elbowN: Vec;
  handN: Vec;
  elbowF: Vec;
  handF: Vec;
  kneeN: Vec;
  ankleN: Vec;
  toeN: Vec;
  kneeF: Vec;
  ankleF: Vec;
  toeF: Vec;
}

export function solve(p: Pose): Joints {
  const shoulder = add(p.hip, p.torso, LEN.torso);
  const off = p.front ? 9 : 0;
  const hipOff = p.front ? 6 : 0;
  const shoulderN: Vec = [shoulder[0] + off, shoulder[1]];
  const shoulderF: Vec = [shoulder[0] - off, shoulder[1]];
  const hipN: Vec = [p.hip[0] + hipOff, p.hip[1]];
  const hipF: Vec = [p.hip[0] - hipOff, p.hip[1]];
  const neck = add(shoulder, p.torso, LEN.neck);
  const headC = add(neck, p.head ?? p.torso, LEN.head);
  const mid: Vec = [(p.hip[0] + shoulder[0]) / 2, (p.hip[1] + shoulder[1]) / 2];
  const bulge = (p.curve ?? 0) * 7;
  const spineMid = add(mid, p.torso + 90 * (p.front ? 0 : -1), p.front ? 0 : bulge);
  const elbowN = add(shoulderN, p.armN[0], LEN.upperArm);
  const handN = add(elbowN, p.armN[1], LEN.forearm);
  const elbowF = add(shoulderF, p.armF[0], LEN.upperArm);
  const handF = add(elbowF, p.armF[1], LEN.forearm);
  const kneeN = add(hipN, p.legN[0], LEN.thigh);
  const ankleN = add(kneeN, p.legN[1], LEN.shin);
  const toeN = add(ankleN, p.footN ?? (p.front ? p.legN[1] + 180 : p.legN[1] - 90), p.front ? 3 : LEN.foot);
  const kneeF = add(hipF, p.legF[0], LEN.thigh);
  const ankleF = add(kneeF, p.legF[1], LEN.shin);
  const toeF = add(ankleF, p.footF ?? (p.front ? p.legF[1] + 180 : p.legF[1] - 90), p.front ? 3 : LEN.foot);
  return {
    hip: p.hip, hipN, hipF, shoulder, shoulderN, shoulderF, spineMid, neck, headC,
    elbowN, handN, elbowF, handF, kneeN, ankleN, toeN, kneeF, ankleF, toeF,
  };
}

/** Kürzester Weg zwischen zwei Winkeln */
function lerpAngle(a: number, b: number, t: number): number {
  let d = ((b - a + 540) % 360) - 180;
  if (d === -180 && b > a) d = 180;
  return a + d * t;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function interpolate(a: Pose, b: Pose, t: number): Pose {
  const opt = (x: number | undefined, y: number | undefined, base: number) =>
    x === undefined && y === undefined ? undefined : lerpAngle(x ?? base, y ?? base, t);
  return {
    hip: [lerp(a.hip[0], b.hip[0], t), lerp(a.hip[1], b.hip[1], t)],
    torso: lerpAngle(a.torso, b.torso, t),
    head: opt(a.head, b.head, lerpAngle(a.torso, b.torso, t)),
    curve: lerp(a.curve ?? 0, b.curve ?? 0, t),
    armN: [lerpAngle(a.armN[0], b.armN[0], t), lerpAngle(a.armN[1], b.armN[1], t)],
    armF: [lerpAngle(a.armF[0], b.armF[0], t), lerpAngle(a.armF[1], b.armF[1], t)],
    legN: [lerpAngle(a.legN[0], b.legN[0], t), lerpAngle(a.legN[1], b.legN[1], t)],
    legF: [lerpAngle(a.legF[0], b.legF[0], t), lerpAngle(a.legF[1], b.legF[1], t)],
    footN: opt(a.footN, b.footN, a.legN[1] - 90),
    footF: opt(a.footF, b.footF, a.legF[1] - 90),
    front: t < 0.5 ? a.front : b.front,
  };
}

/* ---------- Hilfen zum Erstellen von Haltungen ---------- */

export interface PoseSpec {
  hip: Vec;
  torso: number | Vec; // Winkel oder Zielpunkt der Schulter
  head?: number;
  curve?: number;
  front?: boolean;
  armN?: [number, number] | { to: Vec; bend?: 1 | -1 };
  armF?: [number, number] | { to: Vec; bend?: 1 | -1 };
  legN?: [number, number] | { to: Vec; bend?: 1 | -1 };
  legF?: [number, number] | { to: Vec; bend?: 1 | -1 };
  footN?: number;
  footF?: number;
}

/** Erstellt eine Pose; Gliedmassen mit `to` werden per IK berechnet. */
export function pose(s: PoseSpec): Pose {
  const torso = typeof s.torso === 'number' ? s.torso : angleOf([s.torso[0] - s.hip[0], s.torso[1] - s.hip[1]]);
  const shoulder = add(s.hip, torso, LEN.torso);
  const off = s.front ? 9 : 0;
  const hipOff = s.front ? 6 : 0;
  const limb = (
    spec: PoseSpec['armN'],
    origin: Vec,
    l1: number,
    l2: number,
    def: [number, number],
    defBend: 1 | -1,
  ): [number, number] => {
    if (!spec) return def;
    if (Array.isArray(spec)) return spec;
    return ik(origin, spec.to, l1, l2, spec.bend ?? defBend);
  };
  return {
    hip: s.hip,
    torso,
    head: s.head,
    curve: s.curve,
    front: s.front,
    armN: limb(s.armN, [shoulder[0] + off, shoulder[1]], LEN.upperArm, LEN.forearm, [180, 180], 1),
    armF: limb(s.armF, [shoulder[0] - off, shoulder[1]], LEN.upperArm, LEN.forearm, [180, 180], 1),
    legN: limb(s.legN, [s.hip[0] + hipOff, s.hip[1]], LEN.thigh, LEN.shin, [180, 180], -1),
    legF: limb(s.legF, [s.hip[0] - hipOff, s.hip[1]], LEN.thigh, LEN.shin, [180, 180], s.front ? 1 : -1),
    footN: s.footN,
    footF: s.footF,
  };
}

/** Hüfthöhe für gestrecktes Stehen auf einer Fläche */
export const standHipY = (surfaceY: number) => surfaceY - LEN.thigh - LEN.shin;
