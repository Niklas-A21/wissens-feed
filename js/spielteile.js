// Bausteine, die mehrere Spiele brauchen.
import { oeffneBlatt } from './blatt.js';
import { baue, symbol } from './dom.js';
import { motivFuer, varianteVon } from './motive.js';
import { faerbe } from './themen.js';
import { baueWunschknopf } from './wuensche.js';
import { zeitText } from './zeitpunkte.js';

export const bewegt = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

// Alles zu einem Ereignis oder Menschen, mit Quelle und Kartenwunsch.
export function oeffneZeitblatt(zeitpunkt) {
  const { id, title, text, topic, source } = zeitpunkt;
  const inhalt = baue('div', { class: 'zeitblatt' },
    baue('p', { class: 'zeitblatt-jahr' }, zeitText(zeitpunkt)),
    baue('p', { class: 'zeitblatt-text' }, text),
    baue('div', { class: 'eintrag-fuss' }, baueWunschknopf(zeitpunkt),
      baue('a', { class: 'textknopf', href: source.url, target: '_blank', rel: 'noopener noreferrer' }, 'Quelle')));
  faerbe(inhalt, topic, varianteVon(id));
  oeffneBlatt({ titel: title, inhalt: [inhalt] });
}

// Eine Zeile auf der Ergebnisseite: das Jahr groß, daneben, was war.
export function baueMerkzeile(zeitpunkt) {
  const zeile = baue('button', { type: 'button', class: 'merkzeile', klick: () => oeffneZeitblatt(zeitpunkt) },
    baue('span', { class: 'bild' }, motivFuer(zeitpunkt, 'YMid')),
    baue('span', {}, baue('b', {}, zeitText(zeitpunkt)), baue('strong', {}, zeitpunkt.title)));
  faerbe(zeile, zeitpunkt.topic, varianteVon(zeitpunkt.id));
  return zeile;
}

// Großes Bild, darunter Titel und Hinweis. unten: was noch dazukommt, zum Beispiel die Frage.
export function baueZeitplakat(zeitpunkt, unten) {
  const plakat = baue('article', { class: 'plakat' },
    baue('div', { class: 'bild' }, motivFuer(zeitpunkt, 'YMid')),
    baue('div', { class: 'plakat-text' }, baue('h1', {}, zeitpunkt.title), baue('p', {}, zeitpunkt.hint), unten));
  faerbe(plakat, zeitpunkt.topic, varianteVon(zeitpunkt.id));
  return plakat;
}

// Ein Regler mit großer Zahl und zwei Knöpfen für die Feinarbeit. Stellen gehen von 0 bis 1000.
//   start, wertBei(stelle), stelleVon(wert), schiebe(wert, ±1)   wie gerechnet wird
//   schreibe(wert), text(wert)       die große Zahl und ihre Fassung für VoiceOver
//   oben(wert), unten(wert)          freiwillige Zeile über oder unter der Zahl
//   marken                           [[stelle, text]] unter dem Regler
// Gibt { element, wert() } zurück.
export function baueRegler({ start, wertBei, stelleVon, schiebe, schreibe, text, name, oben, unten, marken, weniger, mehr }) {
  let wert = start;
  const ueber = oben && baue('span', { class: 'epoche' });
  const unter = unten && baue('span', { class: 'epoche' });
  const anzeige = baue('output', { class: 'jahr' });
  const regler = baue('input', { type: 'range', class: 'regler', min: '0', max: '1000', step: '1', 'aria-label': name });
  const zeige = () => {
    anzeige.replaceChildren(...schreibe(wert));
    if (ueber) ueber.textContent = oben(wert);
    if (unter) unter.textContent = unten(wert);
    regler.setAttribute('aria-valuetext', text(wert));
    regler.style.setProperty('--voll', `${regler.value / 10}%`);
  };
  const ruecke = (richtung) => {
    wert = schiebe(wert, richtung);
    regler.value = stelleVon(wert);
    zeige();
  };
  regler.value = stelleVon(wert);
  regler.addEventListener('input', () => {
    wert = wertBei(Number(regler.value));
    zeige();
  });
  zeige();
  return {
    wert: () => wert,
    element: baue('div', { class: 'einstellen' }, ueber,
      baue('div', { class: 'jahrwahl' }, baueFeinknopf('weniger', weniger, () => ruecke(-1)), anzeige, baueFeinknopf('mehr', mehr, () => ruecke(1))),
      unter, regler,
      baue('div', { class: 'skala', 'aria-hidden': 'true' }, ...marken.map(([stelle, marke]) => anStelle(baue('span', {}, marke), stelle)))),
  };
}

// Kurz tippen: ein Schritt. Gedrückt halten: läuft weiter und wird schneller.
function baueFeinknopf(zeichen, name, schiebe) {
  let uhr = null;
  const halt = () => { clearTimeout(uhr); uhr = null; };
  const lauf = (pause) => { schiebe(); uhr = setTimeout(() => lauf(Math.max(35, pause * 0.86)), pause); };
  const knopf = baue('button', { type: 'button', class: 'rund', 'aria-label': name }, symbol(zeichen));
  knopf.addEventListener('pointerdown', (ereignis) => {
    if (ereignis.button > 0) return;
    halt();
    schiebe();
    uhr = setTimeout(() => lauf(150), 380);
  });
  for (const ereignis of ['pointerup', 'pointerleave', 'pointercancel']) knopf.addEventListener(ereignis, halt);
  knopf.addEventListener('contextmenu', (ereignis) => ereignis.preventDefault());
  knopf.addEventListener('click', (ereignis) => ereignis.detail === 0 && schiebe()); // Tastatur und VoiceOver
  return knopf;
}

function anStelle(element, stelle) {
  element.style.left = `${Math.min(1000, Math.max(0, stelle)) / 10}%`;
  return element;
}

// Dein Tipp und die richtige Antwort auf einer Linie.
export const baueStrecke = (tipp, richtig) => baue('div', { class: 'strecke', 'aria-hidden': 'true' }, baue('span', { class: 'spur' }),
  anStelle(baue('i', { class: 'du' }, baue('span', {}, 'Du')), tipp), anStelle(baue('i', { class: 'wahr' }), richtig));

// Die Zahl läuft von deinem Tipp zur richtigen Antwort. So prägt sich ein, wo sie wirklich liegt.
export function zaehleHin(element, von, bis, schreibe) {
  if (!bewegt() || von === bis) return element.classList.add('da');
  const beginn = performance.now();
  const dauer = 1100;
  const schritt = (jetzt) => {
    const anteil = Math.min(1, Math.max(0, (jetzt - beginn) / dauer));
    const weich = 1 - (1 - anteil) ** 3;
    element.replaceChildren(...schreibe(anteil === 1 ? bis : von + (bis - von) * weich));
    if (anteil < 1) requestAnimationFrame(schritt);
    else element.classList.add('da');
  };
  requestAnimationFrame(schritt);
}

const baueQuelle = ({ source }) => baue('a', { class: 'textknopf', href: source.url, target: '_blank', rel: 'noopener noreferrer' }, 'Quelle');

// Unter einer Auflösung: mehr dazu wünschen, weiterschicken oder nachlesen.
export const baueQuellenzeile = (eintrag) => baue('div', { class: 'eintrag-fuss' }, baueWunschknopf({ id: eintrag.id, title: wunschtitel(eintrag) }), baueQuelle(eintrag));
const wunschtitel = ({ claim, truth, question }) => question ?? truth ?? claim;

// Eine Behauptung oder Zahl auf der Ergebnisseite. Antippen zeigt die Geschichte dazu.
export function baueRaetselzeile(eintrag, gross, klein) {
  const zeile = baue('button', { type: 'button', class: 'merkzeile', klick: () => {
    const inhalt = baue('div', { class: 'zeitblatt' }, baue('p', { class: 'zeitblatt-text' }, eintrag.text), baueQuellenzeile(eintrag));
    faerbe(inhalt, eintrag.topic, varianteVon(eintrag.id));
    oeffneBlatt({ titel: eintrag.question ? `${gross}` : klein, text: eintrag.question, inhalt: [inhalt] });
  } }, baue('span', { class: 'bild' }, motivFuer(eintrag, 'YMid')), baue('span', {}, baue('b', {}, gross), baue('strong', {}, klein)));
  faerbe(zeile, eintrag.topic, varianteVon(eintrag.id));
  return zeile;
}
