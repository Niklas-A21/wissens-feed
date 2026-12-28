// „Weißt du noch?“: Fragen zu gelesenen Artikeln, die in wachsenden Abständen wiederkommen.
// Bewusst ohne Zähler und ohne Mahnung. Was liegen bleibt, bleibt einfach liegen.
import { WIEDERHOLUNG_NACH_TAGEN } from './konfiguration.js';
import { alsBegriff } from './begriffsuche.js';
import { baueSammlung } from './sammlung.js';
import { texteVon } from './sprache.js';

const TAG = 24 * 60 * 60 * 1000;

// Felder: karte (id), art ("review", "begriff" oder "quiz"), nr, stufe (1 bis 5), dranAb, fertig
const sammlung = baueSammlung('wiederholungen');

export const ladeWiederholungen = sammlung.lade;
export const holeWiederholung = sammlung.hole;
export const alleWiederholungen = sammlung.alle;

// spaeter: so viele Tage mehr Zeit, damit nicht alles aus einem Artikel auf einmal kommt.
function legeAn(karte, art, nr, spaeter = 0) {
  const id = `${karte.id}/${art}/${nr}`;
  if (sammlung.hole(id)) return;
  sammlung.aendere(id, { karte: karte.id, art, nr, stufe: 1, dranAb: Date.now() + (WIEDERHOLUNG_NACH_TAGEN[0] + spaeter) * TAG, fertig: false });
}

// Nach dem Lesen: alle Wiederholungsfragen und erklärten Begriffe der Karte.
export function legeWiederholungenAn(karte) {
  karte.review.forEach((_, nr) => legeAn(karte, 'review', nr));
  karte.terms.forEach((eintrag, nr) => alsBegriff(eintrag).text && legeAn(karte, 'begriff', nr, nr + 1));
}

// Quizfragen kommen nur wieder, wenn die Antwort falsch war.
export const legeQuizfrageAn = (karte, nr) => legeAn(karte, 'quiz', nr);

export function entferneWiederholungen(karte) {
  for (const frage of sammlung.alle()) if (frage.karte === karte) sammlung.entferne(frage.id);
}

export function beantworte(id, gewusst) {
  const { stufe, dranAb } = sammlung.hole(id) ?? {};
  if (!stufe) return; // Der Eintrag wurde inzwischen gelöscht.
  // Beim freien Stöbern gewusst, obwohl sie noch gar nicht dran war: Der Plan bleibt.
  if (gewusst && dranAb > Date.now()) return;
  const neueStufe = gewusst ? stufe + 1 : 1;
  const fertig = neueStufe > WIEDERHOLUNG_NACH_TAGEN.length;
  const tage = fertig ? 0 : WIEDERHOLUNG_NACH_TAGEN[neueStufe - 1];
  sammlung.aendere(id, { stufe: fertig ? stufe : neueStufe, fertig, dranAb: Date.now() + tage * TAG });
}

export const dranSeiend = (jetzt = Date.now()) =>
  sammlung.alle().filter((frage) => !frage.fertig && frage.dranAb <= jetzt).sort((a, b) => a.dranAb - b.dranAb);

// Höchstens eine Frage zum Inhalt und ein Begriff pro Runde.
export function fuerDieRunde(brauchbar) {
  const dran = dranSeiend().filter(brauchbar);
  return [dran.find(({ art }) => art !== 'begriff'), dran.find(({ art }) => art === 'begriff')].filter(Boolean);
}

// Frage und Antwort in der gewählten Sprache, oder null, falls es sie nicht mehr gibt.
export function inhaltVon(wiederholung, karte) {
  if (!karte) return null;
  const texte = texteVon(karte);
  if (wiederholung.art === 'begriff') return begriffsfrage(texte.terms[wiederholung.nr], wiederholung.stufe, texte);
  const eintrag = texte[wiederholung.art]?.[wiederholung.nr];
  if (!eintrag) return null;
  return { frage: eintrag.q, antwort: wiederholung.art === 'quiz' ? eintrag.options[eintrag.answer] : eintrag.a, titel: texte.titel, sprache: texte.sprache };
}

// Mal fragt die Karte nach der Bedeutung, mal nach dem Wort. So kommt es dir beim Reden auch in den Sinn.
function begriffsfrage(begriff, stufe, { titel, sprache }) {
  if (!begriff?.text) return null;
  const { term, text } = begriff;
  const englisch = sprache === 'en';
  const verraet = text.toLowerCase().includes(term.toLowerCase());
  if (stufe % 2 === 0 && !verraet) return { frage: englisch ? 'What’s the word for this?' : 'Wie heißt das?', zusatz: text, antwort: term, titel, sprache };
  return { frage: englisch ? `What does “${term}” mean?` : `Was bedeutet „${term}“?`, antwort: text, titel, sprache };
}
