// Begriffe mit kurzer Erklärung. Im Text sind sie gepunktet unterstrichen, Antippen erklärt sie.
import { oeffneBlatt } from './blatt.js';
import { baue, melde } from './dom.js';
import { einstellungen } from './einstellungen.js';
import { texteVon } from './sprache.js';
import { istGemerkt, merkeBegriff } from './wiederholungen.js';

// nr: der wievielte Begriff der Karte
export function oeffneBegriff(karte, nr) {
  const { terms, sprache } = texteVon(karte);
  const schliesse = oeffneBlatt({
    titel: terms[nr].term,
    inhalt: [
      baue('p', { class: 'begriff-text', lang: sprache }, terms[nr].text),
      baueMerkknopf(karte, nr, 'gross'),
      baue('button', { type: 'button', class: 'gross', klick: () => schliesse() }, 'Weiterlesen')],
  });
}

// „Öfter daran erinnern“, auch im Lexikon.
export function baueMerkknopf(karte, nr, klasse) {
  const knopf = baue('button', { type: 'button', class: klasse });
  const zeige = () => {
    knopf.setAttribute('aria-pressed', istGemerkt(karte.id, nr));
    knopf.textContent = istGemerkt(karte.id, nr) ? 'Kommt öfter in deinen Feed' : 'Öfter daran erinnern';
  };
  knopf.addEventListener('click', () => {
    const an = !istGemerkt(karte.id, nr);
    merkeBegriff(karte.id, nr, an).catch((fehler) => {
      console.error(fehler);
      melde('Das konnte leider nicht gespeichert werden.');
    });
    zeige();
    if (an) melde('Gemerkt. Kommt ab morgen immer mal wieder.');
  });
  zeige();
  return knopf;
}

// Alle Begriffe am Ende der Erklärung. Ohne Erklärung sind sie nur ein Stichwort.
export function baueBegriffsliste(karte) {
  const { terms, sprache } = texteVon(karte);
  if (terms.length === 0) return null;
  return baue('section', { class: 'lese-teil' },
    baue('h2', {}, 'Zum Behalten'),
    einstellungen.wiederholungen && terms.some(({ text }) => text)
      && baue('p', { class: 'leise' }, 'Hast du fertig gelesen, kommen diese Begriffe von selbst wieder in deinem Feed vorbei. Tipp einen an, wenn du ihn öfter sehen willst.'),
    baue('ul', { class: 'begriffe', lang: sprache, 'aria-label': 'Begriffe' }, ...terms.map(({ term, text }, nr) =>
      baue('li', {}, text ? baue('button', { type: 'button', klick: () => oeffneBegriff(karte, nr) }, term) : baue('span', {}, term)))));
}
