// Was du mit einer Karte gemacht hast.
//
// Felder: zuletztGezeigt, umgedreht, bewertung ("mehr"/"weniger"), notiz,
// vorbei: an wie vielen Tagen du die Karte weggewischt hast, ohne sie umzudrehen
// Zeitpunkte (oder leer): erklaerungGelesen, originalGeoeffnet, originalGelesen,
// spaeter (Original für später aufgehoben)
// lesungen: jedes Mal, wenn du etwas gelesen hast, [{ am, was: "erklaerung" oder "original" }]
// eigen: nur bei eigenen Einträgen, { ausgebaut }. Die Notizen dazu stehen im Feld notiz.
// sterne: deine Bewertung von 0,5 bis 5, sterneAm: wann du sie vergeben hast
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

const PAUSE = 6 * 60 * 60 * 1000; // Kurz nochmal hineinschauen zählt nicht als neues Lesen.

export function merkeLesung(id, was) {
  const daten = datenZu(id);
  const jetzt = Date.now();
  const lesungen = lesungenVon(daten);
  const geradeErst = lesungen.some((lesung) => lesung.was === was && jetzt - lesung.am < PAUSE);
  const feld = was === 'original' ? 'originalGelesen' : 'erklaerungGelesen';
  return merkeZurKarte(id, { [feld]: daten[feld] || jetzt, lesungen: geradeErst ? lesungen : [...lesungen, { am: jetzt, was }] });
}

// Vor dieser Funktion gab es nur einen Zeitpunkt pro Art, daraus wird je eine Lesung.
export function lesungenVon({ lesungen, erklaerungGelesen, originalGelesen }) {
  return lesungen ?? [
    erklaerungGelesen && { am: erklaerungGelesen, was: 'erklaerung' },
    originalGelesen && { am: originalGelesen, was: 'original' },
  ].filter(Boolean);
}

export const vergissLesungen = (id) =>
  merkeZurKarte(id, { erklaerungGelesen: null, originalGelesen: null, lesungen: [], sterne: null, sterneAm: null });

export const istEigen = (daten) => Boolean(daten.eigen);
export const vergissKarte = sammlung.entferne;

export const istGelesen = (daten) => Boolean(daten.erklaerungGelesen || daten.originalGelesen);
