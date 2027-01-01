// Gelesenes kommt ohne Frage wieder: der schönste Satz aus einem Artikel, den du schon kennst.
// Erinnern statt abfragen. Die Abstände wachsen wie in den Spielen, siehe spielplan.js.
import { baue } from './dom.js';
import { motivFuer } from './motive.js';
import { datenZu, istGelesen } from './nutzerdaten.js';
import { merkeErgebnis, reihe } from './spielplan.js';
import { texteVon } from './sprache.js';
import { faerbe } from './themen.js';

let karten = [];

// Muss nach jeder Änderung an den Karten aufgerufen werden.
export const setzeKarten = (neue) => (karten = neue);

const planId = (id) => `gelesen/${id}`;
const satzVon = (karte) => texteVon(karte).tell || texteVon(karte).sum.replaceAll('**', '');

// Die Karte, die am längsten nicht mehr vorkam. undefined, solange du noch nichts gelesen hast.
export function waehleGelesenes(ausser) {
  const gelesen = karten.filter((karte) => istGelesen(datenZu(karte.id)) && satzVon(karte)).map((karte) => ({ id: planId(karte.id), karte }));
  const offene = reihe(gelesen);
  return (offene.find(({ karte }) => karte.id !== ausser) ?? offene[0])?.karte;
}

export const holeKarte = (id) => karten.find((karte) => karte.id === id);

// Zeigt den Satz groß auf einem Plakat. unten: was noch dazukommt, zum Beispiel ein Knopf.
export function baueGelesenes(karte, unten) {
  merkeErgebnis(planId(karte.id), true);
  const { titel, titelSprache, sprache } = texteVon(karte);
  const plakat = baue('article', { class: 'plakat gelesenes' },
    baue('div', { class: 'bild' }, motivFuer(karte, 'YMid')),
    baue('div', { class: 'plakat-text' },
      baue('p', { class: 'quizthema' }, 'Aus deinen Artikeln'),
      baue('p', { class: 'fundsatz', lang: sprache }, satzVon(karte)),
      baue('p', { class: 'fundort', lang: titelSprache }, titel), unten));
  faerbe(plakat, karte.topic);
  return plakat;
}
