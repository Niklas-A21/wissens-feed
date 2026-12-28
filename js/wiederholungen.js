// „Weißt du noch?“: Fragen zu gelesenen Artikeln, die in wachsenden Abständen wiederkommen.
// Bewusst ohne Zähler und ohne Mahnung. Was liegen bleibt, bleibt einfach liegen.
import { WIEDERHOLUNG_NACH_TAGEN } from './konfiguration.js';
import { baueSammlung } from './sammlung.js';
import { texteVon } from './sprache.js';

const TAG = 24 * 60 * 60 * 1000;

// Felder: karte (id), art ("review" oder "quiz"), nr, stufe (1 bis 5), dranAb, fertig
const sammlung = baueSammlung('wiederholungen');

export const ladeWiederholungen = sammlung.lade;
export const holeWiederholung = sammlung.hole;
export const alleWiederholungen = sammlung.alle;

function legeAn(karte, art, nr) {
  const id = `${karte.id}/${art}/${nr}`;
  if (sammlung.hole(id)) return;
  sammlung.aendere(id, { karte: karte.id, art, nr, stufe: 1, dranAb: Date.now() + WIEDERHOLUNG_NACH_TAGEN[0] * TAG, fertig: false });
}

// Nach dem Lesen: alle Wiederholungsfragen der Karte.
export function legeWiederholungenAn(karte) {
  karte.review.forEach((_, nr) => legeAn(karte, 'review', nr));
}

// Quizfragen kommen nur wieder, wenn die Antwort falsch war.
export const legeQuizfrageAn = (karte, nr) => legeAn(karte, 'quiz', nr);

export function entferneWiederholungen(karte) {
  for (const frage of sammlung.alle()) if (frage.karte === karte) sammlung.entferne(frage.id);
}

export function beantworte(id, gewusst) {
  const { stufe, dranAb } = sammlung.hole(id);
  // Beim freien Stöbern gewusst, obwohl sie noch gar nicht dran war: Der Plan bleibt.
  if (gewusst && dranAb > Date.now()) return;
  const neueStufe = gewusst ? stufe + 1 : 1;
  const fertig = neueStufe > WIEDERHOLUNG_NACH_TAGEN.length;
  const tage = fertig ? 0 : WIEDERHOLUNG_NACH_TAGEN[neueStufe - 1];
  sammlung.aendere(id, { stufe: fertig ? stufe : neueStufe, fertig, dranAb: Date.now() + tage * TAG });
}

export const dranSeiend = (jetzt = Date.now()) =>
  sammlung.alle().filter((frage) => !frage.fertig && frage.dranAb <= jetzt).sort((a, b) => a.dranAb - b.dranAb);

// Frage und Antwort in der gewählten Sprache, oder null, falls es sie nicht mehr gibt.
export function inhaltVon(wiederholung, karte) {
  if (!karte) return null;
  const texte = texteVon(karte);
  const eintrag = texte[wiederholung.art]?.[wiederholung.nr];
  if (!eintrag) return null;
  return { frage: eintrag.q, antwort: wiederholung.art === 'quiz' ? eintrag.options[eintrag.answer] : eintrag.a, titel: texte.titel, sprache: texte.sprache };
}
