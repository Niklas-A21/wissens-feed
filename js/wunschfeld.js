// „Will ich wissen“: ein Feld für alles, was dich neugierig macht. Daraus schreibt Claude Karten.
import { oeffneBlatt } from './blatt.js';
import { baue, melde } from './dom.js';
import { oeffneImport, schickeAnClaude } from './einlesen.js';
import { linkAus } from './eintrag.js';
import { alleKarten } from './karten.js';
import { oeffneKartenblatt } from './kartenliste.js';
import { ANLEITUNG } from './profil.js';
import { baueSchonda } from './schonda.js';
import { texteVon } from './sprache.js';
import { istVerbunden, problemDerAblage } from './uebertragung.js';
import { oeffneVerbinden } from './verbinden.js';
import { baueWunschfelder, erfuellteWuensche, merkeGeschickt, merkeWunsch, neueWuensche, offeneWuensche, wunschText } from './wuensche.js';

export async function oeffneWunschfeld() {
  const karten = await alleKarten();
  const zu = new AbortController();
  const feld = baue('input', { class: 'notizfeld', type: 'text', maxlength: '300', autocomplete: 'off', enterkeyhint: 'done', 'aria-label': 'Was willst du wissen?', placeholder: 'Zum Beispiel: Hannah Arendt' });
  const listen = baue('div', { class: 'wuensche' });
  const schonda = baueSchonda();
  feld.addEventListener('input', () => schonda.zeige({ titel: feld.value }));
  const formular = baue('form', { class: 'wunschformular' }, feld, schonda.kasten, baue('button', { type: 'submit', class: 'gross voll' }, 'Merken'));
  formular.addEventListener('submit', async (ereignis) => {
    ereignis.preventDefault();
    const eingabe = feld.value.trim();
    if (!eingabe) return feld.focus();
    try {
      const link = linkAus(eingabe);
      const ohneLink = eingabe.replace(/https?:\/\/\S+/i, '').trim();
      await merkeWunsch((link && ohneLink !== eingabe ? ohneLink : eingabe) || link, link);
      feld.value = '';
      schonda.zeige(null);
      melde('Gemerkt');
      zeichne();
    } catch (fehler) {
      console.error(fehler);
      melde('Das konnte leider nicht gespeichert werden.');
    }
  });

  // Was schon bei Claude war, wird nicht noch einmal mitgeschickt.
  async function schicke(wuensche) {
    if (!await schickeAnClaude(auftrag(wunschText(karten, wuensche)))) return;
    await merkeGeschickt(wuensche);
    zeichne();
  }

  const richteEin = () => oeffneVerbinden(oeffneWunschfeld); // Danach geht es hier weiter.

  let inArbeit = null; // Der Wunsch, dessen Felder gerade offen sind
  function bearbeite(id) {
    inArbeit = id;
    zeichne();
    listen.querySelector('.wunschfelder')?.scrollIntoView({ block: 'nearest' });
  }

  function zeichne() {
    const offene = offeneWuensche(karten);
    const neue = neueWuensche(karten);
    const fertige = erfuellteWuensche(karten);
    const verbunden = istVerbunden() && !problemDerAblage();
    listen.replaceChildren(...[
      offene.length > 0 && baue('h3', {}, 'Noch offen'),
      offene.length > 0 && baue('ul', { class: 'wunschliste' }, ...offene.map(({ id, titel, genauer, geschicktAm }) => (id === inArbeit ? baue('li', {}, baueWunschfelder(id, () => bearbeite(null))) : baue('li', {}, baue('span', {}, titel, genauer && baue('small', {}, genauer), geschicktAm && baue('small', {}, `Bei Claude seit ${new Date(geschicktAm).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}`)),
        baue('button', { type: 'button', class: 'textknopf', 'aria-label': `„${titel}“ bearbeiten`, klick: () => bearbeite(id) }, 'Bearbeiten'), baueVorhandene({ id, titel }))))),
      verbunden && baue('p', { class: 'leise' }, 'Deine Wünsche gehen von selbst an Claude. Sonntags kommen neue Karten dazu, bis zu drei Wünsche pro Woche.'),
      problemDerAblage() && baue('p', {}, problemDerAblage()),
      problemDerAblage() && baue('button', { type: 'button', class: 'gross voll', klick: richteEin }, 'Neu verbinden'),
      !verbunden && offene.length > 0 && baue('p', { class: 'leise' }, 'Schick die Liste in irgendeinen Chat mit Claude und füge die Antwort hier ein. Die neuen Karten stehen dann ganz vorn in deinem Feed.'),
      offene.length > 0 && baue('button', { type: 'button', class: 'gross', klick: () => schicke(verbunden || neue.length === 0 ? offene : neue) }, verbunden ? 'Nicht warten, selbst schicken' : neue.length > 0 ? 'An Claude schicken' : 'Nochmal schicken'),
      offene.length > 0 && baue('button', { type: 'button', class: 'gross', klick: () => { schliesse(); oeffneImport({ antwort: true }); } }, 'Antwort einfügen'),
      !verbunden && !problemDerAblage() && baue('button', { type: 'button', class: 'textknopf', klick: richteEin }, 'Automatisch schicken lassen'),
      fertige.length > 0 && baue('h3', {}, 'Deine Karte ist da'),
      fertige.length > 0 && baue('ul', { class: 'wunschliste' }, ...fertige.map(({ karte }) => baue('li', {}, baue('span', {}, texteVon(karte).titel),
        baue('button', { type: 'button', class: 'textknopf', klick: () => { schliesse(); oeffneKartenblatt(karte); } }, 'Ansehen')))),
    ].filter(Boolean));
  }

  const schliesse = oeffneBlatt({
    titel: 'Will ich wissen',
    text: 'Ein Thema, ein Wort, eine Person, eine Frage oder ein Link zu einem Video.',
    inhalt: [formular, listen],
    beimSchliessen: () => zu.abort(),
  });
  zeichne();
  // Während du tippst, bleibt alles stehen.
  document.addEventListener('wuenscheuebertragen', () => inArbeit === null && listen.isConnected && zeichne(), { signal: zu.signal });
}

function baueVorhandene(wunsch) {
  const { kasten, zeige } = baueSchonda();
  zeige(wunsch);
  return kasten;
}

const auftrag = (liste) => `Diese Dinge möchte ich gern wissen:
${liste}

Such mir zu jedem Punkt einen guten Artikel oder eine andere verlässliche Quelle und schreib daraus eine Karte. Trag bei jeder Karte das angegebene Feld "wish" ein.
Steht hinter „Genauer“ etwas, richte dich danach: Darum geht es mir vor allem. Brauchst du für einen Punkt mehrere Karten, bekommen alle dasselbe "wish", aber jede eine eigene "id".
Steht dort „Habe ich schon“, kenne ich diese Karten. Such dann einen Artikel, der etwas Neues dazu erzählt.
Steht dort ein Link zu einem Video: Nimm Titel, Beschreibung und Transkript, wenn du sie öffnen kannst, und gib das Video als "source" an, bei YouTube mit "platform":"YouTube". Kommst du nicht an den Inhalt, nimm einen freien Artikel zum selben Thema und schreib das in die Einordnung. Tu nie so, als hättest du das Video gesehen.

${ANLEITUNG}`;
