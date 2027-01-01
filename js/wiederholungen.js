// Auffrischen: Was du dir ausgesucht, notiert oder behalten hast, kommt in wachsenden Abständen wieder.
// Begriffe kommen nur, wenn du sie antippst oder in deine Notiz schreibst. Nicht jeder ist es wert, behalten zu werden.
// Begriffe, Wörter und Notizen stehen mal als Plakat mit Erklärung da, mal fragt „Weißt du noch?“ danach.
// Bewusst ohne Zähler und ohne Mahnung. Einfach weiterwischen ist völlig in Ordnung.
import { WIEDERHOLUNG_NACH_TAGEN } from './konfiguration.js';
import { alsBegriff, findeBegriff } from './begriffsuche.js';
import { datenZu, istEigen, istGelesen } from './nutzerdaten.js';
import { baueSammlung } from './sammlung.js';
import { texteVon } from './sprache.js';
import { alleWoerter, holeWort, istBehalten } from './woerter.js';

const TAG = 24 * 60 * 60 * 1000;

// Felder: karte (id der Karte oder des Worts), art ("review", "begriff", "quiz", "notiz", "wort" oder "pointe"), nr,
// stufe (1 bis 5), dranAb, fertig, merk (bei Begriffen: true = ausgewählt, false = abgewählt. Sonst: true = soll öfter kommen)
const sammlung = baueSammlung('wiederholungen');

export const ladeWiederholungen = sammlung.lade;
export const holeWiederholung = sammlung.hole;
export const alleWiederholungen = sammlung.alle;

const idVon = (karte, art, nr) => `${karte}/${art}/${nr}`;

function legeAn(karte, art, nr) {
  const id = idVon(karte, art, nr);
  if (sammlung.hole(id)) return;
  sammlung.aendere(id, { karte, art, nr, stufe: 1, dranAb: Date.now() + WIEDERHOLUNG_NACH_TAGEN[0] * TAG, fertig: false });
}

// Nach dem Lesen: die ein, zwei Fragen zum Kern der Karte.
export const legeWiederholungenAn = (karte) => karte.review.forEach((_, nr) => legeAn(karte.id, 'review', nr));

// Quizfragen kommen nur wieder, wenn die Antwort falsch war.
export const legeQuizfrageAn = (karte, nr) => legeAn(karte.id, 'quiz', nr);

// Vor jeder Runde: Ist etwas dazugekommen? Was schon einen Plan hat, bleibt, wie es ist.
export function gleicheAb(karten) {
  for (const karte of karten) {
    const daten = datenZu(karte.id);
    if (istGelesen(daten)) legeWiederholungenAn(karte);
    const notiz = daten.notiz?.trim() ?? '';
    if (notiz && !istEigen(daten)) legeAn(karte.id, 'notiz', 0);
    // Steht ein Begriff der Karte in deiner Notiz, möchtest du ihn behalten. In einem eigenen Eintrag hast du alle selbst notiert.
    const allesSelbst = istEigen(daten) && !daten.eigen.ausgebaut;
    if (notiz || allesSelbst) karte.terms.forEach((_, nr) => {
      const fassungen = [karte.terms[nr], karte.en?.terms[nr]].filter(Boolean).map(alsBegriff);
      const notiert = fassungen.some(({ term, text }) => text && (allesSelbst || findeBegriff(notiz, { term })));
      if (notiert && sammlung.hole(idVon(karte.id, 'begriff', nr))?.merk === undefined) merkeBegriff(karte.id, nr, true);
    });
  }
  for (const { id } of alleWoerter()) if (istBehalten(id)) legeAn(id, 'wort', 0);
}

export const istGemerkt = (karte, nr) => Boolean(sammlung.hole(idVon(karte, 'begriff', nr))?.merk);

// Diesen Begriff möchtest du behalten, oder eben nicht mehr. Wer ihn neu auswählt, sieht morgen das erste Plakat.
export function merkeBegriff(karte, nr, an) {
  const id = idVon(karte, 'begriff', nr);
  legeAn(karte, 'begriff', nr);
  return sammlung.aendere(id, an ? { merk: true, fertig: false, stufe: 1, dranAb: Date.now() + TAG } : { merk: false });
}

// „Nehm ich mit“: Der Satz zum Weitererzählen kommt nach drei Tagen wieder, wenn du ihn vielleicht schon erzählt hast.
export const istMitgenommen = (karte) => Boolean(sammlung.hole(idVon(karte, 'pointe', 0))?.merk);

export function nimmMit(karte, an) {
  legeAn(karte, 'pointe', 0);
  return sammlung.aendere(idVon(karte, 'pointe', 0), an
    ? { merk: true, fertig: false, am: Date.now(), stufe: 2, dranAb: Date.now() + WIEDERHOLUNG_NACH_TAGEN[1] * TAG } : { merk: false });
}

// Die ids der Karten, deren Satz du mitgenommen hast, der neueste zuerst.
export const mitgenommene = () => sammlung.alle().filter(({ art, merk }) => art === 'pointe' && merk).sort((a, b) => b.am - a.am);

// „Nicht mehr zeigen“ auf dem Plakat. Im Lexikon und in der Notiz bleibt alles stehen.
export const beende = (id) => sammlung.aendere(id, { merk: false, fertig: true });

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
  const eintrag = sammlung.hole(id);
  if (eintrag) plane(id, sitzt ? stufe + 2 : 1, ['begriff', 'pointe'].includes(eintrag.art) || !sitzt); // Was du ausgewählt hast, bleibt ausgewählt.
}

// Einfach weitergewischt zählt als gesehen. Sonst kämen dieselben Fragen ständig wieder und verdrängten alles andere.
// Nach einer übergangenen Frage zeigt das nächste Plakat die Antwort von selbst.
export function uebergangen(id) {
  const eintrag = sammlung.hole(id);
  if (eintrag && eintrag.dranAb <= Date.now()) plane(id, eintrag.stufe + 1);
}

const BEGRIFFLICH = ['begriff', 'wort'];
const OHNE_FRAGE = ['notiz', 'pointe'];

// Erst zeigen, beim nächsten Mal fragen, dann wieder zeigen. Notizen und Mitgenommenes werden nie abgefragt.
export const istPlakat = ({ art, stufe }) => OHNE_FRAGE.includes(art) || (BEGRIFFLICH.includes(art) && stufe % 2 === 1);

export const dranSeiend = (jetzt = Date.now()) =>
  sammlung.alle().filter((frage) => !frage.fertig && frage.dranAb <= jetzt).sort((a, b) => a.dranAb - b.dranAb);

// Eine Frage zum Inhalt und bis zu so viele Auffrischungen wie gewünscht: zuerst, was du dir ausgesucht hast,
// dann Notizen, dann Wörter. Pro Artikel höchstens eine, dazu höchstens ein Wort und eine Notiz.
export function fuerDieRunde(karteVon, anzahl) {
  const dran = dranSeiend().filter((eintrag) => inhaltVon(eintrag, karteVon(eintrag.karte)));
  const rang = ({ merk, art }) => (merk ? 0 : art === 'notiz' ? 1 : 2);
  const auswahl = [];
  for (const eintrag of dran.filter(({ art }) => OHNE_FRAGE.includes(art) || BEGRIFFLICH.includes(art)).sort((a, b) => rang(a) - rang(b))) {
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
  if (art === 'pointe') return merk && texte.tell ? { thema: karte.topic } : null;
  if (art === 'begriff') {
    return merk && texte.terms[nr]?.text ? { ...begriffsfrage(texte.terms[nr], stufe, texte), thema: karte.topic } : null;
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
