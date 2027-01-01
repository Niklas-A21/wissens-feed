// Interessenprofil: Was machst du mit den Karten, und welche Themen magst du deshalb?
import { beurteilteFakten } from './fakten.js';
import { PUNKTE, STIMMUNGEN, VORBEI } from './konfiguration.js';
import { alleMarkierungen } from './markierungen.js';
import { MOTIVNAMEN } from './motive.js';
import { datenZu, istEigen } from './nutzerdaten.js';
import { vorbeiAnteil } from './runde.js';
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
  const holeStand = (thema) => themen.get(thema) ?? { punkte: 0, reaktionen: 0, gesehen: 0, vorbei: 0 };
  for (const karte of karten) {
    const stand = holeStand(karte.topic);
    const punkte = punkteFuer(karte, markierte);
    stand.punkte += punkte;
    if (punkte !== 0) stand.reaktionen += 1;
    if (datenZu(karte.id).zuletztGezeigt) stand.gesehen += 1;
    if (punkte === 0) stand.vorbei += vorbeiAnteil(datenZu(karte.id));
    themen.set(karte.topic, stand);
  }
  for (const { fakt, urteil } of beurteilteFakten()) {
    if (urteil === 'gewusst') continue; // Sagt nicht, ob es dich interessiert.
    const stand = holeStand(fakt.topic);
    // Ein Fakt sagt weniger aus als ein ganzer Artikel.
    stand.gesehen += 0.25;
    if (urteil === 'interessant') {
      stand.punkte += PUNKTE.faktInteressant;
      stand.reaktionen += 0.25;
    } else stand.vorbei += 0.25;
    themen.set(fakt.topic, stand);
  }
  const summe = [...themen.values()].reduce((bisher, { punkte }) => bisher + Math.max(0, punkte), 0);
  for (const stand of themen.values()) {
    // Durchschnitt pro Karte, mit der du etwas gemacht hast. Die +2 bremst, solange es erst wenige waren.
    // Die Grenzen sorgen dafür, dass kein Thema ganz verschwindet oder alles verdrängt.
    // Vorbeiwischen zieht nur ganz leicht nach unten.
    const vorbei = 1 - VORBEI.thema * (stand.vorbei / (stand.gesehen + 2));
    stand.gewicht = Math.min(3, Math.max(0.35, (1 + stand.punkte / (stand.reaktionen + 2) / 4) * vorbei));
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
"sum":"Die Kernaussage in zwei bis drei Sätzen, wichtige Begriffe **fett**","tell":"Ein bis zwei Sätze zum Weitererzählen","short":["Eine Szene oder Frage, die neugierig macht","wie es weitergeht","die Auflösung"],"terms":[{"term":"Fachbegriff","main":true,"text":"in ein bis zwei Sätzen erklärt"}],"quiz":[{"q":"…","options":["A","B","C"],"answer":0}],"review":[{"q":"…","a":"…"}],"related":[],"flags":[],"mood":["staunen"],"art":"…","en":{}}],
"facts":[{"id":"fakt-kurzer-name","topic":"Natur","title":"Der Fakt in einem kurzen Satz","text":"Ein bis zwei Sätze dazu.","source":{"title":"Wikipedia: …","url":"https://…"}}],
"words":[{"id":"wort-kurzer-name","kind":"wort | redewendung","topic":"Thema, nur bei Fachwörtern","word":"…","meaning":"Bedeutung, ohne das Wort selbst","example":"Ein Satz, den man wirklich so sagt","origin":"Woher es kommt","source":{"title":"Wiktionary: …","url":"https://…"}}]}
Dabei gilt:
- Nur echte Artikel mit geprüftem Link, die ohne Anmeldung und ohne Bezahlung ganz lesbar sind. Lies sie vorher. Alles in eigenen Worten, unsichere Behauptungen einordnen.
- Dazu etwa zehn Fakten mit frei lesbarer Quelle: Allgemeinwissen oder Nützliches für den Alltag, keine Legenden.
- Gern auch ein paar Fachwörter, die man in Gesprächen brauchen kann, und ab und zu ein schönes Wort oder eine Redewendung. Herkunft nachschlagen.
- Die Erklärung ist das Wichtigste, denn meistens lese ich nur sie: 500 bis 850 Wörter, schön erzählt und inhaltlich vollständig.
- "short" ist die Kurzfassung zum Durchtippen: genau drei Blätter zu je 12 bis 38 Wörtern, danach kommt "tell" als Pointe. Nichts doppelt erzählen.
- Zwei bis vier Begriffe pro Karte. Genau einer bekommt "main":true: der, der das ganze Phänomen benennt.
- "art" ist das Bild der Karte, eins von: ${MOTIVNAMEN.join(', ')}.
- "mood" ist die Stimmung, eine oder zwei von: ${Object.keys(STIMMUNGEN).join(', ')}.
- Bei englischen Artikeln enthält "en" dieselben Texte auf Englisch, mit gleich vielen Blöcken: typeLabel, bullets, blurb, explanation, sum, tell, short, terms, quiz, review. Bei deutschen Artikeln "en" weglassen und "language":"de" setzen.`;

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
