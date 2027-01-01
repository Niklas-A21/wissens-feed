// Inhalt für „Echt oder erfunden?“ und „Schätz mal“. Beides liegt zusammen im Lager „raetsel“.
import { liesAlle, speichere } from './speicher.js';

let raetsel = new Map(); // Inhalt aus den JSON-Dateien, nach id. sorte: "behauptung" oder "zahl"

export async function ladeRaetsel() {
  raetsel = new Map((await liesAlle('raetsel')).map((eintrag) => [eintrag.id, eintrag]));
}

export async function speichereRaetsel(neue) {
  await speichere('raetsel', neue);
  for (const eintrag of neue) raetsel.set(eintrag.id, eintrag);
}

export const holeRaetsel = (id) => raetsel.get(id);
export const alleRaetsel = (sorte) => [...raetsel.values()].filter((eintrag) => eintrag.sorte === sorte);
