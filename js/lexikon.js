// Dein Lexikon: alle Begriffe aus dem, was du gelesen oder selbst notiert hast, von A bis Z.
import { baue } from './dom.js';
import { oeffneKartenblatt } from './kartenliste.js';
import { datenZu, istGelesen } from './nutzerdaten.js';
import { texteVon } from './sprache.js';
import { faerbe } from './themen.js';

export function baueLexikon() {
  let eintraege = [];
  const suche = baue('input', { type: 'search', class: 'suche', placeholder: 'Begriff suchen', 'aria-label': 'Lexikon durchsuchen', enterkeyhint: 'search' });
  const anzahl = baue('p', { class: 'leise lexikon-zahl' });
  const liste = baue('div', { class: 'liste' });
  suche.addEventListener('input', zeichne);

  function zeichne() {
    const wort = suche.value.trim().toLowerCase();
    const sichtbar = eintraege.filter(({ term, text }) => !wort || `${term} ${text}`.toLowerCase().includes(wort));
    suche.hidden = anzahl.hidden = eintraege.length === 0;
    anzahl.textContent = sichtbar.length === 1 ? '1 Begriff' : `${sichtbar.length} Begriffe`;
    liste.replaceChildren(...sichtbar.flatMap((eintrag, i) => [
      buchstabe(eintrag) !== (sichtbar[i - 1] && buchstabe(sichtbar[i - 1])) && baue('h2', { class: 'gruppe' }, buchstabe(eintrag)),
      baueEintrag(eintrag),
    ].filter(Boolean)));
    if (sichtbar.length === 0) {
      liste.append(baue('p', { class: 'leer' }, eintraege.length > 0 ? 'Dazu habe ich nichts gefunden.'
        : 'Hier wächst dein eigenes Lexikon. Sobald du etwas gelesen hast, stehen die Begriffe daraus hier, von A bis Z.'));
    }
  }

  return {
    element: baue('div', {}, suche, anzahl, liste),
    zeige(karten) {
      eintraege = karten.filter((karte) => istGelesen(datenZu(karte.id)))
        .flatMap((karte) => texteVon(karte).terms.filter(({ text }) => text).map((begriff) => ({ ...begriff, karte })))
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

function baueEintrag({ term, text, karte }) {
  const { titel, titelSprache, sprache } = texteVon(karte);
  const eintrag = baue('article', { class: 'lexikon-eintrag' },
    baue('h3', { lang: sprache }, term), baue('p', { lang: sprache }, text),
    baue('button', { type: 'button', class: 'textknopf', klick: () => oeffneKartenblatt(karte) }, 'Aus: ', baue('span', { lang: titelSprache }, titel)));
  faerbe(eintrag, karte.topic);
  return eintrag;
}
