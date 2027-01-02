// Merkt sich, wo du in einer Erklärung aufgehört hast. Kommt etwas dazwischen oder beendet iOS die App,
// geht es beim nächsten Öffnen an derselben Stelle weiter.
import { einstellungen, setze } from './einstellungen.js';

const HOECHSTENS = 20; // so viele angefangene Erklärungen
const NOCH_OFFEN = 6 * 60 * 60 * 1000; // Danach beginnt die App wieder mit dem Feed.
const sichere = (neu) => setze(neu).catch((fehler) => console.error(fehler));

export const leseortVon = (id) => einstellungen.leseorte.find((ort) => ort.id === id)?.abschnitt ?? 0;

// abschnitt: Nummer des Absatzes ganz oben auf dem Bildschirm. 0 heißt: am Anfang oder fertig gelesen.
export function merkeLeseort(id, abschnitt) {
  if (abschnitt === leseortVon(id)) return;
  const andere = einstellungen.leseorte.filter((ort) => ort.id !== id);
  sichere({ leseorte: abschnitt > 0 ? [{ id, abschnitt, am: Date.now() }, ...andere].slice(0, HOECHSTENS) : andere });
}

export const merkeOffen = (id) => sichere({ offeneErklaerung: id && { id, am: Date.now() } });

// Die Erklärung, die beim letzten Mal noch offen war, als die App beendet wurde.
export function zuletztOffene(karten) {
  const { id, am } = einstellungen.offeneErklaerung ?? {};
  return Date.now() - am < NOCH_OFFEN ? karten.find((karte) => karte.id === id) : undefined;
}
