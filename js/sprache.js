// Entscheidet, in welcher Sprache eine Karte gezeigt wird.
//
// Jede Karte startet in der Sprache des Originalartikels. Oben lässt sie sich umschalten,
// das gilt nur für diese Karte und nur bis zum nächsten Start der App.
import { alsBegriff } from './begriffsuche.js';
import { baue } from './dom.js';

const umgeschaltet = new Set(); // ids der Karten, die gerade in der Übersetzung zu sehen sind

export const hatEnglisch = (karte) => karte.en != null;

const originalsprache = (karte) => (karte.source?.language === 'en' && hatEnglisch(karte) ? 'en' : 'de');
const andere = (sprache) => (sprache === 'en' ? 'de' : 'en');
const spracheVon = (karte) => (umgeschaltet.has(karte.id) && hatEnglisch(karte) ? andere(originalsprache(karte)) : originalsprache(karte));

function wechsle(karte) {
  if (!umgeschaltet.delete(karte.id)) umgeschaltet.add(karte.id);
  document.dispatchEvent(new Event('sprachwechsel')); // Feed und Leseansicht zeichnen sich neu.
}

// Gibt alle Texte einer Karte in der gewählten Sprache zurück.
export function texteVon(karte) {
  const sprache = spracheVon(karte);
  const { typeLabel, bullets, blurb, explanation, sum = '', tell = '', short = [], watch = '', moments = [], terms, quiz, review } = sprache === 'en' ? karte.en : karte;
  return { ...titelVon(karte, sprache === 'en'), sprache, typeLabel, bullets, blurb, explanation, sum, tell, short, watch, moments, terms: terms.map(alsBegriff), quiz, review };
}

// Groß steht immer der Originaltitel, damit nichts durch Übersetzung verfälscht wird.
function titelVon(karte, englisch) {
  const fremd = karte.source?.language && karte.source.language !== 'de';
  if (!fremd) return { titel: karte.title, untertitel: '', titelSprache: 'de' };
  // „Titel: Untertitel“ wird geteilt, damit die Schrift groß bleiben kann.
  const [titel, ...rest] = karte.source.title.split(/:\s+/);
  return { titel, untertitel: englisch ? rest.join(': ').replace(/^./, (zeichen) => zeichen.toUpperCase()) : karte.title, titelSprache: karte.source.language };
}

// Links steht immer die Originalsprache, rechts die Übersetzung.
export function baueSprachknopf(karte) {
  const original = originalsprache(karte);
  const aktuell = spracheVon(karte);
  const teil = (sprache, ...text) => baue('span', { class: sprache === aktuell ? 'an' : '' }, ...text);
  return baue('button', {
    type: 'button', class: 'sprachknopf', klick: () => wechsle(karte),
    'aria-label': aktuell === original ? 'Übersetzung zeigen' : 'Zurück zur Originalsprache',
  }, teil(original, baue('b', {}, original.toUpperCase()), ' Original'), teil(andere(original), andere(original).toUpperCase()));
}
