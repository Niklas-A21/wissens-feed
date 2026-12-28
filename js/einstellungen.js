// Einstellungen der App und kleine Merker.
import { lies, speichere } from './speicher.js';

export const einstellungen = {
  name: 'app',
  sprache: 'de', // Texte zu englischen Artikeln: "de" oder "en"
  rundengroesse: 8,
  wiederholungen: true, // „Weißt du noch?“ im Feed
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
