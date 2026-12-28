// Einstellungen der App und kleine Merker.
import { lies, speichere } from './speicher.js';

export const einstellungen = {
  name: 'app',
  rundengroesse: 8,
  wiederholungen: true, // „Weißt du noch?“ im Feed
  fakten: true, // Faktenstapel im Feed
  vorlesetempo: 1, // 1 = normal
  sortierung: 'neu', // Reihenfolge der gelesenen Artikel, siehe bibliothek.js
  rundenNr: 0,
  backupAm: null,
  offenesOriginal: null, // id der Karte, deren Originalartikel gerade offen ist
};

export async function ladeEinstellungen() {
  Object.assign(einstellungen, await lies('einstellungen', 'app'));
}

export function setze(neu) {
  Object.assign(einstellungen, neu);
  return speichere('einstellungen', [{ ...einstellungen }]);
}
