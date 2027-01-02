// Prüft alle Karten, Fakten, Zeitpunkte, Rätsel und Wörter: node werkzeuge/pruefe.mjs [--links 2027-01-03.json]
// Mit --links wird auch nachgesehen, ob die Links dieser Datei erreichbar sind.
// Endet mit einem Fehler, wenn etwas nicht stimmt. Dann nicht hochladen.
import { readdir, readFile } from 'node:fs/promises';
import { findeBegriff } from '../js/begriffsuche.js';
import { pruefeDatei } from '../js/kartenpruefung.js';
import { STIMMUNGEN, THEMEN } from '../js/konfiguration.js';
import { MOTIVNAMEN } from '../js/motive.js';
import { videoVon } from '../js/video.js';

const ordner = new URL('../inhalte/', import.meta.url);
const lies = async (name) => JSON.parse(await readFile(new URL(name, ordner), 'utf8'));
const probleme = [];
const melde = (wo, was) => probleme.push(`${wo}: ${was}`);

const namen = await lies('index.json');
for (const name of await readdir(ordner)) if (name !== 'index.json' && !namen.includes(name)) melde(name, 'steht nicht in index.json');

const karten = [];
const fakten = [];
const zeitpunkte = [];
const raetsel = []; // Behauptungen und Zahlen zum Schätzen
const ausdruecke = []; // Wörter und Redewendungen
const staffeln = [];
for (const name of namen) {
  const ergebnis = pruefeDatei(await lies(name));
  ergebnis.fehler.forEach((fehler) => melde(name, fehler));
  karten.push(...ergebnis.karten.map((karte) => ({ ...karte, datei: name })));
  fakten.push(...ergebnis.fakten.map((fakt) => ({ ...fakt, datei: name })));
  zeitpunkte.push(...ergebnis.zeitpunkte.map((punkt) => ({ ...punkt, datei: name })));
  raetsel.push(...ergebnis.raetsel.map((eintrag) => ({ ...eintrag, datei: name })));
  staffeln.push(...ergebnis.staffeln.map((staffel) => ({ ...staffel, datei: name })));
  ausdruecke.push(...ergebnis.woerter.map((wort) => ({ ...wort, datei: name })));
}

function doppelte(liste, was, wert) {
  const gesehen = new Set();
  for (const eintrag of liste) {
    if (gesehen.has(wert(eintrag))) melde(eintrag.id, `${was} gibt es doppelt`);
    gesehen.add(wert(eintrag));
  }
}
doppelte([...karten, ...fakten, ...zeitpunkte, ...raetsel, ...ausdruecke, ...staffeln], 'Die id', ({ id }) => id);
// Ein langes Video darf für denselben Wunsch mehrere Karten tragen, sonst kommt jede Quelle nur einmal vor.
const quelleVon = ({ id, wish, source }) => (videoVon(source.url) ? `${videoVon(source.url)}${wish && ` ${id}`}` : source.url.replace(/[?#].*$/, '').replace(/\/$/, ''));
doppelte(karten.filter(({ source }) => source), 'Den Artikel', quelleVon);
doppelte(fakten, 'Den Titel', ({ title }) => title.toLowerCase());
doppelte(zeitpunkte, 'Den Titel', ({ title }) => title.toLowerCase());
doppelte(raetsel, 'Die Frage', ({ claim, question }) => (claim ?? question).toLowerCase());
doppelte(ausdruecke, 'Das Wort', ({ word }) => word.toLowerCase());

// Beide Sprachen müssen gleich aufgebaut sein, sonst passen Markierungen und Fragen nicht zusammen.
const bauplan = ({ bullets, explanation, sum, tell, short, watch, moments, terms, quiz, review }) => JSON.stringify([
  Boolean(watch), moments.map(({ at }) => at),
  bullets.length, explanation.minutes, explanation.blocks.map(({ t, items }) => [t, items?.length]), Boolean(sum), Boolean(tell), short.length, terms.length,
  quiz.map(({ answer, options }) => [answer, options.length]), review.length]);
const woerter = (text) => text.split(/\s+/).length;
const zeilen = (blocks) => blocks.flatMap(({ text, items }) => items ?? [text]);
const ids = new Set(karten.map(({ id }) => id));

for (const karte of karten) {
  const sage = (was) => melde(karte.id, was);
  if (!Object.hasOwn(THEMEN, karte.topic)) sage(`das Thema „${karte.topic}“ hat keine Farbe`);
  if (!MOTIVNAMEN.includes(karte.art)) sage(`das Bild „${karte.art}“ gibt es nicht`);
  if (karte.mood.length < 1 || karte.mood.length > 2 || !karte.mood.every((stimmung) => Object.hasOwn(STIMMUNGEN, stimmung))) sage(`„mood“ braucht eine oder zwei von: ${Object.keys(STIMMUNGEN).join(', ')}`);
  if (karte.terms.filter(({ main }) => main).length !== 1) sage('genau ein Begriff braucht „main“, der wichtigste');
  if (karte.source?.paywall) sage('der Artikel ist nicht frei lesbar');
  if (karte.source && !karte.source.minutes) sage('die Lesezeit fehlt');
  const video = videoVon(karte.source?.url);
  const ohneTranskript = karte.flags.includes('ohne-transkript');
  if (video && karte.source.platform !== 'YouTube') sage('bei einem Video muss „source.platform“ YouTube sein');
  if (video && karte.source.url !== `https://www.youtube.com/watch?v=${video}`) sage(`die Adresse des Videos soll https://www.youtube.com/watch?v=${video} sein`);
  if (video && !karte.watch) sage('„watch“ fehlt: Was hat man davon, das Video noch zu sehen?');
  if (video && ohneTranskript === karte.moments.length > 0) sage('ein Video braucht zwei bis vier „moments“, ohne Transkript keine');
  if (karte.moments.length === 1 || karte.moments.length > 4) sage('es sollen zwei bis vier „moments“ sein');
  if (karte.moments.some(({ at, text }, i) => at >= karte.source.minutes * 60 + 30 || at <= (karte.moments[i - 1]?.at ?? -1) || text.length > 60)) sage('„moments“ müssen im Video liegen, der Reihe nach stehen und kurz sein');
  if (!video && (karte.watch || karte.moments.length > 0)) sage('„watch“ und „moments“ gibt es nur bei YouTube-Videos');
  if (karte.source?.language === 'en' && !karte.en) sage('die englische Fassung fehlt');
  if (karte.en && bauplan(karte) !== bauplan(karte.en)) sage('Deutsch und Englisch sind verschieden aufgebaut');
  for (const id of karte.related) if (!ids.has(id) || id === karte.id) sage(`verwandte Karte „${id}“ gibt es nicht`);
  for (const [sprache, texte] of [['deutsch', karte], ['englisch', karte.en]]) {
    if (!texte) continue;
    if (woerter(texte.blurb) > 80) sage(`Klappentext ${sprache} ist länger als 80 Wörter`);
    if (texte.explanation.blocks.at(-1).t !== 'check') sage(`die Einordnung ${sprache} fehlt am Ende`);
    const laenge = woerter(zeilen(texte.explanation.blocks).join(' '));
    if (laenge < 450 || laenge > 900) sage(`die Erklärung ${sprache} hat ${laenge} Wörter, gedacht sind 500 bis 850`);
    if (texte.explanation.blocks.filter(({ t }) => t === 'easy').length !== 1) sage(`es soll genau einen Vergleich ${sprache} geben`);
    const fett = [...texte.sum.matchAll(/\*\*(.+?)\*\*/g)].map(([, wort]) => wort);
    if (!texte.sum) sage(`„sum“ ${sprache} fehlt, der Artikel in Kürze`);
    else if (woerter(texte.sum) < 30 || woerter(texte.sum) > 70) sage(`„sum“ ${sprache} hat ${woerter(texte.sum)} Wörter, gedacht sind 30 bis 70`);
    else if (fett.length < 1 || fett.length > 4) sage(`„sum“ ${sprache} braucht ein bis vier fette Begriffe`);
    if (!texte.tell) sage(`„tell“ ${sprache} fehlt, der Satz zum Weitererzählen`);
    if (texte.short.length !== 3) sage(`„short“ ${sprache} braucht genau drei Blätter`);
    texte.short.forEach((blatt, i) => { if (woerter(blatt) < 12 || woerter(blatt) > 38) sage(`„short“ ${sprache}, Blatt ${i + 1} hat ${woerter(blatt)} Wörter, gedacht sind 12 bis 38`); });
    if (texte.tell && woerter(texte.tell) > 60) sage(`„tell“ ${sprache} ist länger als 60 Wörter`);
    const klartext = zeilen(texte.explanation.blocks.filter(({ t }) => !['h', 'check'].includes(t))).map((zeile) => zeile.replaceAll('**', ''));
    for (const begriff of texte.terms) if (!klartext.some((zeile) => findeBegriff(zeile, begriff))) sage(`der Begriff „${begriff.term}“ ${sprache} steht nicht im Text, „wort“ muss die Stelle nennen`);
    if (texte.terms.some((begriff) => !begriff.text)) sage(`ein Begriff ${sprache} hat keine Erklärung`);
  }
}
// Staffeln: Die Folgen müssen da sein, in der richtigen Reihenfolge stehen und aufeinander verweisen.
for (const { id, topic, title, blurb, art, episodes, finale } of staffeln) {
  const sage = (was) => melde(id, was);
  if (!Object.hasOwn(THEMEN, topic)) sage(`das Thema „${topic}“ hat keine Farbe`);
  if (!MOTIVNAMEN.includes(art)) sage(`das Bild „${art}“ gibt es nicht`);
  if (title.length > 40 || woerter(blurb) > 45) sage('Titel (40 Zeichen) oder „blurb“ (45 Wörter) ist zu lang für die Einladung');
  if (episodes.length < 4 || episodes.length > 6) sage('eine Staffel hat vier bis sechs Folgen');
  if (finale.length !== 5 || finale.some((satz) => woerter(satz) > 35)) sage('„finale“ braucht genau fünf Sätze mit höchstens 35 Wörtern');
  episodes.forEach((folge, i) => {
    const karte = karten.find((eine) => eine.id === folge);
    if (!karte) return sage(`die Folge „${folge}“ gibt es nicht`);
    const letzte = i === episodes.length - 1;
    if (karte.series?.id !== id || karte.series.part !== i + 1) melde(folge, `„series“ muss auf ${id} und Folge ${i + 1} zeigen`);
    else if (Boolean(karte.series.recap) !== i > 0 || woerter(karte.series.recap) > 65) melde(folge, '„series.recap“ braucht jede Folge ab der zweiten, höchstens 65 Wörter');
    else if (Boolean(karte.series.teaser) === letzte || woerter(karte.series.teaser) > 55) melde(folge, '„series.teaser“ braucht jede Folge außer der letzten, höchstens 55 Wörter');
    if (karte.sources.length === 0) melde(folge, 'eine Folge braucht weitere Quellen in „sources“');
  });
}
for (const karte of karten) if (karte.series && !staffeln.some(({ id }) => id === karte.series.id)) melde(karte.id, `die Staffel „${karte.series.id}“ gibt es nicht`);

for (const fakt of fakten) {
  if (!Object.hasOwn(THEMEN, fakt.topic)) melde(fakt.id, `das Thema „${fakt.topic}“ hat keine Farbe`);
  if (fakt.art && !MOTIVNAMEN.includes(fakt.art)) melde(fakt.id, `das Bild „${fakt.art}“ gibt es nicht`);
  if (fakt.title.length > 95 || fakt.text.length > 230) melde(fakt.id, 'ist zu lang für die Karte');
}

const FAECHER = ['musik', 'malerei', 'literatur', 'philosophie', 'wissenschaft', 'herrschaft', 'politik', 'glaube', 'entdeckung', 'buehne', 'sport', 'mode'];
for (const punkt of zeitpunkte) {
  if (!Object.hasOwn(THEMEN, punkt.topic)) melde(punkt.id, `das Thema „${punkt.topic}“ hat keine Farbe`);
  if (!punkt.id.startsWith('zeit-')) melde(punkt.id, 'die id muss mit zeit- beginnen');
  if (!punkt.hint) melde(punkt.id, '„hint“ fehlt');
  if (!MOTIVNAMEN.includes(punkt.art)) melde(punkt.id, `das Bild „${punkt.art}“ gibt es nicht`);
  if (punkt.title.length > 60 || punkt.text.length > 300) melde(punkt.id, 'ist zu lang für die Spiele');
  if (punkt.kind === 'person' && punkt.clues.length !== 4) melde(punkt.id, 'braucht vier Hinweise („clues“) für „Wer war’s?“');
  if (punkt.kind === 'person' && (punkt.roles.length === 0 || punkt.roles.some((fach) => !FAECHER.includes(fach)))) melde(punkt.id, `„roles“ braucht mindestens eins von: ${FAECHER.join(', ')}`);
  if (punkt.clues.some((hinweis) => hinweis.length > 110 || punkt.title.split(/\s+/).some((teil) => teil.length > 4 && hinweis.includes(teil)))) melde(punkt.id, 'ein Hinweis ist zu lang oder verrät den Namen');
  if (`${punkt.title} ${punkt.hint}`.includes(String(Math.abs(punkt.year)))) melde(punkt.id, 'verrät das Jahr schon vor dem Raten');
}

for (const { id, sorte, topic, art, claim, real, truth, question, text, unit } of raetsel) {
  if (!Object.hasOwn(THEMEN, topic)) melde(id, `das Thema „${topic}“ hat keine Farbe`);
  if (!MOTIVNAMEN.includes(art)) melde(id, `das Bild „${art}“ gibt es nicht`);
  if (!id.startsWith(sorte === 'zahl' ? 'zahl-' : 'echt-')) melde(id, 'die id muss mit echt- oder zahl- beginnen');
  if ((claim ?? question).length > 95 || truth?.length > 80 || text.length > 230 || unit?.length > 24) melde(id, 'ist zu lang für die Spiele');
  if (real && truth) melde(id, 'stimmt, braucht also kein „truth“');
}

for (const { id, kind, topic, word, meaning, example, origin } of ausdruecke) {
  if (topic && (kind !== 'wort' || !Object.hasOwn(THEMEN, topic))) melde(id, `das Thema „${topic}“ passt nicht`);
  if (!id.startsWith(kind === 'wort' ? 'wort-' : 'rede-')) melde(id, 'die id muss mit wort- oder rede- beginnen');
  if (kind === 'wort' && !topic && /\s/.test(word)) melde(id, 'ein Wort darf kein Leerzeichen haben');
  if (word.length > 45 || meaning.length > 90 || example.length > 110 || origin.length > 220) melde(id, 'ist zu lang für die Seite');
  if (meaning.toLowerCase().includes(word.toLowerCase())) melde(id, 'die Bedeutung verrät das Wort im Quiz');
}

const datei = process.argv[process.argv.indexOf('--links') + 1];
if (process.argv.includes('--links')) {
  const adressen = [...new Set([...karten, ...fakten, ...zeitpunkte, ...raetsel, ...ausdruecke].filter((eintrag) => eintrag.datei === datei).flatMap(({ source, sources = [] }) => [source, ...sources].map(({ url }) => url)))];
  if (adressen.length === 0) melde(datei, 'enthält keine Links');
  const pruefeLink = async (adresse) => {
    // Ein gelöschtes Video antwortet trotzdem mit 200, nur diese Abfrage verrät es.
    const ziel = videoVon(adresse) ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(adresse)}` : adresse;
    const antwort = await fetch(ziel, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Mozilla/5.0' } }).catch(() => null);
    if (!antwort?.ok) melde(adresse, `nicht erreichbar (${antwort?.status ?? 'keine Antwort'})`);
  };
  // Höchstens drei gleichzeitig, um keine Seite zu belästigen.
  while (adressen.length > 0) await Promise.all(adressen.splice(0, 3).map(pruefeLink));
}

console.log(`${karten.length} Karten, ${fakten.length} Fakten, ${zeitpunkte.length} Zeitpunkte, ${raetsel.length} Rätsel, ${ausdruecke.length} Wörter, ${staffeln.length === 1 ? '1 Staffel' : `${staffeln.length} Staffeln`}, ${probleme.length} Probleme`);
probleme.forEach((problem) => console.log(`- ${problem}`));
if (probleme.length > 0) process.exitCode = 1;
