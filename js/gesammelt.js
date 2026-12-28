// Bereich „Gesammelt“: für später Aufgehobenes, Lieblingsstellen, Notizen und Gelesenes.
import { oeffneBlatt } from './blatt.js';
import { baue } from './dom.js';
import { alleKarten } from './karten.js';
import { baueStelle, bearbeiteStelle, oeffneLeseansicht } from './leseansicht.js';
import { alleMarkierungen } from './markierungen.js';
import { motivFuer, varianteVon } from './motive.js';
import { oeffneNotiz } from './notiz.js';
import { datenZu, istGelesen } from './nutzerdaten.js';
import { baueOriginalLink, baueSpaeterKnopf } from './original.js';
import { texteVon } from './sprache.js';
import { faerbe } from './themen.js';

const bereich = document.querySelector('#bereich-gesammelt');
const FAECHER = { spaeter: 'Für später', stellen: 'Stellen & Notizen', gelesen: 'Gelesen' };
const LEER = {
  spaeter: 'Tippe bei einer Karte auf „Später lesen“, dann wartet der Originalartikel hier auf dich.',
  stellen: 'Markiere beim Lesen Sätze, die dir gefallen. Sie sammeln sich hier wie in einem Zitatebuch, zusammen mit deinen Notizen.',
  gelesen: 'Hier findest du wieder, was du gelesen hast.',
};

let fach = 'spaeter';
let thema = null;
const suche = baue('input', { type: 'search', class: 'suche', placeholder: 'Suchen', 'aria-label': 'Gesammeltes durchsuchen', enterkeyhint: 'search' });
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

const suchtext = (karte) => [karte.title, karte.source?.title, karte.source?.publication, karte.topic, karte.subtopic, ...karte.terms, datenZu(karte.id).notiz].join(' ');
const neueste = (feld) => (a, b) => datenZu(b.id)[feld] - datenZu(a.id)[feld];

// Jedes Fach liefert Einträge: { karte, text (für die Suche), baue() }
const FACHINHALT = {
  spaeter: (karten) => karten.filter((karte) => datenZu(karte.id).spaeter).sort(neueste('spaeter'))
    .map((karte) => ({ karte, text: suchtext(karte), baue: () => baueZeile(karte, [
      karte.source?.minutes && `${karte.source.minutes} Min`, datenZu(karte.id).erklaerungGelesen ? 'Erklärung schon gelesen' : karte.source?.publication]) })),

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

  gelesen: (karten) => {
    const zeit = ({ id }) => Math.max(datenZu(id).erklaerungGelesen ?? 0, datenZu(id).originalGelesen ?? 0);
    return karten.filter((karte) => istGelesen(datenZu(karte.id))).sort((a, b) => zeit(b) - zeit(a))
      .map((karte) => ({ karte, text: suchtext(karte), baue: () => baueZeile(karte, [karte.topic, datenZu(karte.id).originalGelesen ? 'Original gelesen' : 'Erklärung gelesen']) }));
  },
};

// Unter jeder Stelle und Notiz steht, aus welchem Artikel sie kommt.
function rahme(karte, inhalt) {
  const rahmen = baue('div', { class: 'fundstueck' }, inhalt,
    baue('button', { type: 'button', class: 'textknopf', klick: () => oeffneKartenblatt(karte) }, texteVon(karte).titel));
  faerbe(rahmen, karte.topic);
  return rahmen;
}

function baueZeile(karte, angaben) {
  const texte = texteVon(karte);
  const zeile = baue('button', { type: 'button', class: 'zeile', klick: () => oeffneKartenblatt(karte) },
    baue('span', { class: 'bild' }, motivFuer(karte, 'YMid')),
    baue('span', {}, baue('strong', { lang: texte.titelSprache }, texte.titel), baue('small', {}, angaben.filter(Boolean).join(' · '))));
  faerbe(zeile, karte.topic, varianteVon(karte.id));
  return zeile;
}

function oeffneKartenblatt(karte) {
  const texte = texteVon(karte);
  const schliesse = oeffneBlatt({
    titel: texte.titel,
    text: texte.blurb,
    inhalt: [
      karte.source && baueOriginalLink(karte, 'gross voll'),
      baue('button', { type: 'button', class: 'gross', klick: () => { schliesse(); oeffneLeseansicht(karte); } }, 'Ausführlich erklärt'),
      karte.source && baueSpaeterKnopf(karte, 'textknopf', { aus: 'Original später lesen', an: 'Von der Liste nehmen' }),
    ],
  });
}
