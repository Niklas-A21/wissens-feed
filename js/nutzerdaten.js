// Was du mit einer Karte gemacht hast: gezeigt, umgedreht, gelesen, gemerkt, bewertet.
//
// Felder pro Karte: id, zuletztGezeigt, anzahlGezeigt, umgedreht, gelesen, gemerkt,
// bewertung ("mehr", "weniger" oder null)
import { aendere, liesAlle } from './speicher.js';

// Kopie im Arbeitsspeicher, damit die Anzeige nicht auf die Datenbank warten muss.
const daten = new Map();

export async function ladeNutzerdaten() {
  for (const eintrag of await liesAlle('nutzerdaten')) daten.set(eintrag.id, eintrag);
}

export const datenZu = (id) => daten.get(id);

// Beispiel: merkeZurKarte(id, { gemerkt: true })
export async function merkeZurKarte(id, neu) {
  daten.set(id, { ...daten.get(id), ...neu, id });
  await aendere('nutzerdaten', id, (alt) => ({ ...alt, ...neu, id }));
}
