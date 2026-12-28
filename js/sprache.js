// Entscheidet, in welcher Sprache eine Karte gezeigt wird.
//
// Der Titel ist immer der Originaltitel, damit nichts durch Übersetzung verfälscht wird.
// Alles andere gibt es auf Deutsch und, wenn die Karte es mitbringt, auf Englisch.
import { baue } from './dom.js';
import { einstellungen, setze } from './einstellungen.js';

export const hatEnglisch = (karte) => karte.en != null;

export function setzeSprache(sprache) {
  setze({ sprache });
  document.dispatchEvent(new Event('sprachwechsel')); // Feed und Leseansicht zeichnen sich neu.
}

// Gibt alle Texte einer Karte in der gewählten Sprache zurück.
export function texteVon(karte) {
  const englisch = einstellungen.sprache === 'en' && hatEnglisch(karte);
  const { typeLabel, bullets, blurb, explanation, terms, quiz, review } = englisch ? karte.en : karte;
  return { ...titelVon(karte, englisch), sprache: englisch ? 'en' : 'de', typeLabel, bullets, blurb, explanation, terms, quiz, review };
}

function titelVon(karte, englisch) {
  const fremd = karte.source?.language && karte.source.language !== 'de';
  if (!fremd) return { titel: karte.title, untertitel: '', titelSprache: 'de' };
  // „Titel: Untertitel“ wird geteilt, damit die Schrift groß bleiben kann.
  const [titel, ...rest] = karte.source.title.split(/:\s+/);
  return { titel, untertitel: englisch ? rest.join(': ') : karte.title, titelSprache: karte.source.language };
}

export function baueSprachknopf(sprache) {
  const teil = (kuerzel) => baue('span', { class: kuerzel === sprache ? 'an' : '' }, kuerzel.toUpperCase());
  return baue('button', {
    type: 'button', class: 'sprachknopf', klick: () => setzeSprache(sprache === 'en' ? 'de' : 'en'),
    'aria-label': sprache === 'en' ? 'Texte auf Deutsch zeigen' : 'Texte auf Englisch zeigen',
  }, teil('de'), teil('en'));
}
