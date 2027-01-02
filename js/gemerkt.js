// „Gemerkt“ in „Mein Wissen“: Aufgehobenes, Lieblingsstellen, Notizen, Fakten und Weitergewischtes.
import { baue } from './dom.js';
import { beurteile, beurteilteFakten } from './fakten.js';
import { enthaelt, oeffneKartenblatt, suchtext } from './kartenliste.js';
import { baueStelle, bearbeiteStelle } from './leseansicht.js';
import { alleMarkierungen } from './markierungen.js';
import { oeffneNotiz } from './notiz.js';
import { baueErzaehlbox } from './teilen.js';
import { mitgenommene } from './wiederholungen.js';
import { datenZu, istEigen, istGelesen } from './nutzerdaten.js';
import { texteVon } from './sprache.js';
import { faerbe } from './themen.js';
import { baueWunschknopf } from './wuensche.js';
import { baueZeile } from './zeile.js';

const FAECHER = { spaeter: 'Für später', pointen: 'Zum Erzählen', stellen: 'Stellen & Notizen', fakten: 'Fakten', vorbei: 'Vorbeigewischt' };
const LEER = {
  spaeter: 'Tippe bei einer Karte auf „Später lesen“, dann wartet der Originalartikel hier auf dich.',
  pointen: 'Tippe am Ende einer kurzen Geschichte auf „Nehm ich mit“. Dann liegt hier Gesprächsstoff für den nächsten Abend mit Freunden.',
  stellen: 'Markiere beim Lesen Sätze, die dir gefallen. Sie sammeln sich hier wie in einem Zitatebuch, zusammen mit deinen Notizen.',
  fakten: 'Wische im Feed einen Fakt nach rechts, dann behältst du ihn hier.',
  vorbei: 'Hier findest du alle Karten wieder, die du weitergewischt und noch nicht gelesen hast.',
};

export function baueGemerktes() {
  let karten = [];
  let fach = 'spaeter';
  let thema = '';
  const faecher = baue('div', { class: 'filter', role: 'group', 'aria-label': 'Was möchtest du sehen?' });
  const suche = baue('input', { type: 'search', class: 'suche', placeholder: 'Suchen', 'aria-label': 'Gemerktes durchsuchen', enterkeyhint: 'search' });
  const auswahl = baue('select', { 'aria-label': 'Nach Thema filtern' });
  const kopf = baue('div', { class: 'sortierung' }, baue('span', { class: 'leise' }, 'Thema'), auswahl);
  const liste = baue('div', { class: 'liste' });
  suche.addEventListener('input', zeichne);
  auswahl.addEventListener('change', () => {
    thema = auswahl.value;
    zeichne();
  });

  function zeichne() {
    const eintraege = FACHINHALT[fach](karten, zeichne);
    const themen = [...new Set(eintraege.map(({ karte }) => karte.topic))].sort((a, b) => a.localeCompare(b, 'de'));
    if (!themen.includes(thema)) thema = '';
    faecher.replaceChildren(...Object.entries(FAECHER).map(([name, text]) =>
      baue('button', { type: 'button', 'aria-pressed': name === fach, klick: () => { fach = name; zeichne(); } }, text)));
    auswahl.replaceChildren(baue('option', { value: '' }, 'Alle Themen'), ...themen.map((name) => baue('option', { value: name }, name)));
    auswahl.value = thema;
    kopf.hidden = themen.length < 2;
    suche.hidden = eintraege.length === 0;

    const wort = suche.value.trim().toLowerCase();
    const sichtbar = eintraege.filter(({ karte, text }) => (!thema || karte.topic === thema) && (!wort || enthaelt(text.toLowerCase(), wort)));
    liste.replaceChildren(...sichtbar.map(({ baue: bauen }) => bauen()));
    if (sichtbar.length === 0) liste.append(baue('p', { class: 'leer' }, eintraege.length === 0 ? LEER[fach] : 'Dazu habe ich nichts gefunden.'));
  }

  return {
    element: baue('div', {}, faecher, suche, kopf, liste),
    zeige(neueKarten) {
      karten = neueKarten;
      zeichne();
    },
  };
}

// Weitergewischt, aber weder gelesen noch aussortiert. Das Neueste zuerst.
export const vorbeigewischte = (karten) => karten
  .filter(({ id }) => { const daten = datenZu(id); return daten.zuletztGezeigt && !istGelesen(daten) && daten.bewertung !== 'weniger'; })
  .sort(neueste('zuletztGezeigt'));

export const baueKartenzeile = (karte) => baueZeile(karte, [karte.topic, karte.explanation.minutes && `Erklärung, ${karte.explanation.minutes} Min`], () => oeffneKartenblatt(karte));

const neueste = (feld) => (a, b) => datenZu(b.id)[feld] - datenZu(a.id)[feld];

// Jedes Fach liefert Einträge: { karte, text (für die Suche), baue() }. zeichne() baut die Liste neu.
const FACHINHALT = {
  spaeter: (karten) => karten.filter((karte) => datenZu(karte.id).spaeter).sort(neueste('spaeter'))
    .map((karte) => ({ karte, text: suchtext(karte), baue: () => baueZeile(karte, [
      karte.source?.minutes && `${karte.source.minutes} Min`, datenZu(karte.id).erklaerungGelesen ? 'Erklärung schon gelesen' : karte.source?.publication], () => oeffneKartenblatt(karte)) })),

  vorbei: (karten) => vorbeigewischte(karten).map((karte) => ({ karte, text: suchtext(karte), baue: () => baueKartenzeile(karte) })),

  pointen: (karten) => mitgenommene().map(({ karte: id }) => karten.find((karte) => karte.id === id)).filter((karte) => karte && texteVon(karte).tell)
    .map((karte) => ({ karte, text: `${texteVon(karte).tell} ${suchtext(karte)}`, baue: () => rahme(karte, baueErzaehlbox(texteVon(karte), karte)) })),

  stellen: (karten, zeichne) => {
    const nachId = new Map(karten.map((karte) => [karte.id, karte]));
    const stellen = alleMarkierungen().filter((stelle) => nachId.has(stelle.karte)).map((stelle) => {
      const karte = nachId.get(stelle.karte);
      return { karte, zeit: stelle.am, text: `${stelle.text} ${stelle.notiz} ${suchtext(karte)}`, baue: () => rahme(karte, baueStelle(stelle, () => bearbeiteStelle(stelle, zeichne))) };
    });
    const notizen = karten.filter(({ id }) => datenZu(id).notiz?.trim() && !istEigen(datenZu(id))).map((karte) => ({
      karte, zeit: datenZu(karte.id).geaendert ?? 0, text: suchtext(karte),
      baue: () => rahme(karte, baue('button', { type: 'button', class: 'notizzettel', klick: () => oeffneNotiz(karte, zeichne) }, datenZu(karte.id).notiz)),
    }));
    return [...stellen, ...notizen].sort((a, b) => b.zeit - a.zeit);
  },

  fakten: (karten, zeichne) => beurteilteFakten().filter(({ urteil }) => urteil === 'interessant').map(({ fakt }) => ({
    karte: fakt, text: `${fakt.title} ${fakt.text} ${fakt.topic}`, baue: () => baueFakt(fakt, zeichne),
  })),
};

// Unter jeder Stelle und Notiz steht, aus welchem Artikel sie kommt.
function rahme(karte, inhalt) {
  const rahmen = baue('div', { class: 'fundstueck' }, inhalt,
    baue('button', { type: 'button', class: 'textknopf', klick: () => oeffneKartenblatt(karte) }, texteVon(karte).titel));
  faerbe(rahmen, karte.topic);
  return rahmen;
}

function baueFakt(fakt, zeichne) {
  const eintrag = baue('article', { class: 'fundstueck fakt' },
    baue('p', { class: 'fakt-thema' }, fakt.topic),
    baue('h2', {}, fakt.title),
    baue('p', {}, fakt.text),
    baueWunschknopf(fakt),
    baue('p', { class: 'fakt-fuss' },
      baue('a', { class: 'textknopf', href: fakt.source.url, target: '_blank', rel: 'noopener noreferrer' }, fakt.source.title),
      baue('button', { type: 'button', class: 'textknopf', klick: async () => { await beurteile(fakt.id, 'entfernt'); zeichne(); } }, 'Entfernen')));
  faerbe(eintrag, fakt.topic);
  return eintrag;
}
