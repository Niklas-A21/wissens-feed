// Wörter und Redewendungen: Inhalt und das, was du damit machst, liegen getrennt.
import { baueSammlung } from './sammlung.js';
import { liesAlle, speichere } from './speicher.js';
import { mische } from './spielplan.js';

let woerter = new Map(); // Inhalt aus den JSON-Dateien, nach id
const daten = baueSammlung('wortdaten'); // Felder: stand ("behalten" oder "bekannt"), zuletztGezeigt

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

export const merkeGezeigt = (id) => daten.aendere(id, { zuletztGezeigt: Date.now() });

export const istFachwort = ({ topic }) => Boolean(topic);

export const offeneWoerter = () => alleWoerter().filter(({ id }) => !standVon(id));

// Für eine Runde: lauter Fachwörter, dazu ein schönes Wort oder in jeder dritten Runde eine Redewendung.
// Was noch nie da war, kommt zuerst. Übergangene kommen später wieder, bis du dich entscheidest.
export function waehleWoerter(rundenNr, anzahl) {
  const offen = mische(offeneWoerter())
    .sort((a, b) => (daten.hole(a.id)?.zuletztGezeigt ?? 0) - (daten.hole(b.id)?.zuletztGezeigt ?? 0));
  const redewendung = ({ kind }) => kind === 'redewendung';
  const fachwoerter = offen.filter(istFachwort).slice(0, Math.max(1, anzahl - 1));
  const anderes = offen.find((wort) => (rundenNr % 3 === 0 ? redewendung(wort) : !redewendung(wort) && !istFachwort(wort))) ?? offen.find((wort) => !fachwoerter.includes(wort));
  return [...fachwoerter, anderes].filter(Boolean).map(({ id }) => id);
}
