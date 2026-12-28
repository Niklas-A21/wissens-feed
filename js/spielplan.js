// Was kommt in den Spielen dran? Bekanntes kehrt in wachsenden Abständen zurück, was danebenlag, bald.
// Dazu die Rekorde. Alles liegt zusammen im Lager „zeitdaten“ und ist so auch im Backup.
import { SPIEL } from './konfiguration.js';
import { baueSammlung } from './sammlung.js';

const TAG = 24 * 60 * 60 * 1000;
const daten = baueSammlung('zeitdaten'); // Felder: stufe, dranAb. Bei Rekorden: tag (Punkte), endlos (Runden)

export const ladeSpielplan = daten.lade;

export function merkeErgebnis(id, gewusst) {
  const stufe = gewusst ? Math.min((daten.hole(id)?.stufe ?? 0) + 1, SPIEL.wiederNachTagen.length) : 1;
  daten.aendere(id, { stufe, dranAb: Date.now() + SPIEL.wiederNachTagen[stufe - 1] * TAG - TAG / 2 }).catch((fehler) => console.error(fehler));
}

export const rekordVon = (spiel) => daten.hole(`rekord-${spiel}`) ?? {};

// Gibt true zurück, wenn ein früherer Rekord übertroffen ist. Das erste Spiel zählt noch nicht als Rekord.
export function meldeRekord(spiel, modus, wert) {
  const bisher = rekordVon(spiel)[modus] ?? 0;
  if (wert <= bisher) return false;
  daten.aendere(`rekord-${spiel}`, { [modus]: wert }).catch((fehler) => console.error(fehler));
  return bisher > 0;
}

// Bringt Einträge in die Reihenfolge, in der sie drankommen sollen: etwa halb Bekanntes, halb Neues.
export function reihe(eintraege, bekannte = Infinity, datenZu = daten.hole, jetzt = Date.now()) {
  const dranAb = ({ id }) => datenZu(id)?.dranAb;
  const gemischt = mische(eintraege);
  const bekannt = gemischt.filter(dranAb).sort((a, b) => dranAb(a) - dranAb(b));
  const dran = bekannt.filter((eintrag) => dranAb(eintrag) <= jetzt);
  const neu = gemischt.filter((eintrag) => !dranAb(eintrag));
  return [...new Set([...mische(dran.slice(0, bekannte)), ...neu, ...dran, ...bekannt])];
}

export function mische(liste) {
  const kopie = [...liste];
  for (let i = kopie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
  }
  return kopie;
}
