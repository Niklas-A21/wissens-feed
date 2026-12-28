// Ereignisse und Persönlichkeiten für die Spiele: Inhalt, Zeitskala und Schreibweise der Jahre.
import { liesAlle, speichere } from './speicher.js';

let zeitpunkte = new Map(); // Inhalt aus den JSON-Dateien, nach id

export async function ladeZeitpunkte() {
  zeitpunkte = new Map((await liesAlle('zeitpunkte')).map((eintrag) => [eintrag.id, eintrag]));
}

export async function speichereZeitpunkte(neue) {
  await speichere('zeitpunkte', neue);
  for (const eintrag of neue) zeitpunkte.set(eintrag.id, eintrag);
}

export const holeZeitpunkt = (id) => zeitpunkte.get(id);
export const alleZeitpunkte = () => [...zeitpunkte.values()];
export const richtigeReihenfolge = (ids) => [...ids].sort((a, b) => holeZeitpunkt(a).year - holeZeitpunkt(b).year);

// Was geschah kurz davor und kurz danach? Mit solchen Ankern merkt man sich ein Jahr leichter.
export function nachbarnVon({ id, year }, ausser = []) {
  const andere = alleZeitpunkte().filter((eintrag) => eintrag.kind === 'ereignis' && eintrag.id !== id && !ausser.includes(eintrag.id));
  const davor = andere.filter((eintrag) => eintrag.year < year).sort((a, b) => b.year - a.year)[0];
  const danach = andere.filter((eintrag) => eintrag.year > year).sort((a, b) => a.year - b.year)[0];
  return [davor, danach];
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

const EPOCHEN = [[-800, 'Frühe Hochkulturen'], [500, 'Antike'], [1500, 'Mittelalter'], [1800, 'Frühe Neuzeit'], [1900, '19. Jahrhundert'], [2000, '20. Jahrhundert'], [Infinity, '21. Jahrhundert']];
export const epocheVon = (jahr) => EPOCHEN.find(([bis]) => jahr < bis)[1];

export const jahrText = (jahr) => (jahr < 0 ? `${-jahr} v. Chr.` : String(jahr));

// „um 1440“, „1969“ oder „1907 bis 1954“
export function zeitText({ kind, year, end, circa }) {
  const beginn = `${circa ? 'um ' : ''}${jahrText(year)}`;
  if (kind !== 'person') return beginn;
  return end ? `${beginn} bis ${jahrText(end)}` : `geboren ${beginn}`;
}
