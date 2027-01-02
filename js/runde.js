// Entscheidet, welche Karten in eine Runde kommen. Reine Rechenlogik ohne Anzeige.
import { VORBEI, WIEDER_NACH_TAGEN } from './konfiguration.js';
import { istGelesen } from './nutzerdaten.js';

export const WUNSCHHINWEIS = 'Das wolltest du wissen';

const TAG = 24 * 60 * 60 * 1000;
const NEU_BONUS = 5; // Neue Karten haben Vorrang vor bekannten.
const WUNSCHANTEIL = 0.4; // Höchstens so viel einer Runde sind erfüllte Wünsche, der Rest bleibt bunt.
const WENIGE_THEMEN = 4; // Darunter wäre jede Karte eine „Überraschung“.

// Ab wann darf die Karte wieder erscheinen? 0 = sofort, Infinity = nicht mehr von selbst.
export function wiederAb(daten) {
  if (!daten.zuletztGezeigt) return 0;
  const nach = (tage) => daten.zuletztGezeigt + tage * TAG;
  if (daten.bewertung === 'weniger') return nach(WIEDER_NACH_TAGEN.weniger);
  if (daten.spaeter) return nach(WIEDER_NACH_TAGEN.spaeter);
  if (istGelesen(daten)) return Infinity;
  if (daten.bewertung === 'mehr') return nach(WIEDER_NACH_TAGEN.mehr);
  return nach(daten.umgedreht ? WIEDER_NACH_TAGEN.umgedreht : WIEDER_NACH_TAGEN.gewischt);
}

// Wie sehr spricht das Vorbeiwischen gegen die Karte? 0 = gar nicht, 1 = so sehr es überhaupt kann.
export const vorbeiAnteil = ({ vorbei = 0, bewertung, spaeter }) => (bewertung === 'mehr' || spaeter ? 0 : Math.min(vorbei, VORBEI.voll) / VORBEI.voll);

// Zufall mit Gewicht: Je höher das Gewicht, desto eher landet die Karte vorne. Neue haben Vorrang.
function lose(karten, datenZu, gewichtVon) {
  const gewicht = (karte, daten) => gewichtVon(karte.topic) * (daten.zuletztGezeigt ? 1 : NEU_BONUS) * (1 - VORBEI.karte * vorbeiAnteil(daten));
  return karten
    .map((karte) => ({ karte, los: Math.random() ** (1 / gewicht(karte, datenZu(karte.id))) }))
    .sort((a, b) => b.los - a.los)
    .map(({ karte }) => karte);
}

// Alles Ungelesene, das zu deiner Lust passt, auch wenn es erst heute schon einmal zu sehen war.
export function nachLust({ karten, datenZu, passt, groesse, gewichtVon = () => 1 }) {
  const passende = karten.filter((karte) => passt(karte) && !istGelesen(datenZu(karte.id)) && datenZu(karte.id).bewertung !== 'weniger');
  return wechsleThemenAb(lose(passende, datenZu, gewichtVon).slice(0, groesse));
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
  const wuensche = mische(normale.filter((eine) => gewuenscht(eine) && !datenZu(eine.id).zuletztGezeigt));
  const spaetere = wuensche.splice(wunschplaetze(groesse)); // Die übrigen warten auf die nächste Runde.
  for (const karte of wuensche) besondere.set(karte, WUNSCHHINWEIS);

  const themen = [...new Set(normale.map((karte) => karte.topic))].sort((a, b) => gewichtVon(a) - gewichtVon(b));
  if (ueberraschung && themen.length >= WENIGE_THEMEN) {
    const karte = mische(normale.filter((eine) => eine.topic === themen[0]))[0];
    if (!besondere.has(karte)) besondere.set(karte, 'Überraschung');
  }

  const frei = Math.max(0, groesse - besondere.size);
  const rest = lose(normale.filter((karte) => !besondere.has(karte) && !spaetere.includes(karte)), datenZu, gewichtVon).slice(0, frei);
  for (const karte of spaetere.filter((eine) => !besondere.has(eine)).slice(0, frei - rest.length)) besondere.set(karte, WUNSCHHINWEIS);

  // Wer die App oft öffnet, ist schnell durch. Dann füllen die Karten auf, die am längsten nicht zu sehen waren.
  const fehlen = groesse - rest.length - besondere.size;
  const auffueller = karten
    .filter((karte) => !dran.includes(karte) && !istAufgehoben(karte) && !istGelesen(datenZu(karte.id)) && datenZu(karte.id).bewertung !== 'weniger')
    .sort((a, b) => zuletzt(a) - zuletzt(b))
    .slice(0, fehlen);

  const auswahl = wechsleThemenAb(mische([...rest, ...auffueller, ...besondere.keys()]));
  return { auswahl: auswahl.map((karte) => ({ karte, anlass: besondere.get(karte) ?? '' })), nochmal: false };
}

const wunschplaetze = (groesse) => Math.max(2, Math.round(groesse * WUNSCHANTEIL));

// Frisch eingetroffene Karten für eine laufende Runde mit so vielen freien Plätzen: Wünsche zuerst, aber
// nicht alle auf einmal, und die Themen wechseln sich ab.
export function ordneNeue(neue, gewuenscht, plaetze) {
  const wuensche = mische(neue.filter(gewuenscht));
  const spaetere = wuensche.splice(wunschplaetze(plaetze));
  return wechsleThemenAb([...wuensche, ...mische(neue.filter((karte) => !gewuenscht(karte))), ...spaetere].slice(0, plaetze));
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
