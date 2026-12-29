// Fakten: kleine Häppchen zum Wischen. Inhalt und dein Urteil liegen getrennt.
import { baueSammlung } from './sammlung.js';
import { liesAlle, speichere } from './speicher.js';

let fakten = new Map(); // Inhalt aus den JSON-Dateien, nach id
const urteile = baueSammlung('faktendaten'); // Felder: urteil ("interessant", "weiter" oder "gewusst")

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
export const nimmUrteilZurueck = (id) => urteile.entferne(id);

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

export const neueFakten = () => [...fakten.values()].filter(({ id }) => !urteilZu(id));

// Ein paar neue Fakten für eine Runde, höchstens zwei pro Thema. Jeder kommt nur einmal.
export function waehleFakten(anzahl, gewichtVon) {
  const proThema = new Map();
  return neueFakten()
    .map((fakt) => ({ fakt, los: Math.random() ** (1 / gewichtVon(fakt.topic)) }))
    .sort((a, b) => b.los - a.los)
    .filter(({ fakt: { topic } }) => {
      proThema.set(topic, (proThema.get(topic) ?? 0) + 1);
      return proThema.get(topic) <= 2;
    })
    .slice(0, anzahl)
    .map(({ fakt }) => fakt.id);
}
