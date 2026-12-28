// Eine Sammlung hält ein Lager der Datenbank zusätzlich im Arbeitsspeicher.
// So kann die Anzeige sofort lesen, und gespeichert wird im Hintergrund.
import { liesAlle, loesche, speichere } from './speicher.js';

export function baueSammlung(lager) {
  const eintraege = new Map();
  return {
    async lade() {
      eintraege.clear();
      for (const eintrag of await liesAlle(lager)) eintraege.set(eintrag.id, eintrag);
    },
    hole: (id) => eintraege.get(id),
    alle: () => [...eintraege.values()],
    // Ergänzt oder ändert Felder. "geaendert" hilft beim Zusammenführen von Backups.
    aendere(id, neu) {
      const eintrag = { ...eintraege.get(id), ...neu, id, geaendert: Date.now() };
      eintraege.set(id, eintrag);
      return speichere(lager, [eintrag]);
    },
    entferne(id) {
      eintraege.delete(id);
      return loesche(lager, id);
    },
  };
}
