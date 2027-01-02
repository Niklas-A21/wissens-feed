// Das Schildchen oben links: Ist das ein Artikel, ein Fachwort, ein Rätsel oder ein Stapel Fakten?
// Es steht auf jeder Seite im Feed an derselben Stelle.
import { baue, symbol } from './dom.js';

// zeichen: Name eines Symbols aus dom.js, name: was auf dem Schild steht, zusatz: kleine Zeilen daneben
export const baueSorte = (zeichen, name, ...zusatz) => baue('div', { class: 'sorte', lang: 'de' },
  baue('b', {}, symbol(zeichen), name),
  zusatz.some(Boolean) && baue('p', {}, ...zusatz.filter(Boolean).map((zeile, i) => baue(i === 0 ? 'strong' : 'span', {}, zeile))));
