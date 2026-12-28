// Ereignisse und Persönlichkeiten für das Spiel „Wann war das?“: Auswahl, Punkte und Zeitskala.
// Reine Rechenlogik, die Anzeige steht in zeitspiel.js.
import { ZEITSPIEL } from './konfiguration.js';
import { baueSammlung } from './sammlung.js';
import { lies, liesAlle, speichere } from './speicher.js';

const TAG = 24 * 60 * 60 * 1000;
let zeitpunkte = new Map(); // Inhalt aus den JSON-Dateien, nach id
const daten = baueSammlung('zeitdaten'); // Felder: stufe, dranAb. So kommt alles in wachsenden Abständen wieder.
let stand = null; // Das Spiel des Tages: { tag, ordnen, gewaehlt, schaetzen, jahre, schritt }

export async function ladeZeitpunkte() {
  await daten.lade();
  zeitpunkte = new Map((await liesAlle('zeitpunkte')).map((eintrag) => [eintrag.id, eintrag]));
  stand = (await lies('einstellungen', 'spiel')) ?? null;
}

export async function speichereZeitpunkte(neue) {
  await speichere('zeitpunkte', neue);
  for (const eintrag of neue) zeitpunkte.set(eintrag.id, eintrag);
}

export const holeZeitpunkt = (id) => zeitpunkte.get(id);

const heute = () => new Date().toLocaleDateString('sv'); // 2027-01-03

// Das Spiel von heute, oder null, wenn du noch keins angefangen hast.
export const spielVonHeute = () =>
  (stand?.tag === heute() && [...stand.ordnen, ...stand.schaetzen].every((id) => zeitpunkte.has(id)) ? stand : null);

export const kannSpielen = () => zeitpunkte.size >= ZEITSPIEL.ordnen + ZEITSPIEL.schaetzen;

export function starteSpiel() {
  if (!spielVonHeute()) stand = { name: 'spiel', tag: heute(), ...waehleSpiel([...zeitpunkte.values()], daten.hole), gewaehlt: [], jahre: [], schritt: 0 };
  return stand;
}

export function merkeSpiel(neu) {
  Object.assign(stand, neu);
  return speichere('einstellungen', [stand]);
}

// Was sitzt, kommt später wieder, was daneben lag, bald.
export function merkeErgebnis(id, gewusst) {
  const stufe = gewusst ? Math.min((daten.hole(id)?.stufe ?? 0) + 1, ZEITSPIEL.wiederNachTagen.length) : 1;
  return daten.aendere(id, { stufe, dranAb: Date.now() + ZEITSPIEL.wiederNachTagen[stufe - 1] * TAG - TAG / 2 });
}

// Nah beieinander liegende Jahre wären geraten. Je länger her, desto größer muss der Abstand sein.
const genugAbstand = (a, b) => Math.abs(a - b) >= Math.max(5, 0.04 * (2030 - Math.min(a, b)));

export function waehleSpiel(alle, datenZu, jetzt = Date.now()) {
  const dranAb = ({ id }) => datenZu(id)?.dranAb;
  const gemischt = alle.map((eintrag) => ({ eintrag, los: Math.random() })).sort((a, b) => a.los - b.los).map(({ eintrag }) => eintrag);
  const bekannt = gemischt.filter(dranAb).sort((a, b) => dranAb(a) - dranAb(b));
  const dran = bekannt.filter((eintrag) => dranAb(eintrag) <= jetzt);
  const neu = gemischt.filter((eintrag) => !dranAb(eintrag));
  // Etwa die Hälfte Bekanntes, der Rest neu. Gibt es davon zu wenig, füllt das andere auf.
  const reihe = [...new Set([...dran.slice(0, ZEITSPIEL.bekannte), ...neu, ...dran, ...bekannt])];

  const ordnen = [];
  const schaetzen = [];
  for (const eintrag of reihe) {
    if (ordnen.length < ZEITSPIEL.ordnen && ordnen.every(({ year }) => genugAbstand(year, eintrag.year))) ordnen.push(eintrag);
    else if (schaetzen.length < ZEITSPIEL.schaetzen && !eintrag.circa) schaetzen.push(eintrag);
  }
  // Nicht schon richtig sortiert anbieten.
  ordnen.sort(() => Math.random() - 0.5);
  if (ordnen.every(({ year }, i) => i === 0 || year > ordnen[i - 1].year)) ordnen.reverse();
  return { ordnen: ordnen.map(({ id }) => id), schaetzen: schaetzen.map(({ id }) => id) };
}

export const richtigeReihenfolge = (ids) => [...ids].sort((a, b) => holeZeitpunkt(a).year - holeZeitpunkt(b).year);

// 10 Punkte pro richtigem Platz, weniger, je weiter daneben.
export const punkteFuerPlatz = (abstand) => [10, 6, 3, 1][abstand] ?? 0;

// 25 Punkte für das genaue Jahr. Bei der Antike zählen 100 Jahre so viel wie heute 5.
export const punkteFuerJahr = (geschaetzt, jahr) => Math.round(25 * Math.exp(-Math.abs(geschaetzt - jahr) / (0.2 * Math.max(40, 2030 - jahr))));

export function punkteVon({ ordnen, gewaehlt, schaetzen, jahre }) {
  const richtig = richtigeReihenfolge(ordnen);
  return gewaehlt.reduce((summe, id, i) => summe + punkteFuerPlatz(Math.abs(richtig.indexOf(id) - i)), 0)
    + jahre.reduce((summe, jahr, i) => summe + punkteFuerJahr(jahr, holeZeitpunkt(schaetzen[i]).year), 0);
}

// Der Schieberegler gibt der jüngeren Zeit mehr Platz. [Stelle von 0 bis 1000, Jahr]
export const SKALA = [[0, -3000], [130, -500], [230, 500], [350, 1400], [570, 1800], [780, 1920], [1000, 2030]];

export function jahrBei(stelle) {
  const i = Math.max(1, SKALA.findIndex(([ende]) => ende >= stelle));
  const [[a, von], [b, bis]] = [SKALA[i - 1], SKALA[i]];
  return runde(von + ((stelle - a) / (b - a)) * (bis - von));
}

export function stelleVon(jahr) {
  const i = Math.max(1, SKALA.findIndex(([, bis]) => bis >= jahr));
  const [[a, von], [b, bis]] = [SKALA[i - 1], SKALA[i]];
  return a + ((jahr - von) / (bis - von)) * (b - a);
}

export const schrittBei = (jahr) => (jahr < 1000 ? 10 : 1);
const runde = (jahr) => Math.round(jahr / schrittBei(jahr)) * schrittBei(jahr);

export const jahrText = (jahr) => (jahr < 0 ? `${-jahr} v. Chr.` : String(jahr));

// „um 1440“, „1969“ oder „1907 bis 1954“
export function zeitText({ kind, year, end, circa }) {
  const beginn = `${circa ? 'um ' : ''}${jahrText(year)}`;
  if (kind !== 'person') return beginn;
  return end ? `${beginn} bis ${jahrText(end)}` : `geboren ${beginn}`;
}
