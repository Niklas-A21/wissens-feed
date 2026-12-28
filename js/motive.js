// Die Illustrationen der Karten. Alle Bilder werden hier aus einfachen Formen gezeichnet,
// es gibt keine Bilddateien. Farben kommen aus dem Thema (siehe themen.js).
//
// Eine Karte kann im Feld "art" ein Motiv nennen, z. B. "samen". Sonst sucht die App eins
// aus, das zum Thema passt. Aus der id entsteht "Zufall", der pro Karte immer gleich ist.
import { themaVon } from './themen.js';

const BREITE = 400;
const HOEHE = 320;

// f = Füllfarbe, l = Linienfarbe, übrige Angaben sind normale SVG-Attribute.
function form(name, { f, l, ...attribute }, ...kinder) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  element.style.fill = f ? `var(--${f})` : 'none';
  if (l) element.style.stroke = `var(--${l})`;
  for (const [schluessel, wert] of Object.entries(attribute)) element.setAttribute(schluessel, wert);
  element.append(...kinder);
  return element;
}
const kreis = (cx, cy, r, farben) => form('circle', { cx, cy, r, ...farben });
const kasten = (x, y, width, height, rx, farben) => form('rect', { x, y, width, height, rx, ...farben });
const pfad = (d, farben) => form('path', { d, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...farben });

const MOTIVE = {
  // Der große Baum ist nur gedacht (gestrichelt), der kleine Trieb ist echt.
  samen: () => [
    kreis(300, 150, 66, { f: 'akzent' }),
    kreis(150, 142, 84, { l: 'hell', 'stroke-width': 7, 'stroke-dasharray': '2 17', 'stroke-linecap': 'round' }),
    pfad('M150 226V262M150 196l-30-30M150 180l28-28', { l: 'hell', 'stroke-width': 7, 'stroke-dasharray': '2 17' }),
    kasten(-10, 262, 420, 80, 0, { f: 'thema' }),
    pfad('M150 266V226', { l: 'hell', 'stroke-width': 8 }),
    pfad('M150 240c-6-26-26-30-42-28 2 20 18 32 42 28zM150 230c4-24 22-30 38-27 0 18-14 31-38 27z', { f: 'hell' }),
  ],

  // Aus Gedankengewirr wird ein klarer Satz.
  worte: () => [form('g', { transform: 'translate(0 34)' },
    pfad('M-12 214C40 96 118 286 66 206S30 108 96 132s70 150 18 126 12-150 60-104-20 128-40 74 60-64 104-40', { l: 'hell', 'stroke-width': 8 }),
    pfad('M246 118h170v132H300l-34 34v-34h-20a18 18 0 0 1-18-18V136a18 18 0 0 1 18-18z', { f: 'akzent' }),
    pfad('M258 156h130M258 184h96M258 212h116', { l: 'tief', 'stroke-width': 11 }))],

  // Aufmerksamkeit als Ware: ein Auge, dessen Pupille ein Abspielknopf ist.
  auge: () => [
    ...[-60, -36, -12, 12, 36, 60].map((grad) =>
      form('g', { transform: `rotate(${grad} 200 236)` }, pfad('M200 88V62', { l: 'akzent', 'stroke-width': 11 }))),
    pfad('M22 210C82 122 142 108 200 108s118 14 178 102c-60 74-118 88-178 88S82 284 22 210z', { f: 'hell' }),
    kreis(200, 204, 78, { f: 'thema' }),
    kreis(200, 204, 50, { f: 'tief' }),
    pfad('M186 180v48l40-24z', { f: 'akzent', l: 'akzent', 'stroke-width': 6 }),
  ],

  schichten: (z) => {
    const mitte = z.aus([90, 200, 310]);
    const farben = z.aus([['thema', 'hell', 'tief', 'akzent', 'tief', 'hell'], ['thema', 'akzent', 'tief', 'hell', 'thema', 'akzent']]);
    return farben.map((f, i) => kreis(mitte, 320, 244 - i * 42, { f }));
  },

  sprechblasen: (z) => {
    const kipp = z.zwischen(-5, 5);
    return [
      form('g', { transform: `rotate(${kipp} 200 200)` },
        pfad('M24 92h196a20 20 0 0 1 20 20v78a20 20 0 0 1-20 20H92l-36 36v-36H24a20 20 0 0 1-20-20v-78a20 20 0 0 1 20-20z', { f: 'hell' }),
        pfad('M186 158h176a20 20 0 0 1 20 20v76a20 20 0 0 1-20 20h-20v34l-34-34H186a20 20 0 0 1-20-20v-76a20 20 0 0 1 20-20z', { f: 'akzent' }),
        ...[0, 1, 2].map((i) => kreis(236 + i * 38, 216, 10, { f: 'tief' })),
        pfad('M40 130h120M40 162h76', { l: 'thema', 'stroke-width': 11 })),
    ];
  },

  // Viele schauen in dieselbe Richtung, eine Person fällt auf.
  menge: (z) => {
    const anders = z.aus([1, 2, 3]);
    const person = (x, y, f) => [kreis(x, y, 27, { f }), pfad(`M${x - 46} ${y + 96}v-20a46 46 0 0 1 92 0v20z`, { f })];
    return [
      ...[0, 1, 2, 3].flatMap((i) => person(50 + i * 100, 116, 'thema')),
      ...[0, 1, 2, 3, 4].flatMap((i) => person(i * 100, 186, i === anders ? 'akzent' : 'hell')),
      ...[0, 1, 2, 3].flatMap((i) => person(50 + i * 100, 262, 'thema')),
    ];
  },

  treppe: (z) => {
    const stufen = [0, 1, 2, 3, 4].map((i) => kasten(i * 80 - 2, 286 - i * 38, 90, 300, 0, { f: i % 2 ? 'hell' : 'thema' }));
    const bild = [kreis(118, 138, 58, { f: 'akzent' }), kreis(142, 122, 50, { f: 'tief' }), ...stufen, kasten(338, 72, 40, 63, 20, { f: 'akzent' })];
    return z.aus([bild, [form('g', { transform: `translate(${BREITE} 0) scale(-1 1)` }, ...bild)]]);
  },

  umlauf: (z) => {
    const dreh = z.zwischen(-30, 20);
    const bahn = (rx, ry, l) => form('ellipse', { cx: 200, cy: 196, rx, ry, l, 'stroke-width': 6 });
    return [
      form('g', { transform: `rotate(${dreh} 200 196)` },
        bahn(230, 92, 'thema'), bahn(160, 62, 'hell'),
        kreis(200, 196, 60, { f: 'akzent' }),
        pfad('M40 196a160 62 0 0 0 320 0', { l: 'hell', 'stroke-width': 6 }),
        kreis(322, 156, 20, { f: 'hell' }), kreis(20, 226, 30, { f: 'thema' }), kreis(98, 244, 12, { f: 'hell' })),
    ];
  },

  bogen: (z) => {
    const bogen = (x, b, h, f) => pfad(`M${x} 330V${320 - h + b / 2}a${b / 2} ${b / 2} 0 0 1 ${b} 0V330z`, { f });
    return [
      kreis(z.aus([110, 290]), 134, 60, { f: 'akzent' }),
      ...[0, 1, 2].flatMap((i) => [bogen(10 + i * 130, 120, 190, 'hell'), bogen(34 + i * 130, 72, 150, i === 1 ? 'thema' : 'tief')]),
      kasten(-10, 296, 420, 40, 0, { f: 'thema' }),
    ];
  },

  formen: (z) => {
    const teile = [];
    for (let y = 0; y < 3; y++) {
      for (let x = 0; x < 4; x++) {
        const f = z.aus(['thema', 'hell', 'akzent', 'thema']);
        teile.push(form('g', { transform: `translate(${x * 100} ${20 + y * 100}) rotate(${z.aus([0, 90, 180, 270])} 50 50)` },
          z.aus([pfad('M0 0h100A100 100 0 0 1 0 100z', { f }), pfad('M0 50a50 50 0 0 1 100 0z', { f }), kreis(50, 50, 28, { f })])));
      }
    }
    return teile;
  },

  // Für „Fertig für jetzt“: Die Sonne geht unter.
  feierabend: () => [
    kreis(200, 226, 104, { f: 'akzent' }),
    kasten(-10, 226, 420, 110, 0, { f: 'tief' }),
    pfad('M96 250h208M130 276h140M164 302h72', { l: 'akzent', 'stroke-width': 9 }),
    pfad('M44 118h60M300 92h70', { l: 'hell', 'stroke-width': 9 }),
  ],

  // Für „Weißt du noch?“
  frage: () => [
    kreis(200, 206, 128, { f: 'thema' }),
    pfad('M158 176a42 42 0 1 1 62 37c-14 8-20 16-20 32', { l: 'akzent', 'stroke-width': 26 }),
    kreis(200, 284, 16, { f: 'akzent' }),
    kreis(66, 150, 18, { f: 'hell' }), kreis(338, 124, 28, { f: 'hell' }),
  ],
};

export const MOTIVNAMEN = Object.keys(MOTIVE).filter((name) => !['feierabend', 'frage'].includes(name));
export const kenntMotiv = (name) => Object.hasOwn(MOTIVE, name);

// Welcher dunkle Hintergrund? Bleibt pro Karte immer gleich.
export const varianteVon = (id) => Math.floor(zufallAus(id).zahl() * 2);

// lage: welcher Teil sichtbar bleibt, wenn der Platz schmal ist ("YMax" = unten, "YMid" = Mitte).
export function zeichneMotiv(name, id = name, lage = 'YMax') {
  const bild = form('svg', { viewBox: `0 0 ${BREITE} ${HOEHE}`, preserveAspectRatio: `xMid${lage} slice`, 'aria-hidden': 'true', class: 'motiv' });
  bild.append(...MOTIVE[name](zufallAus(id)));
  return bild;
}

export function motivFuer(karte, lage) {
  const name = kenntMotiv(karte.art) ? karte.art : zufallAus(karte.id).aus(themaVon(karte.topic).motive);
  return zeichneMotiv(name, karte.id, lage);
}

// Zufallszahlen, die bei gleichem Text immer gleich ausfallen (mulberry32).
function zufallAus(text) {
  let saat = 0;
  for (const zeichen of text) saat = (Math.imul(saat, 31) + zeichen.codePointAt(0)) | 0;
  const zahl = () => {
    saat = (saat + 0x6d2b79f5) | 0;
    let t = Math.imul(saat ^ (saat >>> 15), 1 | saat);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    zahl,
    aus: (liste) => liste[Math.floor(zahl() * liste.length)],
    zwischen: (von, bis) => von + zahl() * (bis - von),
  };
}
