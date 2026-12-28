// Holt Karten in die App und stellt sie den anderen Modulen bereit.
import { speichereFakten } from './fakten.js';
import { pruefeDatei } from './kartenpruefung.js';
import { liesAlle, speichere } from './speicher.js';
import { speichereZeitpunkte } from './zeitpunkte.js';

const ORDNER = 'inhalte/';

export const alleKarten = () => liesAlle('karten');

// Lädt alle Dateien, die in inhalte/index.json stehen.
// Neue Karten kommen dazu, Karten mit gleicher id werden aktualisiert.
// Gibt eine Liste mit Problemen zurück, leer heißt: alles gut.
export async function ladeKartenVonDerSeite() {
  let dateien;
  try {
    dateien = await holeJson('index.json');
  } catch (fehler) {
    // Ohne Internet ist das normal, dann gelten einfach die gespeicherten Karten.
    return fehler instanceof KeineVerbindung ? [] : [`index.json: ${fehler.message}`];
  }
  if (!Array.isArray(dateien) || !dateien.every((name) => typeof name === 'string')) {
    return ['index.json: Hier muss eine Liste mit Dateinamen stehen.'];
  }

  const ergebnisse = await Promise.all(dateien.map(ladeDatei));
  // Steht eine Karte in mehreren Dateien, gewinnt die weiter unten in der Liste.
  await speichere('karten', ergebnisse.flatMap((ergebnis) => ergebnis.karten));
  await speichereFakten(ergebnisse.flatMap((ergebnis) => ergebnis.fakten));
  await speichereZeitpunkte(ergebnisse.flatMap((ergebnis) => ergebnis.zeitpunkte));
  return ergebnisse.flatMap((ergebnis, i) => ergebnis.fehler.map((text) => `${dateien[i]}: ${text}`));
}

// Für den Import von Hand. Gibt { karten, fakten, zeitpunkte, fehler } zurück.
export async function uebernimmDatei(daten) {
  const ergebnis = pruefeDatei(daten);
  await speichere('karten', ergebnis.karten);
  await speichereFakten(ergebnis.fakten);
  await speichereZeitpunkte(ergebnis.zeitpunkte);
  return ergebnis;
}

async function ladeDatei(name) {
  try {
    return pruefeDatei(await holeJson(name));
  } catch (fehler) {
    return { karten: [], fakten: [], zeitpunkte: [], fehler: fehler instanceof KeineVerbindung ? [] : [fehler.message] };
  }
}

class KeineVerbindung extends Error {}

async function holeJson(name) {
  let antwort;
  try {
    // "no-cache" fragt immer nach, ob es eine neuere Fassung gibt.
    antwort = await fetch(ORDNER + encodeURIComponent(name), { cache: 'no-cache' });
  } catch {
    throw new KeineVerbindung();
  }
  if (!antwort.ok) throw new Error(`Die Datei wurde nicht gefunden (Fehler ${antwort.status}).`);
  try {
    return await antwort.json();
  } catch (fehler) {
    // Alles außer einem Schreibfehler in der Datei heißt: Verbindung mittendrin abgebrochen.
    if (!(fehler instanceof SyntaxError)) throw new KeineVerbindung();
    throw new Error('Die Datei ist kein gültiges JSON.');
  }
}
