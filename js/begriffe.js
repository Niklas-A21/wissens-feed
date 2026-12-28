// Begriffe mit kurzer Erklärung. Im Text sind sie gepunktet unterstrichen, Antippen erklärt sie.
import { oeffneBlatt } from './blatt.js';
import { baue } from './dom.js';

// In den Dateien steht ein Begriff allein ("FOMO") oder mit Erklärung ({ "term": "FOMO", "text": "…" }).
// Steht er im Text anders da, nennt "wort" die Stelle, zum Beispiel "Angst, etwas zu verpassen".
export const alsBegriff = (eintrag) => (typeof eintrag === 'string' ? { term: eintrag, text: '' } : eintrag);

export function oeffneBegriff({ term, text }, sprache) {
  const schliesse = oeffneBlatt({
    titel: term,
    inhalt: [
      baue('p', { class: 'begriff-text', lang: sprache }, text),
      baue('button', { type: 'button', class: 'gross', klick: () => schliesse() }, 'Weiterlesen')],
  });
}

// Alle Begriffe am Ende der Erklärung. Ohne Erklärung sind sie nur ein Stichwort.
export function baueBegriffsliste(begriffe, sprache) {
  if (begriffe.length === 0) return null;
  return baue('ul', { class: 'begriffe', lang: sprache, 'aria-label': 'Begriffe' }, ...begriffe.map((begriff) =>
    baue('li', {}, begriff.text
      ? baue('button', { type: 'button', klick: () => oeffneBegriff(begriff, sprache) }, begriff.term)
      : baue('span', {}, begriff.term))));
}

// Wo steht der Begriff im Text? Endungen wie in „Filterblasen“ zählen mit, Teile anderer Wörter nicht.
export function findeBegriff(klartext, { term, wort: stelle }) {
  const wort = (stelle ?? term.replace(/\s*\(.*\)/, '')).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const treffer = new RegExp(`(?<![\\p{L}\\d])${wort}\\p{L}{0,3}(?!\\p{L})`, 'iu').exec(klartext);
  return treffer && { start: treffer.index, ende: treffer.index + treffer[0].length };
}
