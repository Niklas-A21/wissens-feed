// Die Skala bei „Schätz mal“. Ohne Oberfläche, damit sie sich leicht prüfen lässt.
//
// Reicht sie von 10 bis 100.000, bekommt jede Größenordnung gleich viel Platz. Sonst wäre alles Kleine
// auf einem Millimeter zusammengedrückt. Prozente und Grade liegen ganz normal nebeneinander.

// Bei großen Skalen zählen nur die ersten zwei Ziffern: 4.200, dann 4.300.
function rundeGrob(wert) {
  if (wert === 0) return 0;
  const schritt = 10 ** (Math.floor(Math.log10(Math.abs(wert)) + 1e-9) - 1);
  return Number((Math.round(wert / schritt) * schritt).toPrecision(2));
}

export function skalaFuer({ min, max, answer }) {
  const inStufen = min > 0 && max / min >= 50;
  const auf = inStufen ? Math.log10 : (wert) => wert;
  const zurueck = inStufen ? (wert) => 10 ** wert : (wert) => wert;
  const runde = inStufen ? rundeGrob : Math.round;
  const begrenze = (wert) => Math.min(max, Math.max(min, wert));
  const stelleVon = (wert) => (1000 * (auf(wert) - auf(min))) / (auf(max) - auf(min));
  const wertBei = (stelle) => begrenze(runde(zurueck(auf(min) + (stelle / 1000) * (auf(max) - auf(min)))));
  const schrittBei = (wert, richtung) => {
    if (!inStufen) return 1;
    const stufe = 10 ** (Math.floor(Math.log10(wert) + 1e-9) - 1);
    return richtung < 0 && rundeGrob(wert) === stufe * 10 ? stufe / 10 : stufe; // Von 1.000 geht es auf 990 zurück, nicht auf 900.
  };
  const marken = inStufen ? zehner(min, max) : [0, 1, 2, 3, 4].map((i) => Math.round(min + (i * (max - min)) / 4));
  return {
    inStufen, stelleVon, wertBei, marken,
    schiebe: (wert, richtung) => begrenze(runde(wert + richtung * schrittBei(wert, richtung))),
    // Von -1 (viel zu niedrig) bis 1. Null, wenn die Antwort so genau stimmt, wie man sie einstellen kann.
    abstand: (wert) => (wert === runde(answer) ? 0 : (stelleVon(wert) - stelleVon(answer)) / 1000),
  };
}

// Höchstens fünf runde Zahlen unter dem Regler.
function zehner(min, max) {
  const alle = [];
  for (let stufe = Math.ceil(Math.log10(min) - 1e-9); stufe <= Math.log10(max) + 1e-9; stufe++) alle.push(Number((10 ** stufe).toPrecision(1)));
  const jede = Math.ceil(alle.length / 5);
  return alle.filter((_, i) => i % jede === 0);
}

const KURZ = [[1e9, 'Mrd.'], [1e6, 'Mio.']];
export function schreibeZahl(wert, kurz = false) {
  const gross = kurz && KURZ.find(([ab]) => Math.abs(wert) >= ab);
  if (gross) return `${schreibeZahl(wert / gross[0])} ${gross[1]}`;
  return wert.toLocaleString('de-DE', { maximumFractionDigits: 2 }).replace('-', '−');
}
