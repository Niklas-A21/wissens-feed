// Bereich „Spielen“: die Plakate der Spiele und darunter, was du schon gelesen hast. Dazu die Einladung im Feed.
import { oeffneBlatt } from './blatt.js';
import { baue } from './dom.js';
import { baueGelesenes, setzeKarten, waehleGelesenes } from './gelesenes.js';
import { alleKarten } from './karten.js';
import { oeffneLeseansicht } from './leseansicht.js';
import { zeichneMotiv } from './motive.js';
import { beiRueckkehr } from './rueckkehr.js';
import { istTagesspielOffen, laeuftEndlos, oeffneSpiel, punkteVon, SPIELE, tagesstand, zahl } from './spiel.js';
import { rekordVon } from './spielplan.js';
import { faerbe } from './themen.js';

const bereich = document.querySelector('#bereich-spielen');
const plakate = baue('div', { class: 'spielplakate' });
const kacheln = baue('div', { class: 'spielkacheln' });
const buehne = baue('div', { class: 'buehne' });
let zuletzt = null;

export function starteSpielen() {
  bereich.append(plakate, baue('h2', {}, 'Einzeln spielen'), baue('p', { class: 'leise' }, 'Ein paar Runden am Tag oder endlos, bis deine drei Herzen weg sind.'), kacheln,
    baue('h2', {}, 'Schon gelesen'), baue('p', { class: 'leise' }, 'Zum Wiedererinnern und Weitererzählen, ohne Fragen.'), buehne);
  document.addEventListener('spielzu', zeichnePlakate);
  beiRueckkehr(zeichnePlakate); // Vielleicht ist inzwischen ein neuer Tag.
  document.addEventListener('bereichswechsel', zeichne);
}

async function zeichne() {
  if (bereich.hidden) return;
  setzeKarten(await alleKarten());
  zeichnePlakate();
  zeigeGelesenes();
}

function zeichnePlakate() {
  if (bereich.hidden) return;
  plakate.replaceChildren(bauePlakat('mix'));
  kacheln.replaceChildren(...Object.keys(SPIELE).filter((art) => art !== 'mix').map(baueKachel));
}

function bauePlakat(art) {
  const { name, thema, motiv, text, zuWenig, kann } = SPIELE[art];
  const spielbar = kann();
  const plakat = baue('article', { class: 'spielplakat' },
    baue('div', { class: 'bild' }, zeichneMotiv(motiv, motiv, 'YMid')),
    baue('div', { class: 'spielplakat-text' }, baue('h2', {}, name), baue('p', {}, spielbar ? text : zuWenig ?? 'Die Inhalte dafür werden gerade noch geladen.'),
      spielbar && baueWege(art)));
  faerbe(plakat, thema);
  return plakat;
}

// Die zwei Knöpfe: die Runden für heute und endlos. vorher() läuft, bevor das Spiel aufgeht.
function baueWege(art, vorher = () => {}) {
  const stand = tagesstand(art);
  const { endlos } = rekordVon(art);
  const spiele = (modus) => () => {
    vorher();
    oeffneSpiel(art, modus);
  };
  return baue('div', { class: 'spielplakat-wege' },
    baue('button', { type: 'button', class: `spielknopf${stand?.fertig ? ' leer-knopf' : ''}`, klick: spiele('tag') }, !stand ? 'Heute spielen' : stand.fertig ? `Heute ${zahl(punkteVon(stand))}` : 'Weiterspielen'),
    baue('button', { type: 'button', class: 'spielknopf leer-knopf', klick: spiele('endlos') }, laeuftEndlos(art) ? 'Endlos weiter' : 'Endlos', endlos > 0 && baue('small', {}, `Rekord ${endlos}`)));
}

// Die einzelnen Spiele als kleine Kacheln. Worum es geht, steht auf dem Blatt dahinter.
function baueKachel(art) {
  const { name, thema, motiv, text, zuWenig, kann } = SPIELE[art];
  const stand = tagesstand(art);
  const kachel = baue('button', { type: 'button', class: 'spielkachel', klick: () => {
    const inhalt = baue('div', { class: 'spielwahl' }, baue('div', { class: 'bild' }, zeichneMotiv(motiv, motiv, 'YMid')),
      baue('p', {}, kann() ? text : zuWenig ?? 'Die Inhalte dafür werden gerade noch geladen.'), kann() && baueWege(art, () => schliesse()));
    faerbe(inhalt, thema);
    const schliesse = oeffneBlatt({ titel: name, inhalt: [inhalt] });
  } },
  baue('span', { class: 'bild' }, zeichneMotiv(motiv, motiv, 'YMid')),
  baue('span', { class: 'spielkachel-text' }, baue('strong', {}, name), stand && baue('small', {}, stand.fertig ? `Heute ${zahl(punkteVon(stand))}` : 'Angefangen')));
  faerbe(kachel, thema);
  return kachel;
}

// Blättern ohne Ende und ohne Frage: ein Satz aus einem gelesenen Artikel, und von dort zurück zur ganzen Erklärung.
function zeigeGelesenes() {
  const karte = waehleGelesenes(zuletzt);
  if (!karte) {
    buehne.replaceChildren(baue('p', { class: 'leer' }, 'Sobald du einen Artikel gelesen hast, liegt hier das Spannendste daraus.'));
    return;
  }
  const einzige = karte.id === zuletzt;
  zuletzt = karte.id;
  buehne.replaceChildren(...[baueGelesenes(karte, baue('button', { type: 'button', class: 'spielknopf leer-knopf', klick: () => oeffneLeseansicht(karte) }, 'Nochmal lesen')),
    !einzige && baue('button', { type: 'button', class: 'textknopf', klick: zeigeGelesenes }, 'Noch eins')].filter(Boolean));
}

// Am Ende einer Runde im Feed: das Spiel des Tages.
export function baueSpielseite() {
  const offen = istTagesspielOffen();
  const { name, thema, motiv, text } = SPIELE.mix;
  const seite = baue('section', { class: 'platz ruhe', 'aria-label': 'Spiel des Tages' },
    baue('div', { class: 'bild' }, zeichneMotiv(motiv)),
    baue('div', { class: 'ruhe-text' },
      baue('h2', {}, offen ? name : 'Für heute gespielt'),
      baue('p', {}, offen ? `${text} Dauert etwa sieben Minuten.` : 'Morgen gibt es neue Runden. Wer noch mag, spielt endlos weiter.'),
      baue('button', { type: 'button', class: offen ? 'gross voll' : 'gross', klick: () => oeffneSpiel('mix', offen ? 'tag' : 'endlos') }, !offen ? 'Endlos spielen' : tagesstand('mix') ? 'Weiterspielen' : 'Spielen')));
  faerbe(seite, thema);
  return seite;
}
