import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../domain/exercises';
import { poseAt } from './Figure';
import { ANIMATIONS, type AnimSpec } from './poses';
import { solve } from './skeleton';

describe('Figuren', () => {
  it('jede Übung hat eine vorhandene Animation', () => {
    for (const e of EXERCISES) expect(ANIMATIONS[e.anim], e.id).toBeDefined();
  });

  it('jede Animation liefert gültige Posen – auch bei negativer oder ungültiger Zeit', () => {
    for (const [key, raw] of Object.entries(ANIMATIONS)) {
      const spec = raw as AnimSpec;
      for (const t of [-0.016, -5, 0, 0.7, 1.5, 2.999, 3, 47.3, Number.NaN]) {
        for (const period of [0.1, 2, 3, 4.5]) {
          const p = poseAt(spec, t, period);
          expect(p, `${key} t=${t}`).toBeDefined();
          const j = solve(p);
          for (const v of Object.values(j)) {
            expect(Number.isFinite(v[0]) && Number.isFinite(v[1]), `${key} t=${t}`).toBe(true);
          }
        }
      }
    }
  });
});
