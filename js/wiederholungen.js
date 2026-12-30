// Auffrischen: Was du gelesen, notiert oder behalten hast, kommt in wachsenden Abständen von selbst wieder.
// Begriffe, Wörter und Notizen stehen mal als Plakat mit Erklärung da, mal fragt „Weißt du noch?“ danach.
// Bewusst ohne Zähler und ohne Mahnung. Einfach weiterwischen ist völlig in Ordnung.
import { WIEDERHOLUNG_NACH_TAGEN } from './konfiguration.js';
import { alsBegriff, findeBegriff } from './begriffsuche.js';
import { datenZu, istEigen, istGelesen } from './nutzerdaten.js';
import { baueSammlung } from './sammlung.js';
import { texteVon } from './sprache.js';
import { alleWoerter, holeWort, istBehalten } from './woerter.js';

const TAG = 24 * 60 * 60 * 1000;

// Felder: karte (id der Karte oder des Worts), art ("review", "begriff", "quiz", "notiz" oder "wort"), nr,
// stufe (1 bis 5), dranAb, fertig, merk (true: soll öfter kommen, false: ausdrücklich nicht)
const sammlung = baueSammlung('wiederholungen');

export const ladeWiederholungen = sammlung.lade;
export const holeWiederholung = sammlung.hole;
export const alleWiederholungen = sammlung.alle;

const idVon = (karte, art, nr) => `${karte}/${art}/${nr}`;

// spaeter: so viele Tage mehr Zeit, damit nicht alles aus einem Artikel auf einmal kommt.
function legeAn(karte, art, nr, spaeter = 0) {
  const id = idVon(karte, art, nr);
  if (sammlung.hole(id)) return;
  sammlung.aendere(id, { karte, art, nr, stufe: 1, dranAb: Date.now() + (WIEDERHOLUNG_NACH_TAGEN[0] + spaeter) * TAG, fertig: false });
}

// Nach dem Lesen: alle Wiederholungsfragen und erklärten Begriffe der Karte, der wichtigste Begriff schon am nächsten Tag.
export function legeWiederholungenAn(karte) {
  karte.review.forEach((_, nr) => legeAn(karte.id, 'review', nr));
  karte.terms.map(alsBegriff).forEach(({ text, main }, nr) => text && legeAn(karte.id, 'begriff', nr, main ? 0 : nr + 1));
}

// Quizfragen kommen nur wieder, wenn die Antwort falsch war.
export const legeQuizfrageAn = (karte, nr) => legeAn(karte.id, 'quiz', nr);

// Vor jeder Runde: Ist etwas dazugekommen? Was schon einen Plan hat, bleibt, wie es ist.
export function gleicheAb(karten) {
  for (const karte of karten) {
    const daten = datenZu(karte.id);
    if (istGelesen(daten)) legeWiederholungenAn(karte);
    if (istEigen(daten) || !daten.notiz?.trim()) continue;
    legeAn(karte.id, 'notiz', 0);
    // Steht ein Begriff der Karte in deiner Notiz, war er dir wichtig.
    karte.terms.forEach((_, nr) => {
      const fassungen = [karte.terms[nr], karte.en?.terms[nr]].filter(Boolean).map(alsBegriff);
      const notiert = fassungen.some(({ term, text }) => text && findeBegriff(daten.notiz, { term }));
      if (notiert && sammlung.hole(idVon(karte.id, 'begriff', nr))?.merk === undefined) merkeBegriff(karte.id, nr, true);
    });
  }
  for (const { id } of alleWoerter()) if (istBehalten(id)) legeAn(id, 'wort', 0);
}

export const istGemerkt = (karte, nr) => Boolean(sammlung.hole(idVon(karte, 'begriff', nr))?.merk);

// Diesen Begriff möchtest du öfter sehen, auch wenn du den Artikel nicht zu Ende gelesen hast.
export function merkeBegriff(karte, nr, an) {
  const id = idVon(karte, 'begriff', nr);
  legeAn(karte, 'begriff', nr);
  const { dranAb, fertig } = sammlung.hole(id);
  const morgen = Date.now() + TAG;
  return sammlung.aendere(id, an ? { merk: true, fertig: false, dranAb: fertig ? morgen : Math.min(dranAb, morgen) } : { merk: false });
}

export function entferneWiederholungen(karte) {
  for (const frage of sammlung.alle()) if (frage.karte === karte) sammlung.entferne(frage.id);
}

function plane(id, stufe, merk = sammlung.hole(id).merk) {
  const letzte = WIEDERHOLUNG_NACH_TAGEN.length;
  const neu = Math.min(stufe, letzte);
  const fertig = stufe > letzte && !merk; // Was du dir gemerkt hast, kommt auch danach ab und zu wieder.
  sammlung.aendere(id, { stufe: neu, fertig, merk, dranAb: Date.now() + WIEDERHOLUNG_NACH_TAGEN[neu - 1] * TAG });
}

export function beantworte(id, gewusst) {
  const { stufe, dranAb } = sammlung.hole(id) ?? {};
  if (!stufe) return; // Der Eintrag wurde inzwischen gelöscht.
  // Beim freien Stöbern gewusst, obwohl sie noch gar nicht dran war: Der Plan bleibt.
  if (gewusst && dranAb > Date.now()) return;
  plane(id, gewusst ? stufe + 1 : 1);
}

// Die Knöpfe auf dem Plakat. stufe: die, mit der es gezeigt wurde. So kannst du dich auch umentscheiden.
export function beurteile(id, stufe, sitzt) {
  if (sammlung.hole(id)) plane(id, sitzt ? stufe + 2 : 1, !sitzt);
}

// Einfach weitergewischt zählt als gesehen. Sonst kämen dieselben Fragen ständig wieder und verdrängten alles andere.
// Nach einer übergangenen Frage zeigt das nächste Plakat die Antwort von selbst.
export function uebergangen(id) {
  const eintrag = sammlung.hole(id);
  if (eintrag && eintrag.dranAb <= Date.now()) plane(id, eintrag.stufe + 1);
}

const BEGRIFFLICH = ['begriff', 'wort'];

// Erst zeigen, beim nächsten Mal fragen, dann wieder zeigen. Notizen werden nie abgefragt.
export const istPlakat = ({ art, stufe }) => art === 'notiz' || (BEGRIFFLICH.includes(art) && stufe % 2 === 1);

export const dranSeiend = (jetzt = Date.now()) =>
  sammlung.alle().filter((frage) => !frage.fertig && frage.dranAb <= jetzt).sort((a, b) => a.dranAb - b.dranAb);

// Eine Frage zum Inhalt und bis zu so viele Auffrischungen wie gewünscht: zuerst, was du dir gemerkt hast,
// dann die wichtigsten Begriffe. Pro Artikel höchstens eine, dazu höchstens ein Wort und eine Notiz.
export function fuerDieRunde(karteVon, anzahl) {
  const dran = dranSeiend().filter((eintrag) => inhaltVon(eintrag, karteVon(eintrag.karte)));
  const istWichtig = ({ karte, art, nr }) => art === 'notiz' || (art === 'begriff' && Boolean(karteVon(karte).terms[nr].main));
  const rang = (eintrag) => (eintrag.merk ? 0 : istWichtig(eintrag) ? 1 : 2);
  const auswahl = [];
  for (const eintrag of dran.filter(({ art }) => art === 'notiz' || BEGRIFFLICH.includes(art)).sort((a, b) => rang(a) - rang(b))) {
    const doppelt = auswahl.some(({ karte, art }) => karte === eintrag.karte || (art === eintrag.art && art !== 'begriff'));
    if (!doppelt && auswahl.length < anzahl) auswahl.push(eintrag);
  }
  const frage = dran.find(({ art }) => ['review', 'quiz'].includes(art));
  return frage ? [frage, ...auswahl] : auswahl;
}

// Frage und Antwort in der gewählten Sprache, oder null, falls es sie nicht mehr gibt.
export function inhaltVon({ art, nr, stufe, merk, karte: id }, karte) {
  if (art === 'wort') {
    const wort = holeWort(id);
    if (!wort || !istBehalten(id)) return null;
    return { ...begriffsfrage({ term: wort.word, text: wort.meaning }, stufe, { titel: 'Dein Lexikon', sprache: 'de' }), thema: wort.topic || 'Sprache' };
  }
  if (!karte) return null;
  if (art === 'notiz') return notizVon(karte) ? { notiz: notizVon(karte), thema: karte.topic } : null;
  const texte = texteVon(karte);
  const { titel, sprache } = texte;
  if (art === 'begriff') {
    const abgewaehlt = merk === false && !istGelesen(datenZu(id));
    return !abgewaehlt && texte.terms[nr]?.text ? { ...begriffsfrage(texte.terms[nr], stufe, texte), thema: karte.topic } : null;
  }
  const eintrag = texte[art]?.[nr];
  return eintrag ? { frage: eintrag.q, antwort: art === 'quiz' ? eintrag.options[eintrag.answer] : eintrag.a, titel, sprache, thema: karte.topic } : null;
}

// Steht in der Notiz nur ein Begriff der Karte, reicht dessen eigenes Plakat.
function notizVon(karte) {
  const notiz = datenZu(karte.id).notiz?.trim() ?? '';
  const nurBegriff = [...karte.terms, ...(karte.en?.terms ?? [])].map(alsBegriff).some(({ term, text }) => {
    const stelle = text && findeBegriff(notiz, { term });
    return stelle && notiz.length - (stelle.ende - stelle.start) < 5;
  });
  return nurBegriff ? '' : notiz;
}

// Mal fragt die Karte nach der Bedeutung, mal nach dem Wort. So kommt es dir beim Reden auch in den Sinn.
function begriffsfrage({ term, text }, stufe, { titel, sprache }) {
  const englisch = sprache === 'en';
  const verraet = text.toLowerCase().includes(term.toLowerCase());
  if (stufe % 2 === 0 && !verraet) return { frage: englisch ? 'What’s the word for this?' : 'Wie heißt das?', zusatz: text, antwort: term, titel, sprache };
  return { frage: englisch ? `What does “${term}” mean?` : `Was bedeutet „${term}“?`, antwort: text, titel, sprache };
}
