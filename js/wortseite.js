// Ein Wort oder eine Redewendung im Feed: eine Karteikarte aus Papier, die auf farbigem Grund liegt.
// So ist auf einen Blick klar, dass es kein Artikel ist und dass es nichts umzudrehen gibt.
import { baue, melde, symbol } from './dom.js';
import { THEMEN } from './konfiguration.js';
import { baueSorte } from './sorte.js';
import { faerbe } from './themen.js';
import { baueAussprache } from './vorlesen.js';
import { holeWort, setzeStand, standVon } from './woerter.js';

const FARBEN = Object.keys(THEMEN);
const farbeVon = (id) => FARBEN[[...id].reduce((summe, zeichen) => (summe * 31 + zeichen.charCodeAt(0)) % 9973, 7) % FARBEN.length];
export const themaVonWort = ({ id, topic }) => topic || farbeVon(id);

// Ungefähre Breite in Buchstaben, m und w zählen mehr.
const breiteVon = (teil) => teil.length + (teil.match(/[mw]/gi)?.length ?? 0) * 0.8;

// Die Karteikarte selbst. sorte: das Schild oben, [Symbol, Name, Zusatz], zeichen: der riesige Buchstabe hinter dem Wort.
export function bauePlakat({ name, sorte, wort, zeichen, sprache = 'de', aussprache = true, thema, inhalt, knoepfe }) {
  const plakat = baue('h2', { class: ['wort', /[\s-]/.test(wort) && 'wort-lang', wort.length > 30 && 'wort-titel'].filter(Boolean).join(' '), lang: sprache }, wort);
  plakat.style.setProperty('--zeichen', Math.max(...wort.split(/\s+|(?<=-)/).map(breiteVon)));
  const seite = baue('article', { class: 'platz wortseite', 'aria-label': name },
    baueSorte(...sorte),
    baue('div', { class: 'wort-karte' },
      baue('header', { class: 'wort-kopf', 'data-zeichen': zeichen }, plakat, aussprache && baueAussprache(wort, sprache)),
      baue('div', { class: 'wort-text' }, ...inhalt)),
    baue('footer', { class: 'fuss' }, ...knoepfe));
  faerbe(seite, thema);
  return seite;
}

// Was auf dem Plakat eines Worts steht, auch wenn es zum Auffrischen wiederkommt.
export const wortInhalt = ({ meaning, example, origin, source }) => [
  baue('p', { class: 'wort-bedeutung' }, meaning),
  baue('p', { class: 'wort-beispiel' }, `„${example}“`),
  baue('h3', {}, 'Woher es kommt'),
  baue('p', {}, origin),
  baue('a', { class: 'fakt-quelle', href: source.url, target: '_blank', rel: 'noopener noreferrer' }, `Quelle: ${source.title}`),
];

export const plakatknopf = (zeichen, text, klick) => baue('button', { type: 'button', class: 'klein', klick }, symbol(zeichen), text);

// danach() wird aufgerufen, sobald du dich entschieden hast.
export function baueWortseite(id, danach) {
  const eintrag = holeWort(id);
  const { kind, topic, word } = eintrag;
  const istWort = kind === 'wort';
  const knoepfe = {
    bekannt: plakatknopf('haken', 'Kannte ich', () => waehle('bekannt')),
    behalten: plakatknopf('herz', 'Behalten', () => waehle('behalten')),
  };
  const zeige = () => Object.entries(knoepfe).forEach(([stand, element]) => element.setAttribute('aria-pressed', standVon(id) === stand));

  // Nochmal antippen nimmt die Wahl zurück.
  function waehle(stand) {
    const neu = standVon(id) === stand ? null : stand;
    setzeStand(id, neu).catch((fehler) => {
      console.error(fehler);
      melde('Das konnte leider nicht gespeichert werden.');
    });
    zeige();
    if (neu === 'behalten') melde('Steht in deinem Lexikon und kommt bald wieder.');
    if (neu) danach();
  }

  zeige();
  return bauePlakat({
    name: `${istWort ? 'Wort' : 'Redewendung'}: ${word}`,
    sorte: ['buch', topic ? 'Fachwort' : istWort ? 'Schönes Wort' : 'Redewendung', topic],
    wort: word, zeichen: istWort ? word[0] : '„', thema: themaVonWort(eintrag),
    inhalt: wortInhalt(eintrag), knoepfe: Object.values(knoepfe),
  });
}
