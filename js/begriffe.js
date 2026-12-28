// Begriffe mit kurzer Erklärung. Im Text sind sie gepunktet unterstrichen, Antippen erklärt sie.
import { oeffneBlatt } from './blatt.js';
import { baue } from './dom.js';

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
