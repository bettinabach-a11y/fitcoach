import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';

/**
 * Reaktive Abfrage: aktualisiert sich automatisch, wenn sich die Daten ändern.
 * Liefert `undefined`, solange noch geladen wird.
 */
export function useLive<T>(query: () => Promise<T> | T, deps: unknown[] = []): T | undefined {
  const [value, setValue] = useState<T | undefined>(undefined);
  useEffect(() => {
    const sub = liveQuery(query).subscribe({
      next: (v) => setValue(v),
      error: (e) => console.error('Datenbankfehler', e),
    });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}
