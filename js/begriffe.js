// Begriffe mit kurzer Erklärung. Im Text sind sie gepunktet unterstrichen, Antippen erklärt sie.
// Am Ende des Artikels suchst du dir aus, welche du behalten willst.
import { oeffneBlatt } from './blatt.js';
import { baue, melde, symbol } from './dom.js';
import { einstellungen } from './einstellungen.js';
import { fuelleText } from './markierungen.js';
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

// „Im Feed wiedersehen“, auch im Lexikon. inhalt: was statt des Texts auf dem Knopf steht, je nachdem ob ausgewählt.
export function baueMerkknopf(karte, nr, klasse, inhalt = (an) => [an ? 'Kommt in deinem Feed wieder' : 'Im Feed wiedersehen']) {
  const knopf = baue('button', { type: 'button', class: klasse, 'data-merkt': `${karte.id}/${nr}` });
  const zeige = () => {
    knopf.setAttribute('aria-pressed', istGemerkt(karte.id, nr));
    knopf.replaceChildren(...inhalt(istGemerkt(karte.id, nr)));
  };
  knopf.addEventListener('click', () => {
    const an = !istGemerkt(karte.id, nr);
    merkeBegriff(karte.id, nr, an).catch((fehler) => {
      console.error(fehler);
      melde('Das konnte leider nicht gespeichert werden.');
    });
    document.dispatchEvent(new Event('merkwechsel'));
    if (an) melde('Gemerkt. Kommt ab morgen immer mal wieder.');
  });
  // Derselbe Begriff kann gleichzeitig im Blatt und am Ende des Artikels stehen.
  const beiWechsel = () => (knopf.isConnected ? zeige() : document.removeEventListener('merkwechsel', beiWechsel));
  document.addEventListener('merkwechsel', beiWechsel);
  zeige();
  return knopf;
}

// Das Ende der Erklärung: der Artikel in zwei, drei Sätzen und die Begriffe zum Auswählen.
// Nur was du antippst, kommt später in deinem Feed wieder.
export function baueKuerze(karte) {
  const { sum, terms, sprache } = texteVon(karte);
  const erklaert = terms.map((begriff, nr) => ({ ...begriff, nr })).filter(({ text }) => text);
  if (!sum && terms.length === 0) return null;
  const text = baue('p', { class: 'kuerze-text', lang: sprache });
  // Im Artikel steht ein Begriff manchmal anders da ("wort"), hier zählt er selbst.
  fuelleText(text, sum, [], erklaert.map(({ term, text: erklaerung }) => ({ term, text: erklaerung })));
  return baue('section', { class: 'lese-teil kuerze' },
    baue('h2', { lang: sum ? sprache : 'de' }, !sum ? 'Zum Behalten' : sprache === 'en' ? 'In short' : 'In Kürze'),
    sum && text,
    erklaert.length > 0 && einstellungen.wiederholungen && baue('p', { class: 'leise' }, 'Willst du dir davon etwas merken? Nur was du antippst, kommt in deinem Feed wieder.'),
    baue('ul', { class: 'begriffe', lang: sprache, 'aria-label': 'Begriffe' }, ...terms.map(({ term, text: erklaerung }, nr) =>
      baue('li', {}, !erklaerung ? baue('span', {}, term)
        : einstellungen.wiederholungen ? baueMerkknopf(karte, nr, 'merkchip', (an) => [symbol(an ? 'haken' : 'mehr'), term])
          : baue('button', { type: 'button', klick: () => oeffneBegriff(karte, nr) }, term)))));
}
