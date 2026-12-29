// Entscheidet, welche Karten in eine Runde kommen. Reine Rechenlogik ohne Anzeige.
import { HOECHSTENS_TAGE, WIEDER_NACH_TAGEN } from './konfiguration.js';
import { istGelesen } from './nutzerdaten.js';

export const WUNSCHHINWEIS = 'Das wolltest du wissen';

const TAG = 24 * 60 * 60 * 1000;
const NEU_BONUS = 5; // Neue Karten haben Vorrang vor bekannten.
const MINDESTENS = 5; // Kleiner soll eine Runde nicht werden, solange es noch Ungelesenes gibt.
const WENIGE_THEMEN = 4; // Darunter wäre jede Karte eine „Überraschung“.

// Ab wann darf die Karte wieder erscheinen? 0 = sofort, Infinity = nicht mehr von selbst.
export function wiederAb(daten) {
  if (!daten.zuletztGezeigt) return 0;
  const nach = (tage) => daten.zuletztGezeigt + tage * TAG;
  if (daten.bewertung === 'weniger') return nach(WIEDER_NACH_TAGEN.weniger);
  if (daten.spaeter) return nach(WIEDER_NACH_TAGEN.spaeter);
  if (istGelesen(daten)) return Infinity;
  if (daten.bewertung === 'mehr') return nach(WIEDER_NACH_TAGEN.mehr);
  const grundabstand = daten.umgedreht ? WIEDER_NACH_TAGEN.umgedreht : WIEDER_NACH_TAGEN.gewischt;
  return nach(Math.min(grundabstand * 2 ** ((daten.anzahlGezeigt ?? 1) - 1), HOECHSTENS_TAGE));
}

// gewichtVon(thema): wie gern du das Thema magst, siehe profil.js.
// Gibt { auswahl: [{ karte, anlass }], nochmal } zurück. nochmal heißt: Es war keine Karte
// dran, deshalb kommen schon gezeigte noch einmal.
export function waehleRunde({ karten, datenZu, gewichtVon, groesse, gewuenscht = () => false, ueberraschung = false, jetzt = Date.now() }) {
  const dran = karten.filter((karte) => wiederAb(datenZu(karte.id)) <= jetzt);
  const istAufgehoben = (karte) => Boolean(datenZu(karte.id).spaeter);
  const normale = dran.filter((karte) => !istAufgehoben(karte));

  const zuletzt = (karte) => datenZu(karte.id).zuletztGezeigt ?? 0;

  if (normale.length === 0) {
    const bekannte = karten
      .filter((karte) => datenZu(karte.id).bewertung !== 'weniger')
      .sort((a, b) => zuletzt(a) - zuletzt(b))
      .slice(0, groesse);
    return { auswahl: wechsleThemenAb(bekannte).map((karte) => ({ karte, anlass: '' })), nochmal: true };
  }

  const besondere = new Map();
  // Höchstens eine aufgehobene Karte pro Runde, damit die Liste nie zur Pflicht wird.
  const aufgehoben = mische(dran.filter(istAufgehoben))[0];
  if (aufgehoben && groesse > 1) besondere.set(aufgehoben, 'Für später aufgehoben');

  // Karten zu deinen Wünschen kommen sofort dran.
  for (const karte of normale.filter((eine) => gewuenscht(eine) && !datenZu(eine.id).zuletztGezeigt).slice(0, 2)) besondere.set(karte, WUNSCHHINWEIS);

  const themen = [...new Set(normale.map((karte) => karte.topic))].sort((a, b) => gewichtVon(a) - gewichtVon(b));
  if (ueberraschung && themen.length >= WENIGE_THEMEN) {
    const karte = mische(normale.filter((eine) => eine.topic === themen[0]))[0];
    if (!besondere.has(karte)) besondere.set(karte, 'Überraschung');
  }

  const rest = normale
    .filter((karte) => !besondere.has(karte))
    // Zufall mit Gewicht: Je höher das Gewicht, desto eher landet die Karte vorne.
    .map((karte) => ({ karte, los: Math.random() ** (1 / (gewichtVon(karte.topic) * (datenZu(karte.id).zuletztGezeigt ? 1 : NEU_BONUS))) }))
    .sort((a, b) => b.los - a.los)
    .slice(0, groesse - besondere.size)
    .map(({ karte }) => karte);

  // Wer die App oft öffnet, ist schnell durch. Dann füllen die Karten auf, die am längsten nicht zu sehen waren.
  const fehlen = Math.max(0, Math.min(MINDESTENS, groesse) - rest.length - besondere.size);
  const auffueller = karten
    .filter((karte) => !dran.includes(karte) && !istAufgehoben(karte) && !istGelesen(datenZu(karte.id)) && datenZu(karte.id).bewertung !== 'weniger')
    .sort((a, b) => zuletzt(a) - zuletzt(b))
    .slice(0, fehlen);

  const auswahl = wechsleThemenAb(mische([...rest, ...auffueller, ...besondere.keys()]));
  return { auswahl: auswahl.map((karte) => ({ karte, anlass: besondere.get(karte) ?? '' })), nochmal: false };
}

function mische(liste) {
  const kopie = [...liste];
  for (let i = kopie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
  }
  return kopie;
}

// Möglichst nie zweimal hintereinander dasselbe Thema: Es kommt immer die nächste Karte
// aus dem Thema, das noch am häufigsten übrig ist, außer es war gerade erst dran.
function wechsleThemenAb(karten) {
  const rest = [...karten];
  const ergebnis = [];
  while (rest.length > 0) {
    const anzahl = (thema) => rest.filter((karte) => karte.topic === thema).length;
    const andere = rest.filter((karte) => karte.topic !== ergebnis.at(-1)?.topic);
    const kandidaten = andere.length > 0 ? andere : rest;
    const naechste = kandidaten.reduce((a, b) => (anzahl(b.topic) > anzahl(a.topic) ? b : a));
    ergebnis.push(naechste);
    rest.splice(rest.indexOf(naechste), 1);
  }
  return ergebnis;
}

// Jede Runde soll anders anfangen: mit einer Karte, die zuletzt keine Runde eröffnet hat, am liebsten mit einem erfüllten Wunsch.
export function mitFrischemAnfang(auswahl, letzteErste) {
  const istNeu = ({ karte }) => !letzteErste.includes(karte.id);
  const wunsch = auswahl.findIndex((platz) => platz.anlass === WUNSCHHINWEIS && istNeu(platz));
  const neu = auswahl.findIndex(istNeu);
  const nr = Math.max(0, wunsch >= 0 ? wunsch : neu);
  return [auswahl[nr], ...auswahl.slice(0, nr), ...auswahl.slice(nr + 1)].filter(Boolean);
}
