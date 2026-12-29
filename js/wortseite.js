// Ein Wort oder eine Redewendung im Feed: groß gesetzt wie auf einem Plakat, der Anfangsbuchstabe ist das Bild.
import { baue, melde, symbol } from './dom.js';
import { THEMEN } from './konfiguration.js';
import { faerbe } from './themen.js';
import { baueAussprache } from './vorlesen.js';
import { holeWort, setzeStand, standVon } from './woerter.js';

const FARBEN = Object.keys(THEMEN);
const farbeVon = (id) => FARBEN[[...id].reduce((summe, zeichen) => (summe * 31 + zeichen.charCodeAt(0)) % 9973, 7) % FARBEN.length];

// Ungefähre Breite in Buchstaben, m und w zählen mehr.
const breiteVon = (teil) => teil.length + (teil.match(/[mw]/gi)?.length ?? 0) * 0.8;

// danach() wird aufgerufen, sobald du dich entschieden hast.
export function baueWortseite(id, danach) {
  const { kind, topic, word, meaning, example, origin, source } = holeWort(id);
  const istWort = kind === 'wort';
  const plakat = baue('h2', { class: /[\s-]/.test(word) ? 'wort wort-lang' : 'wort' }, word);
  plakat.style.setProperty('--zeichen', Math.max(...word.split(/\s+|(?<=-)/).map(breiteVon)));

  const knopf = (stand, zeichen, text) => baue('button', { type: 'button', class: `klein wahl-${stand}`, klick: () => waehle(stand) }, symbol(zeichen), text);
  const knoepfe = { bekannt: knopf('bekannt', 'haken', 'Kannte ich'), behalten: knopf('behalten', 'herz', 'Behalten') };
  const zeige = () => Object.entries(knoepfe).forEach(([stand, element]) => element.setAttribute('aria-pressed', standVon(id) === stand));

  // Nochmal antippen nimmt die Wahl zurück.
  function waehle(stand) {
    const neu = standVon(id) === stand ? null : stand;
    setzeStand(id, neu).catch((fehler) => {
      console.error(fehler);
      melde('Das konnte leider nicht gespeichert werden.');
    });
    zeige();
    if (neu === 'behalten') melde('Steht jetzt in deinem Lexikon.');
    if (neu) danach();
  }

  zeige();
  const seite = baue('article', { class: 'platz wortseite', 'aria-label': `${istWort ? 'Wort' : 'Redewendung'}: ${word}` },
    baue('header', { class: 'wort-kopf', 'data-zeichen': istWort ? word[0] : '„' }, baue('div', { class: 'wort-zeile' }, baue('p', {}, topic ? `Fachwort · ${topic}` : istWort ? 'Ein schönes Wort' : 'Eine Redewendung'), baueAussprache(word)), plakat),
    baue('div', { class: 'wort-text' },
      baue('p', { class: 'wort-bedeutung' }, meaning),
      baue('p', { class: 'wort-beispiel' }, `„${example}“`),
      baue('h3', {}, 'Woher es kommt'),
      baue('p', {}, origin),
      baue('a', { class: 'fakt-quelle', href: source.url, target: '_blank', rel: 'noopener noreferrer' }, `Quelle: ${source.title}`)),
    baue('footer', { class: 'fuss' }, knoepfe.bekannt, knoepfe.behalten));
  faerbe(seite, topic || farbeVon(id));
  return seite;
}
