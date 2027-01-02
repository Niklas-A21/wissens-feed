// Holt Karten in die App und stellt sie den anderen Modulen bereit.
import { speichereFakten } from './fakten.js';
import { leeresErgebnis, pruefeDatei } from './kartenpruefung.js';
import { kenntMotiv } from './motive.js';
import { datenZu, istEigen, istGelesen, merkeZurKarte } from './nutzerdaten.js';
import { speichereRaetsel } from './raetsel.js';
import { liesAlle, speichere } from './speicher.js';
import { speichereStaffeln } from './staffeln.js';
import { legeWiederholungenAn } from './wiederholungen.js';
import { speichereWoerter } from './woerter.js';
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
  await speichereRaetsel(ergebnisse.flatMap((ergebnis) => ergebnis.raetsel));
  await speichereWoerter(ergebnisse.flatMap((ergebnis) => ergebnis.woerter));
  await speichereStaffeln(ergebnisse.flatMap((ergebnis) => ergebnis.staffeln));
  return ergebnisse.flatMap((ergebnis, i) => ergebnis.fehler.map((text) => `${dateien[i]}: ${text}`));
}

// Für den Import von Hand. Gibt { karten, fakten, zeitpunkte, raetsel, woerter, staffeln, fehler } zurück.
export async function uebernimmDatei(daten) {
  const ergebnis = pruefeDatei(daten);
  const vorhandene = new Map((await alleKarten()).map((karte) => [karte.id, karte]));
  ergebnis.karten = ergebnis.karten.map((karte) => behalteEigenes(karte, vorhandene.get(karte.id)));
  await speichere('karten', ergebnis.karten);
  for (const karte of ergebnis.karten) {
    if (istEigen(datenZu(karte.id))) await merkeZurKarte(karte.id, { eigen: { ausgebaut: true } });
    if (istGelesen(datenZu(karte.id))) legeWiederholungenAn(karte);
  }
  await speichereFakten(ergebnis.fakten);
  await speichereZeitpunkte(ergebnis.zeitpunkte);
  await speichereRaetsel(ergebnis.raetsel);
  await speichereWoerter(ergebnis.woerter);
  await speichereStaffeln(ergebnis.staffeln);
  return ergebnis;
}

// Baut Claude einen eigenen Eintrag aus, bleiben dein Titel, dein Thema und dein Link.
function behalteEigenes(karte, alte) {
  if (!alte || !istEigen(datenZu(karte.id))) return karte;
  return { ...karte, kind: 'wissen', created: alte.created, title: alte.title, topic: alte.topic, source: alte.source, art: kenntMotiv(karte.art) ? karte.art : alte.art };
}

async function ladeDatei(name) {
  try {
    return pruefeDatei(await holeJson(name));
  } catch (fehler) {
    return leeresErgebnis(fehler instanceof KeineVerbindung ? [] : [fehler.message]);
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
  if (antwort.status >= 500) throw new KeineVerbindung(); // Der Server hat gerade selbst Probleme, beim nächsten Mal klappt es.
  if (!antwort.ok) throw new Error(`Die Datei wurde nicht gefunden (Fehler ${antwort.status}).`);
  try {
    return await antwort.json();
  } catch (fehler) {
    // Alles außer einem Schreibfehler in der Datei heißt: Verbindung mittendrin abgebrochen.
    if (!(fehler instanceof SyntaxError)) throw new KeineVerbindung();
    throw new Error('Die Datei ist kein gültiges JSON.');
  }
}
