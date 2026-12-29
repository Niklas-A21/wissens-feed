// „Was weißt du noch?“: Fragen und Fachbegriffe aus allem, was du gelesen hast.
// Eigene Wissenskarten (kind "wissen") spielen von selbst mit, sobald es sie gibt.
import { alsBegriff } from './begriffsuche.js';
import { baue, symbol } from './dom.js';
import { SPIEL } from './konfiguration.js';
import { datenZu, istGelesen } from './nutzerdaten.js';
import { merkeErgebnis, mische, reihe } from './spielplan.js';
import { faerbe } from './themen.js';
import { legeQuizfrageAn } from './wiederholungen.js';
import { alleWoerter, istBehalten } from './woerter.js';

const ANTWORTEN = 4; // so viele Begriffe stehen zur Wahl
let karten = [];

// Muss nach jeder Änderung an den Karten aufgerufen werden.
export const setzeQuizkarten = (neue) => (karten = neue);

const begriffeVon = (karte) => karte.terms.map(alsBegriff).filter(({ text }) => text);

// Wörter spielen mit, sobald du sie behältst. Dafür sehen sie hier aus wie kleine Karten.
const alsKarte = ({ id, kind, topic, word, meaning, example }) => ({ id, topic: topic || kind, thema: topic || 'Sprache', beispiel: example, title: 'Deine Wörter', tell: `So klingt es: ${example}`, terms: [{ term: word, text: meaning }], quiz: [] });

function alleFragen() {
  const gelernt = [...karten.filter((karte) => istGelesen(datenZu(karte.id))), ...alleWoerter().filter(({ id }) => istBehalten(id)).map(alsKarte)];
  return gelernt.flatMap((karte) => [
    ...karte.quiz.map((_, nr) => ({ id: `quiz/${karte.id}/frage/${nr}`, karte, art: 'frage', nr })),
    ...begriffeVon(karte).map((_, nr) => ({ id: `quiz/${karte.id}/begriff/${nr}`, karte, art: 'begriff', nr })),
  ]);
}

// Die Runde enthält alle Texte selbst. So bleibt ein angefangenes Spiel gültig, auch wenn sich Karten ändern.
function baueFrage({ id, karte, art, nr }) {
  const rest = { id, karte: karte.id, thema: karte.thema ?? karte.topic, titel: karte.title, tell: karte.tell ?? '', art, nr };
  if (art === 'frage') {
    const { q, options, answer } = karte.quiz[nr];
    const gemischt = mische(options);
    return { ...rest, frage: q, optionen: gemischt, loesung: gemischt.indexOf(options[answer]) };
  }
  const begriff = begriffeVon(karte)[nr];
  const { term, text } = begriff;
  const luecke = karte.beispiel && Math.random() < 0.5 && mitLuecke(karte.beispiel, term);
  // Falsche Antworten: am liebsten aus demselben Artikel oder Thema, sonst wäre es zu leicht.
  const andere = mische([...karten, ...alleWoerter().map(alsKarte)]).sort((a, b) => naehe(b, karte) - naehe(a, karte)).flatMap(begriffeVon).filter((eintrag) => eintrag.term !== term);
  // In einem Satz verrät sonst schon die Groß- oder Kleinschreibung, was passt.
  const passt = (eintrag) => Number(istGross(eintrag.term) === istGross(term));
  if (luecke) andere.sort((a, b) => passt(b) - passt(a));
  const falsche = [...new Map(andere.map((eintrag) => [eintrag.term, eintrag])).values()].slice(0, ANTWORTEN - 1);
  const verraet = text.toLowerCase().includes(term.toLowerCase().slice(0, 7));
  const auswahl = mische([begriff, ...falsche]);
  if (luecke) return { ...rest, zusatz: luecke, frage: 'Welches Wort fehlt?', optionen: auswahl.map((eintrag) => eintrag.term), loesung: auswahl.indexOf(begriff), merksatz: `${term}: ${text}`, tell: `${term}: ${text}` };
  return { ...rest, zusatz: verraet ? '' : text, frage: verraet ? `Was bedeutet „${term}“?` : 'Wie heißt das?', optionen: auswahl.map((eintrag) => (verraet ? eintrag.text : eintrag.term)), loesung: auswahl.indexOf(begriff), merksatz: `${term}: ${text}` };
}
const istGross = (wort) => wort[0] !== wort[0].toLowerCase();

// Der Beispielsatz ohne das Wort, auch wenn es darin gebeugt ist. Sonst null.
function mitLuecke(satz, wort) {
  if (/\s/.test(wort)) return null;
  const stamm = wort.length > 5 ? wort.slice(0, -1) : wort;
  const fund = new RegExp(`(?<![\\p{L}])${stamm}\\p{L}*`, 'iu');
  return fund.test(satz) ? satz.replace(fund, '_____') : null;
}
const naehe = (a, b) => (a.id === b.id ? 2 : a.topic === b.topic ? 1 : 0);

export const quizspiel = {
  name: 'Was weißt du noch?',
  thema: 'Gesellschaft',
  motiv: 'lampe',
  text: 'Fragen, Begriffe und Wörter aus allem, was du gelesen und behalten hast.',
  endlosText: 'Läuft, bis eine Antwort danebengeht.',
  zuWenig: 'Lies zwei, drei Erklärungen zu Ende oder behalte ein paar Wörter, dann kommen hier Fragen dazu.',
  kann: () => alleFragen().length >= SPIEL.runden,
  gibtEs: ({ optionen }) => Array.isArray(optionen),

  baueRunde(nr, runden) {
    const benutzt = new Set(runden.map(({ id }) => id));
    const offene = reihe(alleFragen().filter(({ id }) => !benutzt.has(id)), 1);
    // Abwechslung: möglichst nicht zweimal hintereinander derselbe Artikel.
    const naechste = offene.find(({ karte }) => karte.id !== runden.at(-1)?.karte) ?? offene[0];
    return naechste ? baueFrage(naechste) : null;
  },

  frage: (runde, loese) => ({ inhalt: baueSeite(runde, loese) }),

  bewerte(runde) {
    const richtig = runde.antwort === runde.loesung;
    merkeErgebnis(runde.id, richtig);
    const karte = karten.find(({ id }) => id === runde.karte);
    if (!richtig && runde.art === 'frage' && karte) legeQuizfrageAn(karte, runde.nr);
    return { punkte: richtig ? 1000 : 0, richtig };
  },

  aufloesung: (runde) => ({ inhalt: baueSeite(runde) }),

  lernliste: (runde) => {
    const zeile = baue('div', { class: 'merkzeile wort' }, baue('span', {},
      baue('b', {}, runde.art === 'begriff' ? 'Begriff' : runde.frage), baue('strong', {}, runde.merksatz ?? runde.optionen[runde.loesung]), baue('small', {}, `Aus: ${runde.titel}`)));
    faerbe(zeile, runde.thema);
    return [{ sass: runde.richtig, element: zeile }];
  },
};

// Dieselbe Seite vor und nach der Antwort, damit die richtige Lösung genau dort aufleuchtet, wo du hinschaust.
function baueSeite({ thema, titel, tell, frage, zusatz, optionen, loesung, antwort }, loese) {
  const geloest = antwort !== undefined;
  const klasse = (i) => (!geloest ? '' : i === loesung ? ' stimmt' : i === antwort ? ' daneben' : ' blass');
  return [
    baue('p', { class: 'quizthema' }, thema),
    baue('h1', { class: 'spielfrage' }, frage),
    zusatz && baue('p', { class: 'quiztext' }, zusatz),
    baue('div', { class: 'optionen' }, ...optionen.map((text, i) => {
      const knopf = baue('button', { type: 'button', class: `option${klasse(i)}`, klick: () => loese?.(i) }, baue('span', {}, text), geloest && i === loesung && symbol('haken'), geloest && i === antwort && i !== loesung && symbol('zu'));
      knopf.disabled = geloest;
      return knopf;
    })),
    geloest && baue('div', { class: 'erzaehltext', role: 'status' }, baue('b', {}, antwort === loesung ? 'Genau.' : 'Die richtige Antwort leuchtet oben.'), tell && baue('p', {}, tell), baue('p', { class: 'leise' }, `Aus: ${titel}`)),
  ].filter(Boolean);
}
