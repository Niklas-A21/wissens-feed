// Was du mit einer Karte gemacht hast.
//
// Felder: zuletztGezeigt, anzahlGezeigt, umgedreht, bewertung ("mehr"/"weniger"), notiz.
// Zeitpunkte (oder leer): erklaerungGelesen, originalGeoeffnet, originalGelesen,
// spaeter (Original für später aufgehoben)
import { baueSammlung } from './sammlung.js';

const sammlung = baueSammlung('nutzerdaten');

export async function ladeNutzerdaten() {
  await sammlung.lade();
  // Frühere Versionen kannten nur „Merken“. Das heißt jetzt „Später lesen“.
  for (const { id, gemerkt, spaeter } of sammlung.alle()) {
    if (gemerkt && spaeter === undefined) await sammlung.aendere(id, { spaeter: Date.now(), gemerkt: undefined });
  }
}

export const datenZu = (id) => sammlung.hole(id) ?? {};
export const alleNutzerdaten = sammlung.alle;

// Beispiel: merkeZurKarte(id, { umgedreht: true })
export const merkeZurKarte = sammlung.aendere;

export const istGelesen = (daten) => Boolean(daten.erklaerungGelesen || daten.originalGelesen);
