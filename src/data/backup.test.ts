import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { FitDB } from './db';
import { BackupError, deleteAllData, exportData, importData, validateBackup } from './backup';
import { testProfile, checkIn } from '../domain/testutil';

describe('Datensicherung', () => {
  it('exportiert und importiert alle Daten verlustfrei', async () => {
    const a = new FitDB('test-a');
    await a.profile.put(testProfile());
    await a.checkIns.put(checkIn('2026-12-14', { kneePain: 3 }));
    const backup = await exportData(a);

    const b = new FitDB('test-b');
    await importData(b, JSON.parse(JSON.stringify(backup)));
    expect((await b.profile.get('me'))?.name).toBe('Test');
    expect((await b.checkIns.toArray())[0].kneePain).toBe(3);
  });

  it('weist ungültige Dateien ab, ohne Daten zu verändern', async () => {
    const c = new FitDB('test-c');
    await c.profile.put(testProfile());
    await expect(importData(c, { foo: 1 })).rejects.toBeInstanceOf(BackupError);
    expect(await c.profile.count()).toBe(1);
    expect(() => validateBackup({ format: 'fitcoach-backup', version: 1, data: { profile: [] } })).toThrow(/kein Profil/);
  });

  it('löscht sämtliche Daten', async () => {
    const d = new FitDB('test-d');
    await d.profile.put(testProfile());
    await d.checkIns.put(checkIn('2026-12-14'));
    await deleteAllData(d);
    expect(await d.profile.count()).toBe(0);
    expect(await d.checkIns.count()).toBe(0);
  });
});
