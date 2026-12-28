// Prüft alle Karten und Fakten: node werkzeuge/pruefe.mjs [--links 2027-01-03.json]
// Mit --links wird auch nachgesehen, ob die Links dieser Datei erreichbar sind.
// Endet mit einem Fehler, wenn etwas nicht stimmt. Dann nicht hochladen.
import { readdir, readFile } from 'node:fs/promises';
import { pruefeDatei } from '../js/kartenpruefung.js';
import { THEMEN } from '../js/konfiguration.js';
import { MOTIVNAMEN } from '../js/motive.js';

const ordner = new URL('../inhalte/', import.meta.url);
const lies = async (name) => JSON.parse(await readFile(new URL(name, ordner), 'utf8'));
const probleme = [];
const melde = (wo, was) => probleme.push(`${wo}: ${was}`);

const namen = await lies('index.json');
for (const name of await readdir(ordner)) if (name !== 'index.json' && !namen.includes(name)) melde(name, 'steht nicht in index.json');

const karten = [];
const fakten = [];
for (const name of namen) {
  const ergebnis = pruefeDatei(await lies(name));
  ergebnis.fehler.forEach((fehler) => melde(name, fehler));
  karten.push(...ergebnis.karten.map((karte) => ({ ...karte, datei: name })));
  fakten.push(...ergebnis.fakten.map((fakt) => ({ ...fakt, datei: name })));
}

function doppelte(liste, was, wert) {
  const gesehen = new Set();
  for (const eintrag of liste) {
    if (gesehen.has(wert(eintrag))) melde(eintrag.id, `${was} gibt es doppelt`);
    gesehen.add(wert(eintrag));
  }
}
doppelte([...karten, ...fakten], 'Die id', ({ id }) => id);
doppelte(karten.filter(({ source }) => source), 'Den Artikel', ({ source }) => source.url.replace(/[?#].*$/, '').replace(/\/$/, ''));
doppelte(fakten, 'Den Titel', ({ title }) => title.toLowerCase());

// Beide Sprachen müssen gleich aufgebaut sein, sonst passen Markierungen und Fragen nicht zusammen.
const bauplan = ({ bullets, explanation, terms, quiz, review }) => JSON.stringify([
  bullets.length, explanation.minutes, explanation.blocks.map(({ t, items }) => [t, items?.length]), terms.length,
  quiz.map(({ answer, options }) => [answer, options.length]), review.length]);
const woerter = (text) => text.split(/\s+/).length;
const ids = new Set(karten.map(({ id }) => id));

for (const karte of karten) {
  const sage = (was) => melde(karte.id, was);
  if (!Object.hasOwn(THEMEN, karte.topic)) sage(`das Thema „${karte.topic}“ hat keine Farbe`);
  if (!MOTIVNAMEN.includes(karte.art)) sage(`das Bild „${karte.art}“ gibt es nicht`);
  if (karte.source?.paywall) sage('der Artikel ist nicht frei lesbar');
  if (karte.source && !karte.source.minutes) sage('die Lesezeit fehlt');
  if (karte.source?.language === 'en' && !karte.en) sage('die englische Fassung fehlt');
  if (karte.en && bauplan(karte) !== bauplan(karte.en)) sage('Deutsch und Englisch sind verschieden aufgebaut');
  for (const id of karte.related) if (!ids.has(id) || id === karte.id) sage(`verwandte Karte „${id}“ gibt es nicht`);
  for (const [sprache, texte] of [['deutsch', karte], ['englisch', karte.en]]) {
    if (!texte) continue;
    if (woerter(texte.blurb) > 80) sage(`Klappentext ${sprache} ist länger als 80 Wörter`);
    if (texte.explanation.blocks.at(-1).t !== 'check') sage(`die Einordnung ${sprache} fehlt am Ende`);
    if (texte.terms.some((begriff) => !begriff.text)) sage(`ein Begriff ${sprache} hat keine Erklärung`);
  }
}
for (const fakt of fakten) {
  if (!Object.hasOwn(THEMEN, fakt.topic)) melde(fakt.id, `das Thema „${fakt.topic}“ hat keine Farbe`);
  if (fakt.art && !MOTIVNAMEN.includes(fakt.art)) melde(fakt.id, `das Bild „${fakt.art}“ gibt es nicht`);
  if (fakt.title.length > 95 || fakt.text.length > 230) melde(fakt.id, 'ist zu lang für die Karte');
}

const datei = process.argv[process.argv.indexOf('--links') + 1];
if (process.argv.includes('--links')) {
  const adressen = [...new Set([...karten, ...fakten].filter((eintrag) => eintrag.datei === datei).map(({ source }) => source.url))];
  if (adressen.length === 0) melde(datei, 'enthält keine Links');
  const pruefeLink = async (adresse) => {
    const antwort = await fetch(adresse, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Mozilla/5.0' } }).catch(() => null);
    if (!antwort?.ok) melde(adresse, `nicht erreichbar (${antwort?.status ?? 'keine Antwort'})`);
  };
  // Höchstens drei gleichzeitig, um keine Seite zu belästigen.
  while (adressen.length > 0) await Promise.all(adressen.splice(0, 3).map(pruefeLink));
}

console.log(`${karten.length} Karten, ${fakten.length} Fakten, ${probleme.length} Probleme`);
probleme.forEach((problem) => console.log(`- ${problem}`));
if (probleme.length > 0) process.exitCode = 1;
