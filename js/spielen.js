// Bereich „Spielen“: die Plakate der Spiele und „Weißt du noch?“. Dazu die Einladung im Feed.
import { baue } from './dom.js';
import { baueFragenkarte } from './fragenkarte.js';
import { passeSchriftAn } from './karte.js';
import { alleKarten } from './karten.js';
import { zeichneMotiv } from './motive.js';
import { laeuftEndlos, oeffneSpiel, offenesSpiel, punkteVon, SPIELE, tagesstand, zahl } from './spiel.js';
import { setzeQuizkarten } from './spiel-quiz.js';
import { rekordVon } from './spielplan.js';
import { faerbe } from './themen.js';
import { alleWiederholungen, dranSeiend, inhaltVon } from './wiederholungen.js';

const bereich = document.querySelector('#bereich-spielen');
const plakate = baue('div', { class: 'spielplakate' });
const buehne = baue('div', { class: 'buehne' });
let zuletzt = null;

export function starteSpielen() {
  bereich.append(plakate, baue('h2', {}, 'In Ruhe stöbern'), baue('p', { class: 'leise' }, 'Gedanken aus deinen Artikeln zum Umdrehen, ohne Punkte.'), buehne);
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
  plakate.replaceChildren(...Object.keys(SPIELE).map(bauePlakat));
}

function bauePlakat(art) {
  const { name, thema, motiv, text, zuWenig, kann } = SPIELE[art];
  const spielbar = kann();
  const stand = tagesstand(art);
  const { endlos } = rekordVon(art);
  const tagwort = !stand ? 'Heute spielen' : stand.fertig ? `Heute ${zahl(punkteVon(stand))}` : 'Weiterspielen';
  const endloswort = laeuftEndlos(art) ? 'Endlos weiter' : 'Endlos';
  const plakat = baue('article', { class: 'spielplakat' },
    baue('div', { class: 'bild' }, zeichneMotiv(motiv, motiv, 'YMid')),
    baue('div', { class: 'spielplakat-text' }, baue('h2', {}, name), baue('p', {}, spielbar ? text : zuWenig ?? 'Die Inhalte dafür werden gerade noch geladen.'),
      spielbar && baue('div', { class: 'spielplakat-wege' },
        baue('button', { type: 'button', class: `spielknopf${stand?.fertig ? ' leer-knopf' : ''}`, klick: () => oeffneSpiel(art, 'tag') }, tagwort),
        baue('button', { type: 'button', class: 'spielknopf leer-knopf', klick: () => oeffneSpiel(art, 'endlos') }, endloswort, endlos > 0 && baue('small', {}, `Rekord ${endlos}`)))));
  faerbe(plakat, thema);
  return plakat;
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

// Am Ende einer Runde im Feed: ein Spiel, das heute noch offen ist.
export function baueSpielseite() {
  const art = offenesSpiel();
  const { name, thema, motiv, text } = SPIELE[art ?? 'jahr'];
  const seite = baue('section', { class: 'platz ruhe', 'aria-label': 'Spiel des Tages' },
    baue('div', { class: 'bild' }, zeichneMotiv(motiv)),
    baue('div', { class: 'ruhe-text' },
      baue('h2', {}, art ? name : 'Für heute gespielt'),
      baue('p', {}, art ? `${text} Fünf Runden, etwa drei Minuten.` : 'Morgen gibt es neue Runden. Wer noch mag, spielt endlos weiter.'),
      baue('button', { type: 'button', class: art ? 'gross voll' : 'gross', klick: () => oeffneSpiel(art ?? 'jahr', art ? 'tag' : 'endlos') }, art && tagesstand(art) ? 'Weiterspielen' : art ? 'Spielen' : 'Endlos spielen')));
  faerbe(seite, thema);
  return seite;
}
