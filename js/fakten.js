// Fakten: kleine Häppchen zum Wischen. Inhalt und dein Urteil liegen getrennt.
import { FAKT_WIEDER_NACH_TAGEN } from './konfiguration.js';
import { baueSammlung } from './sammlung.js';
import { liesAlle, speichere } from './speicher.js';
import { mische } from './spielplan.js';

let fakten = new Map(); // Inhalt aus den JSON-Dateien, nach id
const urteile = baueSammlung('faktendaten'); // Felder: urteil ("interessant", "weiter", "gewusst" oder "entfernt"), wiederAb (wann er noch einmal vorbeischaut)

export async function ladeFakten() {
  await urteile.lade();
  fakten = new Map((await liesAlle('fakten')).map((fakt) => [fakt.id, fakt]));
}

export async function speichereFakten(neue) {
  await speichere('fakten', neue);
  for (const fakt of neue) fakten.set(fakt.id, fakt);
}

export const holeFakt = (id) => fakten.get(id);
export const urteilZu = (id) => urteile.hole(id)?.urteil ?? null;
export const beurteile = (id, urteil) => urteile.aendere(id, { urteil });

const TAG = 24 * 60 * 60 * 1000;

// Was dir gefallen hat, kommt nach ein paar Wochen noch einmal. So bleibt es hängen, und der Stapel wird nie leer.
export function istWiederDran(id) {
  const { urteil, wiederAb, geaendert } = urteile.hole(id) ?? {};
  return urteil === 'interessant' && (wiederAb ?? geaendert + FAKT_WIEDER_NACH_TAGEN.zuerst * TAG) <= Date.now();
}
export const istOffen = (id) => !urteilZu(id) || istWiederDran(id);

// Beim Wischen: Ein Fakt, den du schon behalten hast, bleibt behalten. Es ändert sich nur, wann er wiederkommt.
export function wische(id, wahl) {
  if (istWiederDran(id)) return urteile.aendere(id, { wiederAb: Date.now() + FAKT_WIEDER_NACH_TAGEN[wahl] * TAG });
  return urteile.aendere(id, { urteil: wahl === 'mehr' ? 'interessant' : wahl, wiederAb: undefined });
}

// kannte: Der Fakt war schon behalten, bevor du gewischt hast.
export const nimmWischenZurueck = (id, kannte) => (kannte ? urteile.aendere(id, { wiederAb: Date.now() }) : urteile.entferne(id));

// Alle beurteilten Fakten, die neuesten zuerst: [{ fakt, urteil, geaendert }]
export const beurteilteFakten = () => urteile.alle()
  .filter(({ id }) => fakten.has(id))
  .map(({ id, urteil, geaendert }) => ({ fakt: fakten.get(id), urteil, geaendert }))
  .sort((a, b) => b.geaendert - a.geaendert);

export function faktenStand() {
  const alle = beurteilteFakten();
  const anzahl = (wert) => alle.filter(({ urteil }) => urteil === wert).length;
  return { gesamt: alle.length, interessant: anzahl('interessant'), gewusst: anzahl('gewusst') };
}

const neueFakten = () => [...fakten.values()].filter(({ id }) => !urteilZu(id));
export const gibtEsFakten = () => [...fakten.keys()].some(istOffen);

// Ein paar Fakten für eine Runde: neue, höchstens zwei pro Thema, und zum Schluss einer, der dir schon einmal gefallen hat.
// Gibt es kaum noch neue, füllen die bekannten auf.
export function waehleFakten(anzahl, gewichtVon) {
  const proThema = new Map();
  const bekannte = mische([...fakten.keys()].filter(istWiederDran));
  const neue = neueFakten()
    .map((fakt) => ({ fakt, los: Math.random() ** (1 / gewichtVon(fakt.topic)) }))
    .sort((a, b) => b.los - a.los)
    .filter(({ fakt: { topic } }) => {
      proThema.set(topic, (proThema.get(topic) ?? 0) + 1);
      return proThema.get(topic) <= 2;
    })
    .slice(0, anzahl - Math.min(1, bekannte.length))
    .map(({ fakt }) => fakt.id);
  return [...neue, ...bekannte.slice(0, anzahl - neue.length)];
}
