// Staffeln: eine Geschichte in vier bis sechs Folgen. Hier steht nur, welche es gibt und wie weit du bist.
// Die Folgen sind normale Karten mit dem Feld "series". Angezeigt wird alles in staffelansicht.js und staffelteile.js.
import { leseortVon } from './leseort.js';
import { datenZu, istGelesen } from './nutzerdaten.js';
import { baueSammlung } from './sammlung.js';
import { liesAlle, speichere } from './speicher.js';

const TAG = 24 * 60 * 60 * 1000;
const RUHE = { uebergangen: 3 * TAG, geradeNicht: 30 * TAG }; // So lange lädt eine Staffel nicht noch einmal ein.
const GENUG_VORBEI = 4; // An so vielen Tagen weggewischt: Die nächste Folge drängt sich nicht weiter auf.

let staffeln = new Map(); // Titel, Folgen und Abschluss aus den JSON-Dateien, nach id
let karten = new Map(); // Alle Folgen, nach id der Karte
const stand = baueSammlung('staffeldaten'); // Felder: begonnen, pause (beides Zeitpunkte), ruhtBis

export async function ladeStaffeln() {
  await stand.lade();
  staffeln = new Map((await liesAlle('staffeln')).map((staffel) => [staffel.id, staffel]));
}

export async function speichereStaffeln(neue) {
  await speichere('staffeln', neue);
  for (const staffel of neue) staffeln.set(staffel.id, staffel);
}

// Muss nach jeder Änderung an den Karten aufgerufen werden.
export const setzeFolgen = (alle) => (karten = new Map(alle.filter(({ series }) => series).map((karte) => [karte.id, karte])));

export const folgenVon = (staffel) => staffel.episodes.map((id) => karten.get(id)).filter(Boolean);
// Eine Staffel zählt erst, wenn alle Folgen auf dem Gerät sind.
export const alleStaffeln = () => [...staffeln.values()].filter((staffel) => folgenVon(staffel).length === staffel.episodes.length);
export const holeStaffel = (id) => alleStaffeln().find((staffel) => staffel.id === id);
export const staffelZu = (karte) => (karte.series ? holeStaffel(karte.series.id) : undefined);

const istFertig = ({ id }) => istGelesen(datenZu(id));

// Wie viel von einer Folge ist gelesen? 0 bis 1. Auch eine angefangene zählt schon mit.
export function anteilDerFolge(folge) {
  if (istFertig(folge)) return 1;
  return Math.min(0.9, leseortVon(folge.id) / folge.explanation.blocks.length);
}

// mit: eine Karte, die schon als gelesen zählen soll, zum Beispiel die, an deren Ende du gerade bist.
export function anteilDerStaffel(staffel, mit) {
  const folgen = folgenVon(staffel);
  return folgen.reduce((summe, folge) => summe + (folge.id === mit?.id ? 1 : anteilDerFolge(folge)), 0) / folgen.length;
}

export const naechsteFolge = (staffel, ausser) => folgenVon(staffel).find((folge) => folge.id !== ausser?.id && !istFertig(folge));
export const istDurch = (staffel) => !naechsteFolge(staffel);
export const istBegonnen = (staffel) => Boolean(stand.hole(staffel.id)?.begonnen) || folgenVon(staffel).some(istFertig);
export const istPausiert = (staffel) => Boolean(stand.hole(staffel.id)?.pause);

export const beginne = (staffel) => stand.aendere(staffel.id, { begonnen: stand.hole(staffel.id)?.begonnen ?? Date.now(), pause: null });
export const pausiere = (staffel) => stand.aendere(staffel.id, { pause: Date.now() });
export const lassRuhen = (staffel, grund) => stand.aendere(staffel.id, { ruhtBis: Math.max(stand.hole(staffel.id)?.ruhtBis ?? 0, Date.now() + RUHE[grund]) });

const warHeuteDa = ({ id }) => new Date(datenZu(id).zuletztGezeigt ?? 0).toDateString() === new Date().toDateString();

// Was in die nächste Runde kommt: höchstens eine Folge der laufenden Staffel, sonst höchstens eine Einladung, sonst null.
export function waehleStaffelplatz() {
  const offene = alleStaffeln().filter((staffel) => !istDurch(staffel));
  const laufende = offene.find((staffel) => istBegonnen(staffel) && !istPausiert(staffel));
  if (laufende) {
    const folge = naechsteFolge(laufende);
    const zuOft = (datenZu(folge.id).vorbei ?? 0) >= GENUG_VORBEI || datenZu(folge.id).bewertung === 'weniger';
    return zuOft || warHeuteDa(folge) ? null : { typ: 'karte', id: folge.id, anlass: 'Deine Staffel geht weiter' };
  }
  const neue = offene.find((staffel) => !istBegonnen(staffel) && !((stand.hole(staffel.id)?.ruhtBis ?? 0) > Date.now()));
  return neue ? { typ: 'staffel', id: neue.id } : null;
}
