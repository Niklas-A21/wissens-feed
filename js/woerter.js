// Wörter und Redewendungen: Inhalt und das, was du damit machst, liegen getrennt.
import { baueSammlung } from './sammlung.js';
import { liesAlle, speichere } from './speicher.js';
import { mische } from './spielplan.js';

const HOECHSTENS_GEZEIGT = 3; // Wer ein Wort dreimal übergeht, will es wohl nicht.
let woerter = new Map(); // Inhalt aus den JSON-Dateien, nach id
const daten = baueSammlung('wortdaten'); // Felder: stand ("behalten" oder "bekannt"), zuletztGezeigt, anzahlGezeigt

export async function ladeWoerter() {
  await daten.lade();
  woerter = new Map((await liesAlle('woerter')).map((wort) => [wort.id, wort]));
}

export async function speichereWoerter(neue) {
  await speichere('woerter', neue);
  for (const wort of neue) woerter.set(wort.id, wort);
}

export const holeWort = (id) => woerter.get(id);
export const alleWoerter = () => [...woerter.values()];
export const standVon = (id) => daten.hole(id)?.stand ?? null;
export const istBehalten = (id) => standVon(id) === 'behalten';

export async function setzeStand(id, stand) {
  const gespeichert = daten.aendere(id, { stand });
  document.dispatchEvent(new Event('wortstand'));
  await gespeichert;
}

export const merkeGezeigt = (id) => daten.aendere(id, { zuletztGezeigt: Date.now(), anzahlGezeigt: (daten.hole(id)?.anzahlGezeigt ?? 0) + 1 });

// Für eine Runde: [id eines Wortes, id einer Redewendung]. Was noch nie da war, kommt zuerst.
export function waehleWoerter() {
  const offen = mische(alleWoerter().filter(({ id }) => !standVon(id) && (daten.hole(id)?.anzahlGezeigt ?? 0) < HOECHSTENS_GEZEIGT))
    .sort((a, b) => (daten.hole(a.id)?.zuletztGezeigt ?? 0) - (daten.hole(b.id)?.zuletztGezeigt ?? 0));
  return ['wort', 'redewendung'].map((art) => offen.find(({ kind }) => kind === art)?.id);
}
