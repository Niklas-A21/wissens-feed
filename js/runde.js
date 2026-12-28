// Entscheidet, welche Karten in eine Runde kommen. Reine Rechenlogik ohne Anzeige.
import { HOECHSTENS_TAGE, RUNDENGROESSE, WIEDER_NACH_TAGEN } from './konfiguration.js';

const TAG = 24 * 60 * 60 * 1000;

// Ab wann darf die Karte wieder erscheinen? 0 = sofort, Infinity = nicht mehr von selbst.
export function wiederAb(daten) {
  if (!daten?.zuletztGezeigt) return 0;
  if (daten.bewertung === 'weniger') return daten.zuletztGezeigt + WIEDER_NACH_TAGEN.weniger * TAG;
  if (daten.gelesen) return Infinity;
  if (daten.bewertung === 'mehr') return daten.zuletztGezeigt + WIEDER_NACH_TAGEN.mehr * TAG;

  const grundabstand = daten.umgedreht ? WIEDER_NACH_TAGEN.umgedreht : WIEDER_NACH_TAGEN.gewischt;
  const tage = Math.min(grundabstand * 2 ** ((daten.anzahlGezeigt ?? 1) - 1), HOECHSTENS_TAGE);
  return daten.zuletztGezeigt + tage * TAG;
}

// karten: alle Karten, datenZu(id): persönliche Daten einer Karte.
// Ist gerade keine Karte dran, kommen schon gezeigte noch einmal (nochmal: true).
export function waehleRunde(karten, datenZu, jetzt = Date.now()) {
  const dran = karten.filter((karte) => wiederAb(datenZu(karte.id)) <= jetzt);
  if (dran.length > 0) {
    // Ganz neue Karten zuerst, danach die wiederkehrenden, jeweils gemischt.
    const neu = dran.filter((karte) => !datenZu(karte.id)?.zuletztGezeigt);
    const bekannt = dran.filter((karte) => datenZu(karte.id)?.zuletztGezeigt);
    const auswahl = [...mische(neu), ...mische(bekannt)].slice(0, RUNDENGROESSE);
    return { karten: wechsleThemenAb(auswahl), nochmal: false };
  }
  const zuletzt = (karte) => datenZu(karte.id).zuletztGezeigt;
  const schonGesehen = karten
    .filter((karte) => datenZu(karte.id).bewertung !== 'weniger')
    .sort((a, b) => zuletzt(a) - zuletzt(b))
    .slice(0, RUNDENGROESSE);
  return { karten: wechsleThemenAb(schonGesehen), nochmal: true };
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
