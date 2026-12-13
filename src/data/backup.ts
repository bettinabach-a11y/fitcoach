/**
 * Export, Import und vollständiges Löschen der persönlichen Daten.
 */
import type { FitDB } from './db';

export const BACKUP_FORMAT = 'fitcoach-backup';
export const BACKUP_VERSION = 1;

const TABLES = ['profile', 'coach', 'checkIns', 'sessions', 'adaptations', 'body', 'nutrition'] as const;
type TableName = (typeof TABLES)[number];

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  data: Record<TableName, unknown[]>;
}

export async function exportData(db: FitDB): Promise<Backup> {
  const data = {} as Record<TableName, unknown[]>;
  for (const t of TABLES) data[t] = await db.table(t).toArray();
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data };
}

export class BackupError extends Error {}

/** Prüft eine Sicherungsdatei, bevor etwas überschrieben wird */
export function validateBackup(raw: unknown): Backup {
  if (!raw || typeof raw !== 'object') throw new BackupError('Die Datei enthält keine gültigen Daten.');
  const b = raw as Partial<Backup>;
  if (b.format !== BACKUP_FORMAT) throw new BackupError('Das ist keine FitCoach-Sicherung.');
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION) {
    throw new BackupError('Die Sicherung stammt aus einer neueren App-Version.');
  }
  if (!b.data || typeof b.data !== 'object') throw new BackupError('Die Sicherung ist unvollständig.');
  for (const t of TABLES) {
    const rows = (b.data as Record<string, unknown>)[t];
    if (rows !== undefined && !Array.isArray(rows)) throw new BackupError(`Ungültiger Datenbereich: ${t}`);
    for (const r of (rows as unknown[]) ?? []) {
      if (!r || typeof r !== 'object' || typeof (r as { id?: unknown }).id !== 'string') {
        throw new BackupError(`Ungültiger Eintrag im Bereich ${t}.`);
      }
    }
  }
  const profile = (b.data as Record<string, unknown[]>).profile;
  if (!profile?.length) throw new BackupError('Die Sicherung enthält kein Profil.');
  return b as Backup;
}

/** Ersetzt alle lokalen Daten durch die Sicherung (in einer Transaktion) */
export async function importData(db: FitDB, raw: unknown): Promise<void> {
  const backup = validateBackup(raw);
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) {
      await db.table(t).clear();
      const rows = backup.data[t] ?? [];
      if (rows.length) await db.table(t).bulkPut(rows);
    }
  });
}

/** Löscht sämtliche Daten dieser App auf dem Gerät */
export async function deleteAllData(db: FitDB): Promise<void> {
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) await db.table(t).clear();
  });
  try {
    localStorage.clear();
  } catch {
    /* ignorieren */
  }
}

export function downloadJson(obj: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
