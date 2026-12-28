// Bereich „Gemerkt“: für später Aufgehobenes, Lieblingsstellen, Notizen und Fakten.
import { baue } from './dom.js';
import { beurteile, beurteilteFakten } from './fakten.js';
import { alleKarten } from './karten.js';
import { oeffneKartenblatt, suchtext } from './kartenliste.js';
import { baueStelle, bearbeiteStelle } from './leseansicht.js';
import { alleMarkierungen } from './markierungen.js';
import { oeffneNotiz } from './notiz.js';
import { datenZu } from './nutzerdaten.js';
import { texteVon } from './sprache.js';
import { faerbe } from './themen.js';
import { baueWunschknopf } from './wuensche.js';
import { baueZeile } from './zeile.js';

const bereich = document.querySelector('#bereich-gesammelt');
const FAECHER = { spaeter: 'Für später', stellen: 'Stellen & Notizen', fakten: 'Fakten' };
const LEER = {
  spaeter: 'Tippe bei einer Karte auf „Später lesen“, dann wartet der Originalartikel hier auf dich.',
  stellen: 'Markiere beim Lesen Sätze, die dir gefallen. Sie sammeln sich hier wie in einem Zitatebuch, zusammen mit deinen Notizen.',
  fakten: 'Wische im Feed einen Fakt nach rechts, dann behältst du ihn hier.',
};

let fach = 'spaeter';
let thema = null;
const suche = baue('input', { type: 'search', class: 'suche', placeholder: 'Suchen', 'aria-label': 'Gemerktes durchsuchen', enterkeyhint: 'search' });
const reiter = baue('div', { class: 'reiter', role: 'group', 'aria-label': 'Was möchtest du sehen?' });
const filter = baue('div', { class: 'filter', role: 'group', 'aria-label': 'Nach Thema filtern' });
const liste = baue('div', { class: 'liste' });

export function starteGesammelt() {
  bereich.append(reiter, suche, filter, liste);
  suche.addEventListener('input', zeichne);
  for (const ereignis of ['bereichswechsel', 'kartenstand', 'leseansichtzu', 'sprachwechsel']) document.addEventListener(ereignis, zeichne);
}

async function zeichne() {
  if (bereich.hidden) return;
  const karten = await alleKarten();
  const eintraege = FACHINHALT[fach](karten);
  const themen = [...new Set(eintraege.map(({ karte }) => karte.topic))].sort();
  if (!themen.includes(thema)) thema = null;

  const wahl = (text, an, klick) => baue('button', { type: 'button', 'aria-pressed': an, klick: () => { klick(); zeichne(); } }, text);
  reiter.replaceChildren(...Object.entries(FAECHER).map(([name, text]) => wahl(text, name === fach, () => (fach = name))));
  filter.replaceChildren(...(themen.length > 1 ? [null, ...themen].map((name) => wahl(name ?? 'Alle', name === thema, () => (thema = name))) : []));

  const wort = suche.value.trim().toLowerCase();
  const sichtbar = eintraege.filter(({ karte, text }) => (!thema || karte.topic === thema) && (!wort || text.toLowerCase().includes(wort)));
  suche.hidden = eintraege.length === 0;
  liste.replaceChildren(...sichtbar.map(({ baue: bauen }) => bauen()));
  if (sichtbar.length === 0) liste.append(baue('p', { class: 'leer' }, eintraege.length === 0 ? LEER[fach] : 'Dazu habe ich nichts gefunden.'));
}

const neueste = (feld) => (a, b) => datenZu(b.id)[feld] - datenZu(a.id)[feld];

// Jedes Fach liefert Einträge: { karte, text (für die Suche), baue() }
const FACHINHALT = {
  spaeter: (karten) => karten.filter((karte) => datenZu(karte.id).spaeter).sort(neueste('spaeter'))
    .map((karte) => ({ karte, text: suchtext(karte), baue: () => baueZeile(karte, [
      karte.source?.minutes && `${karte.source.minutes} Min`, datenZu(karte.id).erklaerungGelesen ? 'Erklärung schon gelesen' : karte.source?.publication], () => oeffneKartenblatt(karte)) })),

  stellen: (karten) => {
    const nachId = new Map(karten.map((karte) => [karte.id, karte]));
    const stellen = alleMarkierungen().filter((stelle) => nachId.has(stelle.karte)).map((stelle) => {
      const karte = nachId.get(stelle.karte);
      return { karte, zeit: stelle.am, text: `${stelle.text} ${stelle.notiz} ${suchtext(karte)}`, baue: () => rahme(karte, baueStelle(stelle, () => bearbeiteStelle(stelle, zeichne))) };
    });
    const notizen = karten.filter((karte) => datenZu(karte.id).notiz?.trim()).map((karte) => ({
      karte, zeit: datenZu(karte.id).geaendert ?? 0, text: suchtext(karte),
      baue: () => rahme(karte, baue('button', { type: 'button', class: 'notizzettel', klick: () => oeffneNotiz(karte, zeichne) }, datenZu(karte.id).notiz)),
    }));
    return [...stellen, ...notizen].sort((a, b) => b.zeit - a.zeit);
  },

  fakten: () => beurteilteFakten().filter(({ urteil }) => urteil === 'interessant').map(({ fakt }) => ({
    karte: fakt, text: `${fakt.title} ${fakt.text} ${fakt.topic}`, baue: () => baueFakt(fakt),
  })),
};

// Unter jeder Stelle und Notiz steht, aus welchem Artikel sie kommt.
function rahme(karte, inhalt) {
  const rahmen = baue('div', { class: 'fundstueck' }, inhalt,
    baue('button', { type: 'button', class: 'textknopf', klick: () => oeffneKartenblatt(karte) }, texteVon(karte).titel));
  faerbe(rahmen, karte.topic);
  return rahmen;
}

function baueFakt(fakt) {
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
