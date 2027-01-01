// Bereich „Spielen“: die Plakate der Spiele und „Weißt du noch?“. Dazu die Einladung im Feed.
import { oeffneBlatt } from './blatt.js';
import { baue } from './dom.js';
import { baueFragenkarte } from './fragenkarte.js';
import { passeSchriftAn } from './karte.js';
import { alleKarten } from './karten.js';
import { zeichneMotiv } from './motive.js';
import { istTagesspielOffen, laeuftEndlos, oeffneSpiel, punkteVon, SPIELE, tagesstand, zahl } from './spiel.js';
import { setzeQuizkarten } from './spiel-quiz.js';
import { rekordVon } from './spielplan.js';
import { faerbe } from './themen.js';
import { alleWiederholungen, dranSeiend, inhaltVon } from './wiederholungen.js';

const bereich = document.querySelector('#bereich-spielen');
const plakate = baue('div', { class: 'spielplakate' });
const kacheln = baue('div', { class: 'spielkacheln' });
const buehne = baue('div', { class: 'buehne' });
let zuletzt = null;

export function starteSpielen() {
  bereich.append(plakate, baue('h2', {}, 'Einzeln spielen'), baue('p', { class: 'leise' }, 'Ein paar Runden am Tag oder endlos, bis du danebenliegst.'), kacheln,
    baue('h2', {}, 'In Ruhe stöbern'), baue('p', { class: 'leise' }, 'Gedanken aus deinen Artikeln zum Umdrehen, ohne Punkte.'), buehne);
  document.addEventListener('spielzu', zeichnePlakate);
  document.addEventListener('bereichswechsel', zeichne);
}

async function zeichne() {
  if (bereich.hidden) return;
  const karten = await alleKarten();
  setzeQuizkarten(karten);
  zeichnePlakate();
  zieheFrage(karten);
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

// Zieht eine Frage: zuerst, was gerade dran wäre, sonst irgendeine.
function zieheFrage(karten) {
  const nachId = new Map(karten.map((karte) => [karte.id, karte]));
  const brauchbar = (fragen) => fragen.filter((frage) => frage.art !== 'notiz' && inhaltVon(frage, nachId.get(frage.karte)));
  const alle = brauchbar(alleWiederholungen());
  if (alle.length === 0) {
    buehne.replaceChildren(baue('p', { class: 'leer' }, 'Sobald du einen Artikel gelesen hast, liegen hier die spannendsten Gedanken daraus.'));
    return;
  }
  const ohneLetzte = (fragen) => fragen.filter((frage) => frage.id !== zuletzt);
  const topf = [ohneLetzte(brauchbar(dranSeiend())), ohneLetzte(alle), alle].find((fragen) => fragen.length > 0);
  const frage = topf[Math.floor(Math.random() * topf.length)];
  zuletzt = frage.id;

  const naechste = () => zieheFrage(karten);
  const karte = baueFragenkarte(frage, nachId.get(frage.karte), () => setTimeout(naechste, 500));
  karte.classList.add('aktiv');
  buehne.replaceChildren(karte, baue('button', { type: 'button', class: 'textknopf', klick: naechste }, 'Andere Frage'));
  passeSchriftAn(karte);
}

// Am Ende einer Runde im Feed: das Spiel des Tages.
export function baueSpielseite() {
  const offen = istTagesspielOffen();
  const { name, thema, motiv, text } = SPIELE.mix;
  const seite = baue('section', { class: 'platz ruhe', 'aria-label': 'Spiel des Tages' },
    baue('div', { class: 'bild' }, zeichneMotiv(motiv)),
    baue('div', { class: 'ruhe-text' },
      baue('h2', {}, offen ? name : 'Für heute gespielt'),
      baue('p', {}, offen ? `${text} Dauert etwa fünf Minuten.` : 'Morgen gibt es neue Runden. Wer noch mag, spielt endlos weiter.'),
      baue('button', { type: 'button', class: offen ? 'gross voll' : 'gross', klick: () => oeffneSpiel('mix', offen ? 'tag' : 'endlos') }, !offen ? 'Endlos spielen' : tagesstand('mix') ? 'Weiterspielen' : 'Spielen')));
  faerbe(seite, thema);
  return seite;
}
