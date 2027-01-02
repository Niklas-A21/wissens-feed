// Zeichnet das App-Symbol (das K von Kurio) in allen Größen nach icons/. Aufruf: node werkzeuge/symbol.mjs
// Ohne runde Ecken, die schneidet das iPhone selbst.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const VON = [0x4a, 0x2b, 0xff]; // unten links
const BIS = [0xe5, 0x32, 0x9b]; // oben rechts
const STRICH = 6; // halbe Strichbreite, alle Maße auf einer Fläche von 120 × 120
const LINIEN = [[41, 34, 41, 86], [82, 86, 57, 60], [57, 60, 68, 48]];
const PUNKT = [82, 34, 8];

function abstand(x, y, [ax, ay, bx, by]) {
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
}

function zeichne(groesse) {
  const zeilen = Buffer.alloc(groesse * (groesse * 3 + 1));
  for (let py = 0; py < groesse; py++) {
    for (let px = 0; px < groesse; px++) {
      const x = ((px + 0.5) * 120) / groesse, y = ((py + 0.5) * 120) / groesse;
      const rand = Math.min(...LINIEN.map((linie) => abstand(x, y, linie) - STRICH), Math.hypot(x - PUNKT[0], y - PUNKT[1]) - PUNKT[2]);
      const weiss = Math.max(0, Math.min(1, 0.5 - (rand * groesse) / 120)); // glatte Kante, einen Bildpunkt breit
      const verlauf = (x + 120 - y) / 240;
      for (let f = 0; f < 3; f++) zeilen[py * (groesse * 3 + 1) + 1 + px * 3 + f] = Math.round((VON[f] + (BIS[f] - VON[f]) * verlauf) * (1 - weiss) + 255 * weiss);
    }
  }
  const kopf = Buffer.alloc(13);
  kopf.writeUInt32BE(groesse, 0);
  kopf.writeUInt32BE(groesse, 4);
  kopf.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), block('IHDR', kopf), block('IDAT', deflateSync(zeilen, { level: 9 })), block('IEND', Buffer.alloc(0))]);
}

function block(name, daten) {
  const inhalt = Buffer.concat([Buffer.from(name), daten]);
  const laenge = Buffer.alloc(4), summe = Buffer.alloc(4);
  laenge.writeUInt32BE(daten.length);
  summe.writeUInt32BE(crc32(inhalt));
  return Buffer.concat([laenge, inhalt, summe]);
}

for (const groesse of [180, 192, 512]) writeFileSync(new URL(`../icons/icon-${groesse}.png`, import.meta.url), zeichne(groesse));
