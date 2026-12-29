// „Will ich wissen“: ein Feld für alles, was dich neugierig macht. Daraus schreibt Claude Karten.
import { oeffneBlatt } from './blatt.js';
import { baue, melde } from './dom.js';
import { oeffneImport, schickeAnClaude } from './einlesen.js';
import { linkAus } from './eintrag.js';
import { alleKarten } from './karten.js';
import { oeffneKartenblatt } from './kartenliste.js';
import { ANLEITUNG } from './profil.js';
import { texteVon } from './sprache.js';
import { erfuellteWuensche, merkeWunsch, offeneWuensche, vergissWunsch, wunschText } from './wuensche.js';

export async function oeffneWunschfeld() {
  const karten = await alleKarten();
  const feld = baue('input', { class: 'notizfeld', type: 'text', maxlength: '300', autocomplete: 'off', enterkeyhint: 'done', 'aria-label': 'Was willst du wissen?', placeholder: 'Zum Beispiel: Hannah Arendt' });
  const listen = baue('div', { class: 'wuensche' });
  const formular = baue('form', { class: 'wunschformular' }, feld, baue('button', { type: 'submit', class: 'gross voll' }, 'Merken'));
  formular.addEventListener('submit', async (ereignis) => {
    ereignis.preventDefault();
    const eingabe = feld.value.trim();
    if (!eingabe) return feld.focus();
    try {
      const link = linkAus(eingabe);
      const ohneLink = eingabe.replace(/https?:\/\/\S+/i, '').trim();
      await merkeWunsch((link && ohneLink !== eingabe ? ohneLink : eingabe) || link, link);
      feld.value = '';
      melde('Gemerkt');
      zeichne();
    } catch (fehler) {
      console.error(fehler);
      melde('Das konnte leider nicht gespeichert werden.');
    }
  });

  function zeichne() {
    const offene = offeneWuensche(karten);
    const fertige = erfuellteWuensche(karten);
    listen.replaceChildren(...[
      offene.length > 0 && baue('h3', {}, 'Noch offen'),
      offene.length > 0 && baue('ul', { class: 'wunschliste' }, ...offene.map(({ id, titel }) => baue('li', {}, baue('span', {}, titel),
        baue('button', { type: 'button', class: 'textknopf', 'aria-label': `„${titel}“ entfernen`, klick: () => vergissWunsch(id).then(zeichne) }, 'Entfernen')))),
      offene.length > 0 && baue('p', { class: 'leise' }, 'Schick die Liste an Claude. Die Antwort fügst du hier ein, dann stehen die neuen Karten ganz vorn in deinem Feed.'),
      offene.length > 0 && baue('button', { type: 'button', class: 'gross', klick: () => schickeAnClaude(auftrag(karten)) }, 'An Claude schicken'),
      offene.length > 0 && baue('button', { type: 'button', class: 'gross', klick: () => { schliesse(); oeffneImport(); } }, 'Antwort einfügen'),
      fertige.length > 0 && baue('h3', {}, 'Deine Karte ist da'),
      fertige.length > 0 && baue('ul', { class: 'wunschliste' }, ...fertige.map(({ karte }) => baue('li', {}, baue('span', {}, texteVon(karte).titel),
        baue('button', { type: 'button', class: 'textknopf', klick: () => { schliesse(); oeffneKartenblatt(karte); } }, 'Ansehen')))),
    ].filter(Boolean));
  }

  const schliesse = oeffneBlatt({
    titel: 'Will ich wissen',
    text: 'Ein Thema, ein Wort, eine Person, eine Frage oder ein Link zu einem Video.',
    inhalt: [formular, listen],
  });
  zeichne();
}

const auftrag = (karten) => `Diese Dinge möchte ich gern wissen:
${wunschText(karten)}

Such mir zu jedem Punkt einen guten Artikel oder eine andere verlässliche Quelle und schreib daraus eine Karte. Trag bei jeder Karte das angegebene Feld "wish" ein.
Steht dort ein Link zu einem Video: Nimm Titel, Beschreibung und Transkript, wenn du sie öffnen kannst, und gib das Video als "source" an, bei YouTube mit "platform":"YouTube". Kommst du nicht an den Inhalt, nimm einen freien Artikel zum selben Thema und schreib das in die Einordnung. Tu nie so, als hättest du das Video gesehen.

${ANLEITUNG}`;
