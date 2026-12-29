// Interessenprofil: Was machst du mit den Karten, und welche Themen magst du deshalb?
import { beurteilteFakten } from './fakten.js';
import { PUNKTE } from './konfiguration.js';
import { alleMarkierungen } from './markierungen.js';
import { MOTIVNAMEN } from './motive.js';
import { datenZu, istEigen } from './nutzerdaten.js';
import { texteVon } from './sprache.js';
import { alsZahl } from './sterne.js';
import { wunschText } from './wuensche.js';

function punkteFuer(karte, markierte) {
  const daten = datenZu(karte.id);
  let punkte = daten.bewertung ? PUNKTE[daten.bewertung] : 0;
  for (const feld of ['umgedreht', 'originalGeoeffnet', 'spaeter', 'erklaerungGelesen', 'notiz', 'originalGelesen']) {
    if (daten[feld]) punkte += PUNKTE[feld];
  }
  if (daten.sterne) punkte += (daten.sterne - 2.5) * PUNKTE.stern;
  return punkte + (markierte.has(karte.id) ? PUNKTE.markierung : 0);
}

// Gibt pro Thema Gewicht (für die Auswahl im Feed) und Anteil in Prozent (zum Anzeigen) zurück.
export function berechneProfil(karten) {
  const markierte = new Set(alleMarkierungen().map((stelle) => stelle.karte));
  const themen = new Map();
  for (const karte of karten) {
    const stand = themen.get(karte.topic) ?? { punkte: 0, reaktionen: 0 };
    const punkte = punkteFuer(karte, markierte);
    stand.punkte += punkte;
    stand.reaktionen += punkte === 0 ? 0 : 1; // Nur vorbeigewischt sagt nichts aus.
    themen.set(karte.topic, stand);
  }
  for (const { fakt, urteil } of beurteilteFakten()) {
    if (urteil !== 'interessant') continue; // „Weiter“ kann auch heißen, dass du es schon wusstest.
    const stand = themen.get(fakt.topic) ?? { punkte: 0, reaktionen: 0 };
    stand.punkte += PUNKTE.faktInteressant;
    stand.reaktionen += 0.25; // Ein Fakt sagt weniger aus als ein ganzer Artikel.
    themen.set(fakt.topic, stand);
  }
  const summe = [...themen.values()].reduce((bisher, { punkte }) => bisher + Math.max(0, punkte), 0);
  for (const stand of themen.values()) {
    // Durchschnitt pro Karte, mit der du etwas gemacht hast. Die +2 bremst, solange es erst wenige waren.
    // Die Grenzen sorgen dafür, dass kein Thema ganz verschwindet oder alles verdrängt.
    stand.gewicht = Math.min(3, Math.max(0.35, 1 + stand.punkte / (stand.reaktionen + 2) / 4));
    stand.anteil = summe > 0 ? Math.round((Math.max(0, stand.punkte) / summe) * 100) : 0;
  }
  return themen;
}

// Damit Claude Karten schreibt, die man direkt in die App einfügen kann.
export const ANLEITUNG = `Schreib mir daraus Karten für meinen Wissens-Feed und antworte mit einem einzigen JSON-Block:
{"format":"wissensfeed","version":1,"cards":[{
"id":"JJJJ-MM-kurzer-name","kind":"artikel","created":"JJJJ-MM-TT","topic":"Psychologie","subtopic":"…",
"type":"essay | ratgeber | meinung | journalismus | wissenschaft","typeLabel":"Persönlicher Essay","title":"Titel auf Deutsch",
"source":{"title":"Originaltitel","publication":"…","platform":"…","url":"https://…","language":"en","minutes":12,"paywall":false},
"bullets":["…","…","…"],"blurb":"Klappentext, höchstens 80 Wörter",
"explanation":{"minutes":4,"blocks":[{"t":"h","text":"…"},{"t":"p","text":"mit **fett**"},{"t":"ul","items":["…"]},{"t":"ol","items":["…"]},{"t":"easy","text":"einfach erklärt"},{"t":"check","label":"Einordnung","text":"…"}]},
"tell":"Ein bis zwei Sätze zum Weitererzählen","terms":[{"term":"Fachbegriff","text":"in ein bis zwei Sätzen erklärt"}],"quiz":[{"q":"…","options":["A","B","C"],"answer":0}],"review":[{"q":"…","a":"…"}],"related":[],"flags":[],"art":"…","en":{}}],
"facts":[{"id":"fakt-kurzer-name","topic":"Natur","title":"Der Fakt in einem kurzen Satz","text":"Ein bis zwei Sätze dazu.","source":{"title":"Wikipedia: …","url":"https://…"}}],
"words":[{"id":"wort-kurzer-name","kind":"wort | redewendung","topic":"Thema, nur bei Fachwörtern","word":"…","meaning":"Bedeutung, ohne das Wort selbst","example":"Ein Satz, den man wirklich so sagt","origin":"Woher es kommt","source":{"title":"Wiktionary: …","url":"https://…"}}]}
Dabei gilt:
- Nur echte Artikel mit geprüftem Link, die ohne Anmeldung und ohne Bezahlung ganz lesbar sind. Lies sie vorher. Alles in eigenen Worten, unsichere Behauptungen einordnen.
- Dazu etwa zehn Fakten mit frei lesbarer Quelle: Allgemeinwissen oder Nützliches für den Alltag, keine Legenden.
- Gern auch ein paar Fachwörter, die man in Gesprächen brauchen kann, und ab und zu ein schönes Wort oder eine Redewendung. Herkunft nachschlagen.
- Die Erklärung ist das Wichtigste, denn meistens lese ich nur sie: 500 bis 850 Wörter, schön erzählt und inhaltlich vollständig.
- "art" ist das Bild der Karte, eins von: ${MOTIVNAMEN.join(', ')}.
- Bei englischen Artikeln enthält "en" dieselben Texte auf Englisch, mit gleich vielen Blöcken: typeLabel, bullets, blurb, explanation, tell, terms, quiz, review. Bei deutschen Artikeln "en" weglassen und "language":"de" setzen.`;

function besteListe(karten) {
  const sterne = (karte) => datenZu(karte.id).sterne ?? 0;
  return karten.filter((karte) => sterne(karte) >= 3.5).sort((a, b) => sterne(b) - sterne(a)).slice(0, 8)
    .map((karte) => `„${texteVon(karte).titel}“ (${karte.topic}, ${alsZahl(sterne(karte))} von 5 Sternen)`).join(', ') || 'noch nichts';
}

// Der Text für „Profil für Claude kopieren“.
export function profilText(karten) {
  const titel = (liste) => liste.map((karte) => `„${texteVon(karte).titel}“ (${karte.topic})`).join(', ') || 'noch nichts';
  const nach = (feld) => karten.filter((karte) => datenZu(karte.id)[feld]).sort((a, b) => datenZu(b.id)[feld] - datenZu(a.id)[feld]).slice(0, 8);
  const bewertet = (wert) => karten.filter((karte) => datenZu(karte.id).bewertung === wert).slice(-8);
  const anteile = [...berechneProfil(karten)].filter(([, { anteil }]) => anteil > 0).sort(([, a], [, b]) => b.anteil - a.anteil).map(([thema, { anteil }]) => `${thema} ${anteil} %`);
  return [
    'Mein Interessenprofil aus dem Wissens-Feed:',
    `Themen: ${anteile.join(', ') || 'noch keine Tendenz'}`,
    `Mehr davon: ${titel(bewertet('mehr'))}`,
    `Weniger davon: ${titel(bewertet('weniger'))}`,
    `Am besten bewertet: ${besteListe(karten)}`,
    `Originalartikel gelesen: ${titel(nach('originalGelesen'))}`,
    `Erklärung gelesen: ${titel(nach('erklaerungGelesen'))}`,
    `Für später aufgehoben: ${titel(nach('spaeter'))}`,
    `Dazu wünsche ich mir eine eigene Karte (Feld "wish" mit angeben):\n${wunschText(karten) || 'gerade nichts'}`,
    '',
    'Such mir bitte passende neue Artikel, dazu ein oder zwei aus Themen, die hier fehlen.',
    `Diese Karten habe ich schon (ids): ${karten.filter(({ id }) => !istEigen(datenZu(id))).map((karte) => karte.id).join(', ')}`,
    '',
    ANLEITUNG,
  ].join('\n');
}
