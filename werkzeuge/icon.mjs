// Zeichnet das App-Icon als PNG in allen nötigen Größen. Start: node werkzeuge/icon.mjs
// Motiv: ein Stapel aus zwei Karten. Farben und Lage unten in FORMEN ändern, neu starten, fertig.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdir, writeFile } from 'node:fs/promises';

const HINTERGRUND = [91, 63, 214];
// Abgerundete Rechtecke auf einer Fläche von 100 × 100, von hinten nach vorne.
// x, y = Mitte; b, h = Breite, Höhe; r = Eckenradius; grad = Drehung
const KARTE = { x: 48, y: 52, grad: -6 };
const FORMEN = [
  { x: 56, y: 47, b: 42, h: 56, r: 6, grad: 10, farbe: [240, 122, 62] },
  { ...KARTE, b: 42, h: 56, r: 6, farbe: [251, 249, 245] },
  { ...KARTE, dx: -4, dy: -15, b: 22, h: 5.5, r: 2.7, farbe: [25, 23, 21] },
  { ...KARTE, dx: -1, dy: -5.5, b: 28, h: 5.5, r: 2.7, farbe: [25, 23, 21] },
  { ...KARTE, dx: -8, dy: 16, b: 14, h: 5.5, r: 2.7, farbe: [91, 63, 214] },
];

function liegtDrin(form, px, py) {
  const w = (-form.grad * Math.PI) / 180;
  const dx = px - form.x;
  const dy = py - form.y;
  const x = Math.abs(dx * Math.cos(w) - dy * Math.sin(w) - (form.dx ?? 0)) - form.b / 2 + form.r;
  const y = Math.abs(dx * Math.sin(w) + dy * Math.cos(w) - (form.dy ?? 0)) - form.h / 2 + form.r;
  return Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0) <= form.r;
}

function farbeBei(x, y) {
  return FORMEN.findLast((form) => liegtDrin(form, x, y))?.farbe ?? HINTERGRUND;
}

function zeichne(groesse) {
  const PROBEN = 4; // 4 × 4 Messpunkte pro Pixel ergeben glatte Kanten.
  const zeilen = Buffer.alloc(groesse * (groesse * 3 + 1));
  let i = 0;
  for (let y = 0; y < groesse; y++) {
    zeilen[i++] = 0; // PNG: jede Zeile beginnt mit ihrem Filtertyp, 0 = keiner.
    for (let x = 0; x < groesse; x++) {
      const summe = [0, 0, 0];
      for (let p = 0; p < PROBEN * PROBEN; p++) {
        const fx = x + ((p % PROBEN) + 0.5) / PROBEN;
        const fy = y + (Math.floor(p / PROBEN) + 0.5) / PROBEN;
        farbeBei((fx / groesse) * 100, (fy / groesse) * 100).forEach((wert, k) => (summe[k] += wert));
      }
      for (const wert of summe) zeilen[i++] = Math.round(wert / (PROBEN * PROBEN));
    }
  }
  return alsPng(groesse, zeilen);
}

function alsPng(groesse, zeilen) {
  const abschnitt = (name, daten) => {
    const inhalt = Buffer.concat([Buffer.from(name), daten]);
    const laenge = Buffer.alloc(4);
    const pruefsumme = Buffer.alloc(4);
    laenge.writeUInt32BE(daten.length);
    pruefsumme.writeUInt32BE(crc32(inhalt));
    return Buffer.concat([laenge, inhalt, pruefsumme]);
  };
  const kopf = Buffer.alloc(13);
  kopf.writeUInt32BE(groesse, 0);
  kopf.writeUInt32BE(groesse, 4);
  kopf[8] = 8; // 8 Bit pro Farbe
  kopf[9] = 2; // RGB ohne Transparenz, iOS rundet die Ecken selbst ab.
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    abschnitt('IHDR', kopf),
    abschnitt('IDAT', deflateSync(zeilen, { level: 9 })),
    abschnitt('IEND', Buffer.alloc(0)),
  ]);
}

const ordner = new URL('../icons/', import.meta.url);
await mkdir(ordner, { recursive: true });
for (const groesse of [180, 192, 512]) {
  await writeFile(new URL(`icon-${groesse}.png`, ordner), zeichne(groesse));
  console.log(`icons/icon-${groesse}.png`);
}
