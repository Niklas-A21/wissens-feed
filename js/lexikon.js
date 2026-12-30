// Dein Lexikon von A bis Z: Begriffe aus dem, was du gelesen oder notiert hast, und die Wörter, die du behältst.
import { baueMerkknopf } from './begriffe.js';
import { baue } from './dom.js';
import { oeffneKartenblatt } from './kartenliste.js';
import { datenZu, istGelesen } from './nutzerdaten.js';
import { texteVon } from './sprache.js';
import { faerbe } from './themen.js';
import { baueAussprache } from './vorlesen.js';
import { istGemerkt } from './wiederholungen.js';
import { alleWoerter, istBehalten, istFachwort, setzeStand } from './woerter.js';

const ARTEN = { begriff: 'Fachbegriffe', wort: 'Wörter', redewendung: 'Redewendungen' };

export function baueLexikon() {
  let eintraege = [];
  let art = null;
  const filter = baue('div', { class: 'filter', role: 'group', 'aria-label': 'Nach Art filtern' });
  const suche = baue('input', { type: 'search', class: 'suche', placeholder: 'Begriff suchen', 'aria-label': 'Lexikon durchsuchen', enterkeyhint: 'search' });
  const anzahl = baue('p', { class: 'leise lexikon-zahl' });
  const liste = baue('div', { class: 'liste' });
  suche.addEventListener('input', zeichne);

  function zeichne() {
    const arten = Object.keys(ARTEN).filter((name) => eintraege.some((eintrag) => eintrag.art === name));
    if (!arten.includes(art)) art = null;
    filter.replaceChildren(...(arten.length > 1 ? [null, ...arten] : []).map((name) =>
      baue('button', { type: 'button', 'aria-pressed': name === art, klick: () => { art = name; zeichne(); } }, name ? ARTEN[name] : 'Alle')));
    const wort = suche.value.trim().toLowerCase();
    const sichtbar = eintraege.filter((eintrag) => (!art || eintrag.art === art) && (!wort || `${eintrag.term} ${eintrag.text}`.toLowerCase().includes(wort)));
    suche.hidden = anzahl.hidden = eintraege.length === 0;
    anzahl.textContent = sichtbar.length === 1 ? '1 Eintrag' : `${sichtbar.length} Einträge`;
    liste.replaceChildren(...sichtbar.flatMap((eintrag, i) => [
      buchstabe(eintrag) !== (sichtbar[i - 1] && buchstabe(sichtbar[i - 1])) && baue('h2', { class: 'gruppe' }, buchstabe(eintrag)),
      baueEintrag(eintrag),
    ].filter(Boolean)));
    if (sichtbar.length === 0) {
      liste.append(baue('p', { class: 'leer' }, eintraege.length > 0 ? 'Dazu habe ich nichts gefunden.'
        : 'Hier wächst dein eigenes Lexikon. Begriffe aus dem, was du liest, und Wörter, die du behältst, stehen dann hier von A bis Z.'));
    }
  }

  return {
    element: baue('div', {}, suche, filter, anzahl, liste),
    zeige(karten) {
      const begriffe = karten.flatMap((karte) => texteVon(karte).terms.map((begriff, nr) => ({ ...begriff, art: 'begriff', karte, nr })))
        .filter(({ text, karte, nr }) => text && (istGelesen(datenZu(karte.id)) || istGemerkt(karte.id, nr)));
      const woerter = alleWoerter().filter(({ id }) => istBehalten(id)).map((eintrag) => ({ term: eintrag.word, text: eintrag.meaning, art: istFachwort(eintrag) ? 'begriff' : eintrag.kind, eintrag }));
      eintraege = [...begriffe, ...woerter]
        .sort((a, b) => a.term.localeCompare(b.term, 'de'));
      zeichne();
    },
  };
}

// Umlaute stehen wie im Wörterbuch beim Grundbuchstaben, Ziffern und Zeichen unter #.
function buchstabe({ term }) {
  const zeichen = term.normalize('NFD').replace(/[^\p{L}\d]/gu, '').charAt(0).toUpperCase();
  return /\p{L}/u.test(zeichen) ? zeichen : '#';
}

function baueWort({ id, topic, word, meaning, example, origin }) {
  const element = baue('article', { class: 'lexikon-eintrag' },
    baue('div', { class: 'lexikon-kopf' }, baue('h3', {}, word), baueAussprache(word)), baue('p', {}, meaning), baue('p', { class: 'lexikon-beispiel' }, `„${example}“`), baue('p', { class: 'leise' }, origin),
    baue('button', { type: 'button', class: 'textknopf', 'aria-label': `„${word}“ entfernen`, klick: () => setzeStand(id, 'bekannt').catch(console.error) }, 'Entfernen'));
  faerbe(element, topic || 'Sprache');
  return element;
}

function baueEintrag({ term, text, karte, nr, eintrag: wort }) {
  if (wort) return baueWort(wort);
  const { titel, titelSprache, sprache } = texteVon(karte);
  const eintrag = baue('article', { class: 'lexikon-eintrag' },
    baue('h3', { lang: sprache }, term), baue('p', { lang: sprache }, text),
    baue('button', { type: 'button', class: 'textknopf', klick: () => oeffneKartenblatt(karte) }, 'Aus: ', baue('span', { lang: titelSprache }, titel)),
    baueMerkknopf(karte, nr, 'textknopf'));
  faerbe(eintrag, karte.topic);
  return eintrag;
}
