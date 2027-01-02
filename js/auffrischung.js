// Etwas, das du schon kennst, kommt als Plakat wieder: ein Begriff aus einem Artikel, ein behaltenes Wort oder deine Notiz.
import { findeBegriff } from './begriffsuche.js';
import { baue, melde, mitFett } from './dom.js';
import { oeffneLeseansicht } from './leseansicht.js';
import { texteVon } from './sprache.js';
import { baueTeilknopf } from './teilen.js';
import { beende, beurteile, inhaltVon } from './wiederholungen.js';
import { holeWort } from './woerter.js';
import { bauePlakat, plakatknopf, themaVonWort, wortInhalt } from './wortseite.js';

const KURZE_NOTIZ = 32; // Zeichen. Kürzere Notizen stehen selbst groß auf dem Plakat.
const KURZER_SATZ = 60; // Kürzere Sätze sagen allein zu wenig, dann kommt der nächste dazu.

// danach() wird aufgerufen, sobald du einen der Knöpfe antippst. Du kannst auch einfach weiterwischen.
export function baueAuffrischung(eintrag, karte, danach) {
  const { id, stufe } = eintrag;
  const knopf = (sitzt, zeichen, text, meldung) => plakatknopf(zeichen, text, () => {
    beurteile(id, stufe, sitzt);
    zeige(sitzt);
    melde(meldung);
    danach();
  });
  const sitzt = eintrag.art === 'pointe' ? ['Hab ich erzählt', 'Schön. So bleibt es am besten hängen.'] : ['Sitzt', 'Schön. Dann dauert es länger bis zum nächsten Mal.'];
  const knoepfe = [knopf(true, 'haken', ...sitzt), knopf(false, 'drehen', 'Öfter zeigen', 'Kommt morgen wieder und dann immer mal wieder.')];
  const zeige = (wahl) => knoepfe.forEach((element, i) => element.setAttribute('aria-pressed', wahl === (i === 0)));
  const genug = baue('button', { type: 'button', class: 'textknopf plakat-herkunft', klick: () => {
    beende(id).catch((fehler) => console.error(fehler));
    melde('Kommt nicht mehr in deinen Feed.');
    danach();
  } }, 'Nicht mehr zeigen');
  zeige(null);
  const plakat = { begriff: ausArtikel, wort: ausLexikon, notiz: ausNotiz, pointe: ausPointe }[eintrag.art](eintrag, karte);
  return bauePlakat({ ...plakat, inhalt: [...plakat.inhalt, genug], knoepfe });
}

function ausArtikel({ nr }, karte) {
  const texte = texteVon(karte);
  const begriff = texte.terms[nr];
  const englisch = texte.sprache === 'en';
  const satz = findeSatz(texte, begriff);
  return {
    name: `Zur Erinnerung: ${begriff.term}`, sorte: ['drehen', 'Weißt du noch?', karte.topic], thema: karte.topic,
    wort: begriff.term.replace(/\s*\(.*\)/, ''), zeichen: begriff.term[0], sprache: texte.sprache,
    inhalt: [
      baue('p', { class: 'wort-bedeutung', lang: texte.sprache }, begriff.text),
      satz && baue('p', { class: 'wort-beispiel', lang: texte.sprache }, satz.vor, baue('b', {}, satz.stelle), satz.nach),
      ...(texte.tell && karte.terms[nr].main ? [baue('h3', {}, englisch ? 'Worth telling' : 'Zum Weitererzählen'), baue('p', { lang: texte.sprache }, texte.tell)] : []),
      baueHerkunft(karte, texte),
    ],
  };
}

function ausLexikon({ karte: id }) {
  const wort = holeWort(id);
  const istWort = wort.kind === 'wort';
  return { name: `Zur Erinnerung: ${wort.word}`, sorte: ['drehen', 'Weißt du noch?', 'Aus deinem Lexikon'], wort: wort.word, zeichen: istWort ? wort.word[0] : '„', thema: themaVonWort(wort), inhalt: wortInhalt(wort) };
}

function ausPointe(_, karte) {
  const { titel, titelSprache, sprache, tell } = texteVon(karte);
  return {
    name: 'Zum Weitererzählen', sorte: ['teilen', 'Schon erzählt?', karte.topic], thema: karte.topic, wort: titel, zeichen: '„', sprache: titelSprache, aussprache: false,
    inhalt: [baue('p', { class: 'wort-beispiel wort-pointe', lang: sprache }, tell), baueTeilknopf(tell, karte.source),
      baue('button', { type: 'button', class: 'textknopf plakat-herkunft plakat-lesen', klick: () => oeffneLeseansicht(karte) }, 'Nochmal lesen')],
  };
}

function ausNotiz(eintrag, karte) {
  const { notiz } = inhaltVon(eintrag, karte);
  const texte = texteVon(karte);
  const istKurz = notiz.length <= KURZE_NOTIZ && !notiz.includes('\n');
  return {
    name: 'Zur Erinnerung: deine Notiz', sorte: ['notiz', 'Deine Notiz', karte.topic], thema: karte.topic,
    wort: istKurz ? notiz : 'Deine Notiz', zeichen: '„', aussprache: false,
    inhalt: [
      !istKurz && baue('p', { class: 'wort-beispiel wort-notiz' }, notiz),
      baue('h3', {}, 'Darum ging es'),
      baue('p', { lang: texte.sprache }, ...mitFett(texte.sum || texte.tell || texte.blurb)),
      baueHerkunft(karte, texte),
    ],
  };
}

const baueHerkunft = (karte, { titel, titelSprache }) =>
  baue('button', { type: 'button', class: 'textknopf plakat-herkunft', klick: () => oeffneLeseansicht(karte) }, 'Aus: ', baue('span', { lang: titelSprache }, titel));

// Der Satz aus der Erklärung, in dem der Begriff vorkam. So fällt dir der Zusammenhang wieder ein.
// Nach „18.“ geht der Satz weiter, deshalb trennt ein Punkt hinter einer Zahl nicht.
function findeSatz({ explanation }, begriff) {
  const absaetze = explanation.blocks.filter(({ t }) => !['h', 'check'].includes(t)).flatMap(({ text, items }) => items ?? [text]);
  for (const absatz of absaetze) {
    const saetze = absatz.replaceAll('**', '').split(/(?<=[^\d\s][.!?…][“”"’]?)\s+(?=[\p{Lu}„“"‘])/u);
    for (const [i, einer] of saetze.entries()) {
      const stelle = findeBegriff(einer, begriff);
      const satz = einer.length < KURZER_SATZ && saetze[i + 1] ? `${einer} ${saetze[i + 1]}` : einer;
      if (stelle) return { vor: satz.slice(0, stelle.start), stelle: satz.slice(stelle.start, stelle.ende), nach: satz.slice(stelle.ende) };
    }
  }
  return null;
}
