// „Will ich wissen“: ein Feld für alles, was dich neugierig macht. Daraus schreibt Claude Karten.
import { oeffneBlatt } from './blatt.js';
import { baue, melde, symbol } from './dom.js';
import { oeffneImport, schickeAnClaude } from './einlesen.js';
import { linkAus } from './eintrag.js';
import { alleKarten } from './karten.js';
import { oeffneKartenblatt } from './kartenliste.js';
import { istVideo } from './original.js';
import { ANLEITUNG } from './profil.js';
import { datenZu, istGelesen } from './nutzerdaten.js';
import { baueSchonda } from './schonda.js';
import { istVerbunden, problemDerAblage } from './uebertragung.js';
import { oeffneVerbinden } from './verbinden.js';
import { videoVon } from './video.js';
import { baueVorschau } from './vorschau.js';
import { baueZeile } from './zeile.js';
import { baueWunschfelder, erfuellteWuensche, merkeGeschickt, merkeWunsch, nameVon, neueWuensche, offeneWuensche, stehtSchonDa, wunschText } from './wuensche.js';

export async function oeffneWunschfeld() {
  const karten = await alleKarten();
  const zu = new AbortController();
  const feld = baue('input', { class: 'notizfeld', type: 'text', maxlength: '300', autocomplete: 'off', enterkeyhint: 'done', 'aria-label': 'Was willst du wissen?', placeholder: 'Hannah Arendt oder https://youtu.be/…' });
  const listen = baue('div', { class: 'wuensche' });
  const schonda = baueSchonda();
  const bild = baue('span', { class: 'erkannt-bild' }, symbol('abspielen')); // Zeigt das Vorschaubild, sobald es da ist.
  const erkannt = baue('div', { class: 'erkannt', hidden: '' }, bild, baue('span', {}, 'YouTube-Video erkannt. Deine Karte erklärt es dir, sagt, wie lange es dauert, und führt dich auf Wunsch direkt hin.'));
  const pruefe = () => {
    const link = linkAus(feld.value);
    const video = videoVon(link);
    erkannt.hidden = !video;
    if (video && video !== bild.dataset.video) {
      bild.dataset.video = video;
      bild.replaceChildren(symbol('abspielen'), baueVorschau(link, { klein: true }));
    }
    schonda.zeige({ titel: feld.value, link });
  };
  feld.addEventListener('input', pruefe);
  // Die Zwischenablage wird nur auf diesen Tipp gelesen. Das iPhone fragt vorher noch mit „Einsetzen“ nach.
  const setzeEin = async () => {
    const text = (await navigator.clipboard.readText().catch(() => '')).trim();
    if (!linkAus(text)) return melde('Kopier zuerst einen Link, zum Beispiel in YouTube über „Teilen“.');
    feld.value = text.slice(0, 300);
    pruefe();
  };
  const formular = baue('form', { class: 'wunschformular' }, feld,
    navigator.clipboard?.readText && baue('button', { type: 'button', class: 'textknopf', klick: setzeEin }, 'Kopierten Link einsetzen'),
    erkannt, schonda.kasten, baue('button', { type: 'submit', class: 'gross voll' }, 'Merken'));
  formular.addEventListener('submit', async (ereignis) => {
    ereignis.preventDefault();
    const eingabe = feld.value.trim();
    if (!eingabe) return feld.focus();
    try {
      const link = linkAus(eingabe);
      const ohneLink = eingabe.replace(/https?:\/\/\S+/i, '').trim();
      const nurLink = Boolean(link) && (!ohneLink || (ohneLink === eingabe && !/\s/.test(eingabe)));
      const doppelt = stehtSchonDa(link, karten);
      if (!doppelt) await merkeWunsch(nurLink ? link : ohneLink, link);
      feld.value = '';
      erkannt.hidden = true;
      schonda.zeige(null);
      melde(doppelt ? 'Das Video steht schon auf deiner Liste.' : 'Gemerkt');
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
    const fertige = [...new Set(erfuellteWuensche(karten).map(({ karte }) => karte))];
    const neuDa = fertige.filter((karte) => !istGelesen(datenZu(karte.id)));
    const gelesene = fertige.filter((karte) => !neuDa.includes(karte));
    const zeile = (karte) => baueZeile(karte, [karte.topic, istVideo(karte) && 'Video', karte.explanation.minutes && `Erklärung, ${karte.explanation.minutes} Min`], () => { schliesse(); oeffneKartenblatt(karte); });
    const verbunden = istVerbunden() && !problemDerAblage();
    listen.replaceChildren(...[
      neuDa.length > 0 && baue('h3', {}, neuDa.length === 1 ? 'Deine Karte ist da' : 'Deine Karten sind da'),
      neuDa.length > 0 && baue('div', { class: 'wunschkarten' }, ...neuDa.map(zeile)),
      offene.length > 0 && baue('h3', {}, 'Noch offen'),
      offene.length > 0 && baue('ul', { class: 'wunschliste' }, ...offene.map(({ id, titel, link, genauer, geschicktAm }) => (id === inArbeit ? baue('li', {}, baueWunschfelder(id, () => bearbeite(null))) : baue('li', {}, videoVon(link) && baueVorschau(link, { klein: true }), baue('span', {}, nameVon({ titel, link }), link && baue('small', {}, baue('a', { href: link, target: '_blank', rel: 'noopener noreferrer' }, link.replace(/^https?:\/\/(www\.)?/, ''))), genauer && baue('small', {}, genauer), geschicktAm && baue('small', {}, `Bei Claude seit ${new Date(geschicktAm).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}`)),
        baue('button', { type: 'button', class: 'textknopf', 'aria-label': `„${nameVon({ titel, link })}“ bearbeiten`, klick: () => bearbeite(id) }, 'Bearbeiten'), baueVorhandene({ id, titel, link }))))),
      verbunden && baue('p', { class: 'leise' }, 'Deine Wünsche gehen von selbst an Claude. Samstags kommen die Karten dazu.'),
      problemDerAblage() && baue('p', {}, problemDerAblage()),
      problemDerAblage() && baue('button', { type: 'button', class: 'gross voll', klick: richteEin }, 'Neu verbinden'),
      !verbunden && offene.length > 0 && baue('p', { class: 'leise' }, 'Schick die Liste in irgendeinen Chat mit Claude und füge die Antwort hier ein. Die neuen Karten stehen dann ganz vorn in deinem Feed.'),
      offene.length > 0 && baue('button', { type: 'button', class: 'gross', klick: () => schicke(verbunden || neue.length === 0 ? offene : neue) }, verbunden ? 'Nicht warten, selbst schicken' : neue.length > 0 ? 'An Claude schicken' : 'Nochmal schicken'),
      offene.length > 0 && baue('button', { type: 'button', class: 'gross', klick: () => { schliesse(); oeffneImport({ antwort: true }); } }, 'Antwort einfügen'),
      !verbunden && !problemDerAblage() && baue('button', { type: 'button', class: 'textknopf', klick: richteEin }, 'Automatisch schicken lassen'),
      gelesene.length > 0 && baue('details', { class: 'check' }, baue('summary', {}, 'Wünsche, die du schon gelesen hast'), ...gelesene.map(zeile)),
    ].filter(Boolean));
  }

  const schliesse = oeffneBlatt({
    titel: 'Will ich wissen',
    text: 'Ein Thema, ein Wort, eine Person, eine Frage oder der Link zu einem YouTube-Video.',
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
Steht dort ein Link zu einem Video: Nimm Titel, Beschreibung und Transkript, wenn du sie öffnen kannst, und gib das Video als "source" an: "publication" ist der Kanal, "minutes" die Länge des Videos, bei YouTube dazu "platform":"YouTube". Ergänze "watch" (ein bis zwei Sätze: Was hat man davon, es nach der Erklärung noch zu sehen?) und "moments" (die zwei bis vier besten Stellen, "at" in Sekunden: [{"at":247,"text":"…"}]). Kommst du nicht ans Transkript, bleibt das Video trotzdem "source": Schreib die Erklärung aus einem freien Artikel zum selben Thema, lass "moments" weg, setz "flags":["ohne-transkript"] und nenn den Artikel in der Einordnung. Tu nie so, als hättest du das Video gesehen.

${ANLEITUNG}`;
