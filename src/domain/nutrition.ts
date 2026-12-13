/**
 * Ernährungs-Richtwerte. Alle Werte sind Schätzungen auf Basis anerkannter
 * Formeln und ersetzen keine individuelle Ernährungsberatung.
 *
 * - Grundumsatz: Mifflin-St Jeor (1990)
 * - Aktivitätsfaktor 1,4 (leicht aktiv, regelmässiges kurzes Training)
 * - Protein: 1,0–1,2 g/kg gilt für ältere Erwachsene als Minimum zum Muskelerhalt;
 *   beim Abnehmen mit Krafttraining werden 1,2–1,5 g/kg empfohlen
 * - Calcium: 1000 mg/Tag für Erwachsene (Schweizer Empfehlung), Präparate mitzählen
 * - Flüssigkeit: ca. 30–35 ml/kg Körpergewicht
 */
import type { Profile } from './types';

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  kcal: number;
  deficit: number;
  proteinMin: number;
  proteinMax: number;
  proteinTarget: number;
  calciumMg: number;
  waterMin: number;
  waterMax: number;
  notes: string[];
}

const round = (v: number, step: number) => Math.round(v / step) * step;

export function bmr(p: Pick<Profile, 'sex' | 'age' | 'heightCm' | 'weightKg'>): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return Math.round(p.sex === 'female' ? base - 161 : base + 5);
}

export function nutritionTargets(p: Pick<Profile, 'sex' | 'age' | 'heightCm' | 'weightKg' | 'targetLossPerWeek'>): NutritionTargets {
  const notes: string[] = [];
  const b = bmr(p);
  const tdee = Math.round(b * 1.4);
  // 1 kg Körperfett ≈ 7700 kcal; Defizit auf max. 500 kcal begrenzt
  let deficit = Math.min(500, Math.max(0, Math.round((p.targetLossPerWeek * 7700) / 7)));
  const floor = Math.max(b, p.sex === 'female' ? 1400 : 1600);
  let kcal = tdee - deficit;
  if (kcal < floor) {
    kcal = floor;
    deficit = Math.max(0, tdee - kcal);
    notes.push('Das Kalorienziel wurde nach unten begrenzt, damit du nicht unter deinen Grundumsatz fällst (Muskel- und Knochenschutz).');
  }
  const proteinMin = Math.round(p.weightKg * 1.2);
  const proteinMax = Math.round(p.weightKg * 1.5);
  return {
    bmr: b,
    tdee,
    kcal: round(kcal, 10),
    deficit,
    proteinMin,
    proteinMax,
    proteinTarget: round((proteinMin + proteinMax) / 2, 5),
    calciumMg: 1000,
    waterMin: round(p.weightKg * 30, 100),
    waterMax: round(p.weightKg * 35, 100),
    notes,
  };
}

/** Grobe Proteinportionen (Schätzwerte, je ca. 20 g Protein) */
export const PROTEIN_PORTION_G = 20;
export const PROTEIN_EXAMPLES = [
  '200 g Magerquark (ca. 24 g)',
  '250 g Skyr / Joghurt nature (ca. 20–25 g)',
  '3 Eier (ca. 20 g)',
  '100 g Poulet, Fisch oder Tofu (ca. 20–25 g)',
  '150 g Linsen gekocht + 30 g Käse (ca. 20 g)',
  '200 g Hüttenkäse (ca. 24 g)',
];

/** Calciumportionen (Schätzwerte, je ca. 250–300 mg) */
export const CALCIUM_PORTION_MG = 300;
export const CALCIUM_EXAMPLES = [
  '2,5 dl Milch oder angereicherter Pflanzendrink (ca. 300 mg)',
  '30 g Hartkäse, z. B. Emmentaler (ca. 300 mg)',
  '180 g Joghurt nature (ca. 250 mg)',
  '5 dl calciumreiches Mineralwasser (je nach Sorte 150–300 mg)',
];
