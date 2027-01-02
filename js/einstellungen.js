// Einstellungen der App und kleine Merker.
import { lies, speichere } from './speicher.js';

export const einstellungen = {
  name: 'app',
  kartenProRunde: 14,
  wiederholungen: true, // „Weißt du noch?“ im Feed
  fakten: true, // Faktenstapel im Feed
  woerter: true, // Wörter und Redewendungen im Feed
  raetsel: true, // „Echt oder erfunden?“ im Feed
  vorlesetempo: 1, // 1 = normal
  stimmen: {}, // ausgesuchte Stimmen beim Vorlesen: { de, en }
  sortierung: 'neu', // Reihenfolge der gelesenen Artikel, siehe bibliothek.js
  rundenNr: 0,
  letzteErste: [], // ids der Karten, mit denen die letzten Runden begonnen haben
  backupAm: null,
  wunschErinnertAm: null, // wann der Feed zuletzt an offene Wünsche erinnert hat
  ablage: null, // automatische Übertragung der Wünsche: { schluessel, stand (zuletzt übertragen), problem }, siehe uebertragung.js
  entwurf: null, // angefangener eigener Eintrag: { id, werte }, siehe eigenes.js
  leseorte: [], // angefangene Erklärungen, die neueste zuerst: [{ id, abschnitt, am }], siehe leseort.js
  offeneErklaerung: null, // die Erklärung, die gerade offen ist: { id, am }
  offenesOriginal: null, // id der Karte, deren Originalartikel gerade offen ist
};

export async function ladeEinstellungen() {
  Object.assign(einstellungen, await lies('einstellungen', 'app'));
}

export function setze(neu) {
  Object.assign(einstellungen, neu);
  return speichere('einstellungen', [{ ...einstellungen }]);
}
