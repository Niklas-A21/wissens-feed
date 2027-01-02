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

  // Eine weiße Kuppel auf rotem Boden, zwei Monde.
  mars: () => [
    kreis(318, 96, 34, { f: 'hell' }), kreis(82, 84, 14, { f: 'hell' }),
    pfad('M-10 262C70 214 150 250 220 232s130-10 200 20v80H-10z', { f: 'akzent' }),
    pfad('M96 262a92 92 0 0 1 184 0z', { f: 'hell' }),
    pfad('M188 170v92M124 206h128M104 236h168', { l: 'tief', 'stroke-width': 5 }),
    pfad('M172 262v-22a16 16 0 0 1 32 0v22z', { f: 'thema' }),
    kreis(330, 284, 16, { f: 'thema' }), kreis(48, 296, 11, { f: 'thema' }),
  ],

  // Schopenhauers Pendel zwischen Schmerz und Langeweile.
  pendel: () => [
    pfad('M62 214a190 190 0 0 0 276 0', { l: 'thema', 'stroke-width': 9, 'stroke-dasharray': '1 21' }),
    ...[[62, 214, 'thema'], [338, 214, 'hell']].map(([x, y, f]) => kreis(x, y, 36, { f })),
    pfad('M200 60L252 252', { l: 'hell', 'stroke-width': 8 }),
    kreis(254, 258, 48, { f: 'akzent' }),
    kasten(130, 46, 140, 20, 10, { f: 'hell' }),
  ],

  // Ein volles Supermarktregal, ein Fach ist schon leer.
  regal: (z) => [0, 1, 2].flatMap((reihe) => [
    ...Array.from({ length: 7 }, (_, i) => {
      if (reihe === 1 && i === 4) return kasten(0, 0, 0, 0, 0, {});
      const hoch = z.aus([44, 54, 62]);
      const f = z.aus(['hell', 'akzent', 'thema']);
      return kasten(10 + i * 56, 112 + reihe * 90 - hoch, 42, hoch, z.aus([4, 20]), { f });
    }),
    kasten(-10, 114 + reihe * 90, 420, 12, 0, { f: 'hell' }),
  ]),

  // Der endlose Feed: Ein Bild schiebt das nächste nach.
  feed: () => [
    ...[0, 1, 2, 3].map((i) => kasten(146, 20 + i * 92, 108, 78, 12, { f: ['thema', 'akzent', 'hell', 'thema'][i] })),
    pfad('M200 128v36M184 150l16 16 16-16', { l: 'tief', 'stroke-width': 9 }),
    kasten(122, 34, 156, 262, 28, { l: 'hell', 'stroke-width': 11 }),
    pfad('M48 108v108M28 194l20 24 20-24M352 108v108M332 194l20 24 20-24', { l: 'thema', 'stroke-width': 11 }),
  ],

  // Viele kleine Rechner, die alle miteinander reden.
  netz: () => {
    const punkte = [[60, 96], [168, 70], [300, 92], [352, 196], [262, 262], [132, 268], [44, 200], [200, 176]];
    const linien = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [7, 0], [7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]];
    return [
      ...linien.map(([a, b]) => pfad(`M${punkte[a]}L${punkte[b]}`, { l: 'thema', 'stroke-width': 7 })),
      ...punkte.map(([x, y], i) => kreis(x, y, i === 7 ? 46 : 24, { f: i === 7 ? 'akzent' : 'hell' })),
    ];
  },

  // Eine Nachricht, die nach langer Zeit doch abgeschickt wird.
  nachricht: () => [
    pfad('M-10 262C60 200 90 290 150 226', { l: 'thema', 'stroke-width': 9, 'stroke-dasharray': '1 21' }),
    form('g', { transform: 'rotate(-9 236 178)' },
      kasten(128, 104, 220, 150, 16, { f: 'hell' }),
      pfad('M136 118l102 82 102-82', { l: 'tief', 'stroke-width': 9 }),
      kreis(338, 108, 28, { f: 'akzent' }),
      pfad('M326 108l9 10 16-20', { l: 'tief', 'stroke-width': 7 })),
  ],

  // Eine Schale mit Punkten, in der eine Stelle leer bleibt.
  schale: (z) => [
    kreis(200, 180, 132, { f: 'hell' }), kreis(200, 180, 114, { f: 'thema' }),
    ...Array.from({ length: 34 }, () => {
      const winkel = z.zwischen(0, 6.28);
      const abstand = z.zwischen(66, 104);
      return kreis(200 + Math.cos(winkel) * abstand, 180 + Math.sin(winkel) * abstand, z.zwischen(5, 9), { f: 'hell' });
    }),
    kreis(200, 180, 34, { f: 'akzent' }),
  ],

  // Wie im Comic, wenn jemand flucht.
  fluch: () => [
    pfad('M200 40l34 40 50-26 4 56 62-4-26 50 56 26-52 34 28 50-60 2 2 56-54-24-38 42-34-44-52 26-4-54-62 2 26-52-54-28 52-32-28-50 62 2 0-54 50 24z', { f: 'akzent' }),
    pfad('M138 148l-10 62M162 148l-10 62M122 168h46M118 192h46', { l: 'tief', 'stroke-width': 9 }),
    pfad('M204 142v44', { l: 'tief', 'stroke-width': 13 }), kreis(204, 211, 8, { f: 'tief' }),
    pfad('M260 148v62M234 164l52 30M286 164l-52 30', { l: 'tief', 'stroke-width': 9 }),
  ],

  // Eine Sanduhr: Zerstreut waren die Leute schon 1710.
  sanduhr: () => [
    kreis(200, 178, 140, { f: 'thema' }),
    pfad('M134 74h132c0 62-52 74-52 104s52 42 52 104H134c0-62 52-74 52-104s-52-42-52-104z', { f: 'hell' }),
    pfad('M154 112h92c-10 32-40 42-46 62-6-20-36-30-46-62z', { f: 'akzent' }),
    pfad('M150 272c8-28 32-34 50-46 18 12 42 18 50 46z', { f: 'akzent' }),
    pfad('M200 174v50', { l: 'akzent', 'stroke-width': 6 }),
    pfad('M122 72h156M122 284h156', { l: 'akzent', 'stroke-width': 17 }),
  ],

  // Greifvogelblick: Vieles bewegt sich, nur eins ist wichtig.
  blick: () => [
    ...[0, 1, 2, 3, 4, 5].map((i) => pfad(`M-10 ${90 + i * 40}c50-22 90 22 140 0s90 22 140 0 90 22 150 0`, { l: 'thema', 'stroke-width': 10 })),
    kreis(236, 184, 74, { f: 'tief' }), kreis(236, 184, 74, { l: 'akzent', 'stroke-width': 11 }),
    pfad('M196 186c18-26 48-26 66-6l22-14v40l-22-14c-18 20-48 20-66-6z', { f: 'hell' }),
    pfad('M288 238l50 50', { l: 'akzent', 'stroke-width': 19 }),
  ],

  // Bilder für einzelne Fakten.
  blitz: () => [
    pfad('M64 168a58 58 0 0 1 58-70 82 82 0 0 1 152-14 62 62 0 0 1 66 84z', { f: 'hell' }),
    pfad('M214 140l-62 88h42l-26 78 86-104h-46l34-62z', { f: 'akzent' }),
    pfad('M88 200l-16 44M330 200l-16 44M296 236l-12 34M116 250l-12 34', { l: 'thema', 'stroke-width': 9 }),
  ],
  pyramide: () => [
    kreis(320, 92, 44, { f: 'akzent' }),
    pfad('M20 286L170 84l150 202z', { f: 'hell' }), pfad('M170 84l150 202H214z', { f: 'thema' }),
    pfad('M250 286l66-88 66 88z', { f: 'akzent' }),
    kasten(-10, 284, 420, 60, 0, { f: 'thema' }),
  ],
  krake: () => [
    ...[-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5].map((i) => pfad(`M${200 + i * 22} 190c${i * 6} 50 ${i * 22 - 16} 60 ${i * 20} 116`, { l: 'akzent', 'stroke-width': 21 })),
    pfad('M108 158a92 92 0 0 1 184 0c0 40-24 62-92 62s-92-22-92-62z', { f: 'akzent' }),
    kreis(168, 164, 15, { f: 'tief' }), kreis(232, 164, 15, { f: 'tief' }),
    kreis(56, 100, 12, { l: 'hell', 'stroke-width': 6 }), kreis(344, 132, 18, { l: 'hell', 'stroke-width': 6 }), kreis(84, 62, 7, { l: 'hell', 'stroke-width': 5 }),
  ],
  schiff: () => [
    kreis(322, 88, 34, { f: 'akzent' }),
    pfad('M206 62v150', { l: 'hell', 'stroke-width': 9 }),
    pfad('M218 74c62 26 82 72 82 118h-82z', { f: 'hell' }), pfad('M194 96c-46 22-66 60-70 96h70z', { f: 'thema' }),
    pfad('M88 210h232l-36 62H128z', { f: 'akzent' }), kasten(180, 226, 44, 16, 3, { f: 'tief' }),
    pfad('M-10 278c50-22 90 22 140 0s90 22 140 0 90 22 150 0v60H-10z', { f: 'thema' }),
  ],
  weiche: () => [
    pfad('M-10 246h420M150 246c70 0 70-116 170-116h100', { l: 'hell', 'stroke-width': 11 }),
    ...[20, 70, 120, 200, 250, 300, 350].map((x) => pfad(`M${x} 230v32`, { l: 'thema', 'stroke-width': 9 })),
    kasten(26, 146, 118, 84, 14, { f: 'akzent' }), kasten(40, 162, 38, 30, 5, { f: 'tief' }), kasten(92, 162, 38, 30, 5, { f: 'tief' }),
    kreis(54, 234, 13, { f: 'hell' }), kreis(116, 234, 13, { f: 'hell' }),
    ...[270, 296, 322, 348, 374].map((x) => kreis(x, 212, 9, { f: 'akzent' })), kreis(350, 100, 9, { f: 'akzent' }),
  ],
  planet: () => [
    kreis(-10, 180, 132, { f: 'akzent' }),
    pfad('M140 40c70 80 70 200 0 280M262 20c80 90 80 230 0 320', { l: 'thema', 'stroke-width': 6, 'stroke-dasharray': '1 17' }),
    kreis(190, 122, 24, { f: 'hell' }), kreis(318, 208, 40, { f: 'hell' }), kreis(332, 200, 26, { f: 'thema' }),
  ],
  wuerfel: () => [[84, 210, 'hell'], [236, 210, 'akzent'], [160, 98, 'thema']].flatMap(([x, y, f]) => [
    kasten(x, y, 84, 84, 9, { f }), pfad(`M${x + 9} ${y - 6}l22-22h78l-22 22z`, { f: 'hell', opacity: '0.55' }),
    pfad(`M${x + 91} ${y + 8}l22-22v70l-22 22z`, { f: 'hell', opacity: '0.3' }),
  ]),
  strichcode: () => [
    kasten(66, 76, 268, 206, 18, { f: 'hell' }),
    ...[[92, 10], [110, 5], [124, 16], [150, 5], [164, 10], [184, 20], [214, 5], [228, 12], [250, 5], [264, 18], [292, 8]].map(([x, b]) => kasten(x, 100, b, 134, 0, { f: 'tief' })),
    pfad('M30 176h340', { l: 'akzent', 'stroke-width': 9 }),
  ],
  turm: () => [
    kreis(306, 100, 46, { f: 'akzent' }),
    pfad('M192 36h16c4 84 20 156 82 262h-54c-8-34-20-50-36-50s-28 16-36 50h-54c62-106 78-178 82-262z', { f: 'hell' }),
    kasten(162, 142, 76, 14, 4, { f: 'thema' }), kasten(138, 214, 124, 16, 4, { f: 'thema' }),
    pfad('M64 280V70M46 92l18-22 18 22', { l: 'akzent', 'stroke-width': 9 }),
    kasten(-10, 296, 420, 50, 0, { f: 'thema' }),
  ],
  rahmen: () => [
    kasten(118, 52, 164, 216, 6, { f: 'akzent' }), kasten(138, 72, 124, 176, 2, { f: 'tief' }),
    pfad('M150 248c0-40 18-54 50-54s50 14 50 54z', { f: 'thema', opacity: '0.6' }),
    pfad('M200 100c-30 0-34 30-32 60 0 22 14 38 32 38s32-16 32-38c2-30-2-60-32-60z', { l: 'hell', 'stroke-width': 6, 'stroke-dasharray': '1 14' }),
    pfad('M176 14l24 26 24-26', { l: 'hell', 'stroke-width': 6 }),
  ],

  // Bilder für die Spiele: Ereignisse und Persönlichkeiten.
  tempel: () => [
    pfad('M52 128L200 48l148 80z', { f: 'akzent' }), kasten(60, 128, 280, 20, 0, { f: 'hell' }),
    ...[78, 142, 206, 270].map((x) => kasten(x, 156, 50, 112, 4, { f: 'hell' })), ...[96, 160, 224, 288].map((x) => kasten(x, 160, 8, 104, 0, { f: 'thema' })),
    kasten(48, 268, 304, 20, 0, { f: 'hell' }), kasten(24, 288, 352, 60, 0, { f: 'thema' }),
  ],
  krone: () => [
    pfad('M88 232L66 106l72 54 62-94 62 94 72-54-22 126z', { f: 'akzent' }), kasten(84, 238, 232, 34, 8, { f: 'hell' }),
    ...[[66, 98], [200, 58], [334, 98]].map(([x, y]) => kreis(x, y, 17, { f: 'hell' })), ...[128, 200, 272].map((x) => kreis(x, 255, 9, { f: 'thema' })),
  ],
  lorbeer: () => [
    pfad('M170 272C84 246 60 150 122 70M230 272c86-26 110-122 48-202', { l: 'hell', 'stroke-width': 9 }),
    ...[[96, 218, 30], [80, 170, 0], [88, 120, -24], [118, 80, -44]].flatMap(([x, y, g]) => [
      form('g', { transform: `rotate(${g} ${x} ${y})` }, form('ellipse', { cx: x - 20, cy: y, rx: 30, ry: 13, f: 'akzent' })),
      form('g', { transform: `rotate(${-g} ${400 - x} ${y})` }, form('ellipse', { cx: 420 - x, cy: y, rx: 30, ry: 13, f: 'akzent' })),
    ]),
    kreis(200, 178, 42, { f: 'thema' }), pfad('M200 152v52M182 164l18-14', { l: 'hell', 'stroke-width': 11 }),
  ],
  vulkan: () => [
    pfad('M200 118c-46-14-60-66-12-78 6-34 62-30 62 4 44 0 46 60-4 72z', { f: 'hell' }),
    pfad('M20 300L160 124h80l140 176z', { f: 'thema' }), pfad('M160 124h80l26 34-26 40-20-22-18 52-20-66-28 18z', { f: 'akzent' }),
    kreis(104, 92, 8, { f: 'akzent' }), kreis(304, 104, 10, { f: 'akzent' }), kreis(286, 62, 6, { f: 'akzent' }), kasten(-10, 292, 420, 50, 0, { f: 'hell' }),
  ],
  mond: () => [
    kreis(196, 136, 82, { f: 'akzent' }), kreis(230, 120, 70, { f: 'tief' }),
    pfad('M282 82l7 16 17 2-13 12 4 17-15-9-15 9 4-17-13-12 17-2z', { f: 'hell' }),
    pfad('M-10 262c90-56 150-14 220 0s130 10 200-30v110H-10z', { f: 'hell' }), pfad('M-10 296c110-40 210 12 420-22v70H-10z', { f: 'thema' }),
  ],
  note: () => [
    ...[0, 1, 2, 3, 4].map((i) => pfad(`M-10 ${104 + i * 34}c120-34 260 34 420 0`, { l: 'thema', 'stroke-width': 6 })),
    pfad('M146 232V92l130-26v140', { l: 'akzent', 'stroke-width': 15 }), pfad('M146 118l130-26', { l: 'akzent', 'stroke-width': 19 }),
    form('ellipse', { cx: 120, cy: 236, rx: 36, ry: 27, f: 'akzent' }), form('ellipse', { cx: 250, cy: 210, rx: 36, ry: 27, f: 'akzent' }),
  ],
  zelt: () => [
    kreis(312, 90, 38, { f: 'akzent' }), pfad('M84 188c18-66 74-98 116-98s98 32 116 98z', { f: 'hell' }), kasten(92, 188, 216, 94, 6, { f: 'hell' }),
    pfad('M88 188h224M92 222h216', { l: 'akzent', 'stroke-width': 11 }), kasten(174, 208, 52, 74, 4, { f: 'thema' }), kasten(-10, 280, 420, 60, 0, { f: 'thema' }),
  ],
  urkunde: () => [
    form('g', { transform: 'rotate(-5 200 170)' }, kasten(104, 46, 192, 238, 8, { f: 'hell' }),
      pfad('M132 86h136M132 114h136M132 142h136M132 170h90', { l: 'thema', 'stroke-width': 9 }), pfad('M132 236c14-22 22 14 36-4s20 8 34-4', { l: 'tief', 'stroke-width': 6 })),
    pfad('M246 236l-10 60 24-16 24 16-10-60z', { f: 'thema' }), kreis(262, 226, 34, { f: 'akzent' }), kreis(262, 226, 19, { l: 'tief', 'stroke-width': 5 }),
  ],
  kompass: () => [
    kreis(200, 170, 126, { f: 'hell' }), kreis(200, 170, 104, { f: 'thema' }),
    ...[0, 45, 90, 135, 180, 225, 270, 315].map((g) => form('g', { transform: `rotate(${g} 200 170)` }, pfad('M200 78v16', { l: 'hell', 'stroke-width': 8 }))),
    form('g', { transform: 'rotate(32 200 170)' }, pfad('M200 82l24 88h-48z', { f: 'akzent' }), pfad('M200 258l24-88h-48z', { f: 'hell' })), kreis(200, 170, 11, { f: 'tief' }),
  ],
  muenze: () => [
    ...[0, 1, 2, 3].map((i) => form('ellipse', { cx: 292, cy: 268 - i * 22, rx: 70, ry: 21, f: i % 2 ? 'hell' : 'thema' })),
    kreis(162, 164, 100, { f: 'akzent' }), kreis(162, 164, 78, { l: 'tief', 'stroke-width': 6 }), pfad('M192 128a44 44 0 1 0 0 72M108 154h62M108 176h54', { l: 'tief', 'stroke-width': 13 }),
  ],
  gold: () => [
    ...[0, 1, 2, 3].map((i) => form('ellipse', { cx: 292, cy: 268 - i * 22, rx: 70, ry: 21, f: i % 2 ? 'hell' : 'thema' })),
    kreis(162, 164, 100, { f: 'akzent' }), kreis(162, 164, 78, { l: 'tief', 'stroke-width': 6 }), pfad('M162 116l14 32 35 3-27 23 8 34-30-18-30 18 8-34-27-23 35-3z', { f: 'tief' }),
  ],
  virus: () => [
    ...[0, 45, 90, 135, 180, 225, 270, 315].map((g) => form('g', { transform: `rotate(${g + 12} 200 168)` }, pfad('M200 88V56', { l: 'akzent', 'stroke-width': 13 }), kreis(200, 48, 15, { f: 'akzent' }))),
    kreis(200, 168, 84, { f: 'akzent' }), kreis(172, 146, 17, { f: 'tief' }), kreis(226, 180, 22, { f: 'tief' }), kreis(182, 206, 10, { f: 'tief' }),
    kreis(46, 78, 19, { f: 'thema' }), kreis(352, 256, 25, { f: 'thema' }), kreis(352, 70, 12, { f: 'hell' }),
  ],
  fahne: () => [
    pfad('M96 300V44', { l: 'hell', 'stroke-width': 13 }), kreis(96, 40, 13, { f: 'akzent' }),
    pfad('M102 62c60-30 100 30 210-4l-30 66 30 66c-110 34-150-26-210 4z', { f: 'akzent' }), pfad('M102 106c60-30 104 28 188 4l-8 14 10 20c-90 26-130-24-190 6z', { f: 'hell' }),
    pfad('M-10 292c120-34 260-22 420 0v50H-10z', { f: 'thema' }),
  ],
  buch: () => [
    pfad('M200 100c-46-34-108-36-162-22v178c54-14 116-12 162 22z', { f: 'hell' }), pfad('M200 100c46-34 108-36 162-22v178c-54-14-116-12-162 22z', { f: 'akzent' }),
    pfad('M66 120c34-6 70-4 104 14M66 156c34-6 70-4 104 14M66 192c34-6 70-4 104 14', { l: 'thema', 'stroke-width': 9 }), pfad('M334 120c-34-6-70-4-104 14M334 156c-34-6-70-4-104 14M334 192c-34-6-70-4-104 14', { l: 'tief', 'stroke-width': 9 }),
  ],
  feder: () => [
    pfad('M322 40c-120 0-196 82-204 196l24 8c110-14 180-90 180-204z', { f: 'akzent' }), pfad('M286 78C220 130 150 190 112 286', { l: 'hell', 'stroke-width': 9 }),
    pfad('M196 152l50 6M170 186l50 4', { l: 'tief', 'stroke-width': 7 }), pfad('M40 292c40-26 60 20 100-4s70 14 200-6', { l: 'thema', 'stroke-width': 11 }),
  ],
  teleskop: () => [
    kreis(310, 88, 42, { f: 'akzent' }), ...[[258, 60, 7], [356, 132, 8], [270, 124, 6], [70, 70, 5], [120, 50, 7]].map(([x, y, r]) => kreis(x, y, r, { f: 'hell' })),
    form('g', { transform: 'rotate(-30 170 200)' }, kasten(64, 172, 130, 50, 6, { f: 'thema' }), kasten(186, 162, 92, 70, 8, { f: 'hell' }), kasten(48, 180, 22, 34, 4, { f: 'akzent' })),
    pfad('M168 214l-50 90M172 214l54 90M170 214v90', { l: 'hell', 'stroke-width': 11 }),
  ],
  fenster: () => [
    kasten(104, 34, 192, 220, 8, { f: 'hell' }), kasten(122, 52, 156, 184, 2, { f: 'tief' }), pfad('M200 52v184M122 144h156', { l: 'hell', 'stroke-width': 11 }),
    pfad('M122 52l-66 26v176l66-18zM278 52l66 26v176l-66-18z', { f: 'thema' }), kasten(88, 252, 224, 20, 4, { f: 'akzent' }), kreis(242, 96, 15, { f: 'akzent' }),
  ],
  apfel: () => [
    kreis(200, 92, 116, { f: 'thema' }), pfad('M186 200V320h38V200', { f: 'hell' }),
    pfad('M300 168c-26-16-56 2-54 40 2 36 24 60 40 60 8 0 10-5 16-5s8 5 16 5c16 0 38-26 38-60 0-38-32-56-56-40z', { f: 'akzent' }), pfad('M300 166c0-14 6-24 16-30', { l: 'hell', 'stroke-width': 8 }),
    pfad('M302 120V92M270 126l-6-22M334 126l6-22', { l: 'hell', 'stroke-width': 7 }),
  ],
  beben: () => [
    form('g', { transform: 'rotate(-8 110 200)' }, kasten(56, 104, 108, 170, 4, { f: 'hell' }), ...[[76, 128], [118, 128], [76, 176], [118, 176]].map(([x, y]) => kasten(x, y, 26, 30, 2, { f: 'tief' }))),
    form('g', { transform: 'rotate(9 290 200)' }, kasten(236, 74, 108, 200, 4, { f: 'akzent' }), ...[[256, 98], [298, 98], [256, 146], [298, 146]].map(([x, y]) => kasten(x, y, 26, 30, 2, { f: 'tief' }))),
    pfad('M-10 256h180l24 34-20 50H-10zM410 256H236l-24 30 22 54h176z', { f: 'thema' }),
  ],
  hut: () => [
    kreis(200, 176, 128, { f: 'thema' }), pfad('M32 222C64 74 336 74 368 222c-54-34-108-46-168-46S86 188 32 222z', { f: 'hell' }),
    pfad('M32 222c54-34 108-46 168-46s114 12 168 46', { l: 'akzent', 'stroke-width': 13 }), pfad('M200 112v62', { l: 'akzent', 'stroke-width': 11 }), kreis(200, 134, 27, { f: 'akzent' }), kreis(200, 134, 15, { f: 'thema' }), kreis(200, 134, 6, { f: 'hell' }),
  ],
  ballon: () => [
    pfad('M200 34c62 0 104 44 104 98 0 48-44 82-72 112h-64c-28-30-72-64-72-112 0-54 42-98 104-98z', { f: 'akzent' }), pfad('M200 34c-30 20-44 58-44 98 0 44 14 80 26 112h36c12-32 26-68 26-112 0-40-14-78-44-98z', { f: 'hell' }),
    pfad('M172 246l6 24M228 246l-6 24', { l: 'hell', 'stroke-width': 5 }), kasten(172, 268, 56, 34, 8, { f: 'thema' }), kreis(48, 226, 26, { f: 'thema' }), kreis(82, 236, 20, { f: 'thema' }), kreis(350, 92, 24, { f: 'thema' }), kreis(320, 100, 18, { f: 'thema' }),
  ],
  spritze: () => [
    form('g', { transform: 'rotate(-38 200 168)' }, kasten(116, 132, 158, 72, 8, { f: 'hell' }), kasten(116, 132, 92, 72, 8, { f: 'akzent' }), pfad('M116 168H36', { l: 'hell', 'stroke-width': 8 }),
      kasten(274, 152, 70, 32, 0, { f: 'thema' }), kasten(340, 126, 18, 84, 6, { f: 'hell' }), pfad('M150 132v24M184 132v24M218 132v24M250 132v24', { l: 'tief', 'stroke-width': 6 })),
    kreis(62, 286, 13, { f: 'akzent' }),
  ],
  zahnrad: () => [
    form('g', { transform: 'translate(150 182)' }, ...[0, 45, 90, 135].map((g) => form('g', { transform: `rotate(${g})` }, kasten(-20, -112, 40, 224, 6, { f: 'hell' }))), kreis(0, 0, 86, { f: 'hell' }), kreis(0, 0, 38, { f: 'tief' })),
    form('g', { transform: 'translate(298 98) rotate(20)' }, ...[0, 45, 90, 135].map((g) => form('g', { transform: `rotate(${g})` }, kasten(-13, -72, 26, 144, 4, { f: 'akzent' }))), kreis(0, 0, 54, { f: 'akzent' }), kreis(0, 0, 22, { f: 'tief' })),
  ],
  zug: () => [
    kreis(134, 54, 25, { f: 'hell' }), kreis(172, 34, 18, { f: 'hell' }), kreis(204, 26, 12, { f: 'hell' }), kasten(86, 80, 34, 56, 4, { f: 'thema' }),
    kasten(62, 130, 190, 90, 20, { f: 'akzent' }), kasten(228, 72, 112, 150, 8, { f: 'thema' }), kasten(250, 94, 68, 50, 4, { f: 'hell' }), kasten(46, 214, 306, 20, 4, { f: 'hell' }),
    ...[96, 166, 292].map((x) => kreis(x, 244, 32, { f: 'hell' })), ...[96, 166, 292].map((x) => kreis(x, 244, 14, { f: 'tief' })), kasten(-10, 278, 420, 12, 0, { f: 'thema' }),
  ],
  kette: () => [
    ...[[36, 170], [104, 170]].map(([x, y]) => kasten(x, y - 28, 88, 56, 28, { l: 'hell', 'stroke-width': 17 })), ...[[214, 124], [282, 108]].map(([x, y]) => form('g', { transform: `rotate(-18 ${x + 44} ${y})` }, kasten(x, y - 28, 88, 56, 28, { l: 'hell', 'stroke-width': 17 }))),
    pfad('M206 196l14 34M220 182l34 22M192 100l-10-34', { l: 'akzent', 'stroke-width': 11 }),
  ],
  atom: () => [
    ...[0, 60, 120].map((g) => form('g', { transform: `rotate(${g} 200 168)` }, form('ellipse', { cx: 200, cy: 168, rx: 140, ry: 50, l: 'hell', 'stroke-width': 9 }))),
    kreis(200, 168, 29, { f: 'akzent' }), kreis(340, 168, 14, { f: 'akzent' }), kreis(130, 47, 14, { f: 'akzent' }), kreis(130, 289, 14, { f: 'akzent' }),
  ],
  telefon: () => [
    pfad('M76 122c30-66 218-66 248 0l-6 34h-62l-8-32h-96l-8 32H82z', { f: 'akzent' }), pfad('M142 150h116l54 110a18 18 0 0 1-16 26H104a18 18 0 0 1-16-26z', { f: 'hell' }),
    kreis(200, 216, 47, { f: 'tief' }), ...[0, 45, 90, 135, 180, 225, 270, 315].map((g) => form('g', { transform: `rotate(${g} 200 216)` }, kreis(200, 184, 7, { f: 'akzent' }))), kreis(200, 216, 14, { f: 'thema' }),
  ],
  globus: () => [
    kreis(200, 152, 106, { f: 'thema' }), pfad('M150 76c30-16 60-4 56 16s-34 14-38 36 26 22 22 52-22 34-34 20-10-40-30-54-20-46 24-70zM244 108c22-8 44 6 50 30s-16 46-32 40-8-22-20-34-16-30 2-36z', { f: 'akzent' }),
    pfad('M118 68a122 122 0 1 0 172 172', { l: 'hell', 'stroke-width': 11 }), pfad('M200 276v22M140 304h120', { l: 'hell', 'stroke-width': 15 }),
  ],
  auto: () => [
    kreis(318, 82, 36, { f: 'akzent' }), pfad('M132 130h108M232 132v66', { l: 'hell', 'stroke-width': 11 }), pfad('M62 206c0-34 26-40 62-40h28l20 40h148c18 0 26 10 26 28v8H62z', { f: 'akzent' }),
    ...[112, 292].flatMap((x) => [kreis(x, 242, 44, { f: 'hell' }), kreis(x, 242, 32, { f: 'tief' }), ...[0, 60, 120].map((g) => form('g', { transform: `rotate(${g} ${x} 242)` }, pfad(`M${x} 214v56`, { l: 'hell', 'stroke-width': 5 })))]), kasten(-10, 284, 420, 50, 0, { f: 'thema' }),
  ],
  wahlurne: () => [
    form('g', { transform: 'rotate(-7 200 100)' }, kasten(142, 32, 116, 128, 4, { f: 'hell' }), pfad('M172 78l20 22 38-46', { l: 'thema', 'stroke-width': 13 })),
    kasten(82, 142, 236, 146, 10, { f: 'akzent' }), kasten(70, 128, 260, 30, 8, { f: 'thema' }), kasten(134, 138, 132, 10, 5, { f: 'tief' }), kasten(-10, 288, 420, 50, 0, { f: 'thema' }),
  ],
  flugzeug: () => [
    kreis(74, 86, 25, { f: 'thema' }), kreis(108, 96, 19, { f: 'thema' }), form('g', { transform: 'rotate(-9 200 170)' },
      kasten(44, 108, 272, 18, 6, { f: 'akzent' }), kasten(44, 192, 272, 18, 6, { f: 'akzent' }), pfad('M80 126v66M140 126v66M220 126v66M280 126v66M80 126l60 66M280 126l-60 66', { l: 'hell', 'stroke-width': 6 }), kasten(120, 156, 160, 13, 6, { f: 'hell' }), kasten(336, 130, 11, 66, 4, { f: 'hell' }), pfad('M280 162h62', { l: 'hell', 'stroke-width': 7 })),
    pfad('M-10 286c140-18 280-18 420 0v50H-10z', { f: 'thema' }),
  ],
  draht: () => [
    ...[104, 178, 252].map((y) => pfad(`M-10 ${y}c70-18 140 18 210 0s140-18 210 0`, { l: 'hell', 'stroke-width': 7 })),
    ...[[70, 97], [200, 104], [330, 110], [130, 184], [264, 171], [70, 245], [200, 252], [330, 258]].map(([x, y]) => pfad(`M${x - 15} ${y - 15}l30 30M${x + 15} ${y - 15}l-30 30`, { l: 'akzent', 'stroke-width': 7 })),
  ],
  kerze: () => [
    kreis(200, 112, 98, { f: 'thema' }), pfad('M200 48c26 34 36 50 36 70a36 36 0 0 1-72 0c0-20 10-36 36-70z', { f: 'akzent' }), pfad('M200 94c10 14 14 20 14 28a14 14 0 0 1-28 0c0-8 4-14 14-28z', { f: 'hell' }),
    pfad('M200 150v22', { l: 'hell', 'stroke-width': 6 }), kasten(164, 170, 72, 124, 8, { f: 'hell' }), kasten(124, 290, 152, 18, 9, { f: 'akzent' }),
  ],
  kurve: () => [
    ...[70, 130, 190, 250].map((y) => pfad(`M40 ${y}h320`, { l: 'thema', 'stroke-width': 5 })), pfad('M40 176l50-34 40 20 52-78 34 24 40 110 30-26 62 88', { l: 'akzent', 'stroke-width': 15 }), pfad('M348 226v58h-58', { l: 'akzent', 'stroke-width': 15 }), kreis(182, 84, 15, { f: 'hell' }),
  ],
  waage: () => [
    pfad('M200 66v206', { l: 'hell', 'stroke-width': 13 }), pfad('M84 104h232', { l: 'hell', 'stroke-width': 13 }), kreis(200, 62, 18, { f: 'akzent' }), pfad('M92 106l-44 84h88zM308 106l-44 84h88z', { l: 'thema', 'stroke-width': 7 }),
    pfad('M38 190h108a54 44 0 0 1-108 0zM254 190h108a54 44 0 0 1-108 0z', { f: 'akzent' }), kasten(132, 268, 136, 22, 8, { f: 'hell' }),
  ],
  helix: () => {
    const stufen = Array.from({ length: 11 }, (_, i) => ({ x: 24 + i * 35, s: Math.sin(i * 0.72) * 82 }));
    return [...stufen.map(({ x, s }) => pfad(`M${x} ${170 - s}V${170 + s}`, { l: 'thema', 'stroke-width': 9 })), ...stufen.flatMap(({ x, s }) => [kreis(x, 170 - s, 17, { f: 'akzent' }), kreis(x, 170 + s, 17, { f: 'hell' })])];
  },
  bus: () => [
    kasten(36, 96, 328, 156, 22, { f: 'akzent' }), kasten(36, 194, 328, 16, 0, { f: 'hell' }), ...[58, 118, 178, 238].map((x) => kasten(x, 118, 50, 54, 6, { f: 'hell' })), kasten(302, 118, 44, 116, 6, { f: 'tief' }), kreis(143, 146, 14, { f: 'thema' }), pfad('M122 172a21 18 0 0 1 42 0z', { f: 'thema' }),
    ...[104, 276].flatMap((x) => [kreis(x, 254, 31, { f: 'hell' }), kreis(x, 254, 14, { f: 'tief' })]), kasten(-10, 284, 420, 50, 0, { f: 'thema' }),
  ],
  satellit: () => [
    pfad('M-10 300c110-74 310-74 420 0v50H-10z', { f: 'thema' }), kreis(222, 132, 54, { f: 'hell' }), pfad('M182 162L56 206M190 172L92 262M176 146L42 146M206 180l-46 82', { l: 'akzent', 'stroke-width': 7 }), pfad('M190 102a54 54 0 0 1 40-24', { l: 'akzent', 'stroke-width': 8 }),
    ...[[330, 70, 6], [92, 70, 7], [352, 178, 6], [300, 220, 5]].map(([x, y, r]) => kreis(x, y, r, { f: 'hell' })),
  ],
  mauer: () => [
    kreis(318, 72, 32, { f: 'akzent' }), ...[0, 1, 2, 3, 4].flatMap((reihe) => Array.from({ length: 6 }, (_, i) => kasten(i * 84 - (reihe % 2 ? 52 : 10), 120 + reihe * 42, 78, 36, 3, { f: (i * 3 + reihe * 2) % 5 === 0 ? 'thema' : 'hell' }))),
  ],
  mauerfall: () => [
    kreis(200, 150, 86, { f: 'akzent' }), ...[0, 1, 2, 3, 4].flatMap((reihe) => Array.from({ length: 6 }, (_, i) => [i * 84 - (reihe % 2 ? 52 : 10), 120 + reihe * 42]).filter(([x]) => x + 78 < 172 - reihe * 6 || x > 214 + reihe * 6).map(([x, y], i) => kasten(x, y, 78, 36, 3, { f: (i + reihe) % 4 === 0 ? 'thema' : 'hell' }))),
    form('g', { transform: 'rotate(24 190 292)' }, kasten(158, 276, 58, 30, 3, { f: 'hell' })),
  ],
  mikro: () => [
    pfad('M96 120a120 120 0 0 0 0 110M58 92a176 176 0 0 0 0 166M304 120a120 120 0 0 1 0 110M342 92a176 176 0 0 1 0 166', { l: 'thema', 'stroke-width': 11 }), kasten(154, 40, 92, 154, 46, { f: 'akzent' }), pfad('M156 92h88M156 122h88', { l: 'tief', 'stroke-width': 7 }), pfad('M126 150a74 74 0 0 0 148 0M200 226v52M150 284h100', { l: 'hell', 'stroke-width': 12 }),
  ],
  rakete: () => [
    kreis(328, 72, 46, { f: 'hell' }), kreis(314, 62, 9, { f: 'thema' }), kreis(342, 88, 12, { f: 'thema' }), form('g', { transform: 'rotate(24 180 170)' },
      pfad('M180 26c44 40 52 92 44 158h-88c-8-66 0-118 44-158z', { f: 'hell' }), pfad('M136 140l-38 62 40-8zM224 140l38 62-40-8z', { f: 'akzent' }), kreis(180, 112, 21, { f: 'thema' }), pfad('M152 188h56c4 42-14 62-28 92-14-30-32-50-28-92z', { f: 'akzent' })),
    ...[[56, 72, 6], [92, 134, 5], [276, 206, 6], [340, 254, 7]].map(([x, y, r]) => kreis(x, y, r, { f: 'hell' })),
  ],
  kraftwerk: () => [
    kreis(128, 58, 31, { f: 'hell' }), kreis(168, 42, 25, { f: 'hell' }), kreis(290, 78, 23, { f: 'hell' }), pfad('M70 292c26-74 26-124 10-188h112c-16 64-16 114 10 188zM232 292c18-54 18-92 8-150h92c-10 58-10 96 8 150z', { f: 'thema' }),
    pfad('M80 104h112M240 142h92', { l: 'hell', 'stroke-width': 11 }), kreis(202, 238, 41, { f: 'akzent' }), kreis(202, 238, 8, { f: 'tief' }), ...[0, 120, 240].map((g) => form('g', { transform: `rotate(${g} 202 238)` }, pfad('M188 214a28 28 0 0 1 28 0l-8 14a12 12 0 0 0-12 0z', { f: 'tief' }))), kasten(-10, 288, 420, 50, 0, { f: 'thema' }),
  ],
  schaf: () => [
    pfad('M146 220v64M184 224v60M246 224v60M282 220v64', { l: 'thema', 'stroke-width': 16 }), ...[[134, 160, 48], [186, 130, 54], [250, 136, 52], [288, 180, 46], [226, 196, 54], [158, 200, 46]].map(([x, y, r]) => kreis(x, y, r, { f: 'hell' })),
    form('ellipse', { cx: 92, cy: 150, rx: 33, ry: 43, f: 'akzent' }), form('ellipse', { cx: 126, cy: 124, rx: 22, ry: 11, f: 'akzent' }), kreis(84, 142, 6, { f: 'tief' }), kasten(-10, 280, 420, 60, 0, { f: 'thema' }),
  ],
  handy: () => [
    form('g', { transform: 'rotate(-8 200 166)' }, kasten(130, 26, 140, 276, 26, { f: 'hell' }), kasten(142, 58, 116, 196, 6, { f: 'tief' }), kreis(200, 278, 13, { f: 'thema' }),
      ...[0, 1, 2].flatMap((x) => [0, 1, 2, 3].map((y) => kasten(154 + x * 34, 72 + y * 44, 25, 25, 7, { f: ['akzent', 'thema', 'hell'][(x + y * 2) % 3] })))),
  ],
  palette: () => [
    pfad('M196 50c92 0 152 52 152 116 0 48-38 60-74 54-26-4-36 14-22 34 16 24-14 42-56 42C104 296 48 240 48 172S108 50 196 50z', { f: 'hell' }), kreis(126, 132, 23, { f: 'akzent' }), kreis(192, 100, 21, { f: 'thema' }), kreis(262, 118, 23, { f: 'tief' }), kreis(108, 200, 21, { f: 'thema' }), kreis(168, 242, 21, { f: 'akzent' }),
    pfad('M358 40L232 214', { l: 'akzent', 'stroke-width': 13 }), pfad('M250 188l-32 46c-8 12 2 18 12 8l34-42z', { f: 'tief' }),
  ],

  // Bilder der Spiele selbst.
  ordnung: () => [
    pfad('M64 40v250', { l: 'hell', 'stroke-width': 9 }), ...[[62, 210, 'akzent'], [132, 268, 'hell'], [202, 164, 'thema'], [272, 236, 'akzent']].flatMap(([y, b, f], i) => [kasten(104, y - 24, b, 48, 14, { f }), kreis(64, y, 17, { f: i === 2 ? 'akzent' : 'hell' })]),
    pfad('M318 224v-46M298 194l20-20 20 20', { l: 'akzent', 'stroke-width': 11 }),
  ],
  lampe: () => [
    ...[-72, -36, 0, 36, 72].map((g) => form('g', { transform: `rotate(${g} 200 150)` }, pfad('M200 26V6', { l: 'akzent', 'stroke-width': 13 }))), kreis(200, 136, 88, { f: 'akzent' }), pfad('M156 196h88l-10 48h-68z', { f: 'akzent' }),
    pfad('M176 206l-14-62 24 16 14-20 14 20 24-16-14 62', { l: 'tief', 'stroke-width': 8 }), kasten(164, 244, 72, 16, 6, { f: 'hell' }), kasten(170, 264, 60, 16, 6, { f: 'hell' }), kasten(182, 284, 36, 14, 6, { f: 'hell' }),
  ],

  blaetter: (z) => [40, 120, 200, 280, 360].map((x, i) => {
    const hoch = z.zwischen(130, 230);
    return form('g', { transform: `translate(${x} 330) rotate(${z.zwischen(-14, 14)})` },
      pfad(`M0 0C${-hoch / 2.4} ${-hoch / 3} ${-hoch / 3} ${-hoch * 0.8} 0 ${-hoch}C${hoch / 3} ${-hoch * 0.8} ${hoch / 2.4} ${-hoch / 3} 0 0z`, { f: ['thema', 'hell', 'akzent', 'thema', 'hell'][i] }),
      pfad(`M0 0V${-hoch * 0.8}`, { l: 'tief', 'stroke-width': 5 }));
  }),

  // Für eigene Einträge: ein Bildschirm mit Abspielknopf und ein Notizzettel.
  video: () => [
    kreis(330, 96, 44, { f: 'thema' }),
    kasten(56, 84, 288, 186, 26, { f: 'hell' }),
    kasten(76, 104, 248, 128, 12, { f: 'thema' }),
    pfad('M180 136v64l56-32z', { f: 'akzent', l: 'akzent', 'stroke-width': 12 }),
    pfad('M84 251h232', { l: 'tief', 'stroke-width': 7 }),
    pfad('M84 251h96', { l: 'akzent', 'stroke-width': 9 }),
    kreis(180, 251, 10, { f: 'akzent' }),
  ],
  zettel: (z) => [
    form('g', { transform: `rotate(${z.zwischen(4, 9)} 200 200)` }, kasten(104, 76, 210, 230, 10, { f: 'thema' })),
    form('g', { transform: `rotate(${z.zwischen(-7, -3)} 200 200)` },
      pfad('M92 70h210v176l-52 52H92z', { f: 'hell' }), pfad('M302 246h-52v52z', { f: 'akzent' }),
      pfad('M122 118h136M122 156h150M122 194h112M122 232h84', { l: 'tief', 'stroke-width': 9 }), kreis(196, 74, 13, { f: 'akzent' })),
  ],

  // Zwei Vögel auf einer Stange, einer singt.
  vogel: () => {
    const vogel = (x, seite, f) => form('g', { transform: `translate(${x} 0) scale(${seite} 1)` },
      pfad('M-64 206l-46 62 62-28z', { f }), pfad('M-66 214c-4-62 30-104 74-104 32 0 54 22 54 52 0 54-38 84-84 84-28 0-43-12-44-32z', { f }),
      pfad('M60 142l34 12-34 16z', { f: 'akzent' }), kreis(34, 148, 7, { f: 'tief' }), pfad('M-44 200c14 18 42 20 58-6', { l: 'tief', 'stroke-width': 7 }),
      pfad('M-12 244v22M12 242v24', { l: 'akzent', 'stroke-width': 7 }));
    return [pfad('M-10 290h420', { l: 'akzent', 'stroke-width': 11 }), form('g', { transform: 'translate(52 91) scale(0.72)' }, vogel(92, 1, 'hell'), vogel(326, -1, 'thema'),
      pfad('M190 118v-44l26-8v40', { l: 'akzent', 'stroke-width': 7 }), kreis(181, 119, 11, { f: 'akzent' }), kreis(207, 107, 11, { f: 'akzent' }))];
  },

  // Eine Biene im Anflug, Pollen springt ihr entgegen.
  biene: () => [
    ...[0, 72, 144, 216, 288].map((grad) => form('g', { transform: `rotate(${grad} 92 254)` }, form('ellipse', { cx: 92, cy: 206, rx: 26, ry: 40, f: 'hell' }))),
    kreis(92, 254, 28, { f: 'akzent' }),
    ...[[140, 214, 6], [160, 196, 5], [152, 232, 5], [180, 206, 6], [186, 184, 4]].map(([x, y, r]) => kreis(x, y, r, { f: 'akzent' })),
    form('g', { transform: 'rotate(14 280 160)' },
      form('ellipse', { cx: 262, cy: 100, rx: 28, ry: 48, f: 'hell', transform: 'rotate(-24 262 100)' }), form('ellipse', { cx: 306, cy: 98, rx: 28, ry: 50, f: 'hell', transform: 'rotate(18 306 98)' }),
      form('ellipse', { cx: 284, cy: 166, rx: 74, ry: 46, f: 'akzent' }), pfad('M264 124v84M294 122v88M322 132v68', { l: 'tief', 'stroke-width': 14 }),
      kreis(222, 160, 8, { f: 'tief' }), pfad('M222 134c-8-16-20-20-30-18M236 126c-4-18-12-24-22-28', { l: 'hell', 'stroke-width': 6 })),
  ],

  // Türme, die immer höher werden wollen. Der höchste ist oben nur noch gestrichelt.
  hochhaus: (z) => {
    const haus = (x, breite, hoch, f, licht) => [kasten(x, 330 - hoch, breite, hoch, 4, { f }),
      ...Array.from({ length: Math.floor((hoch - 30) / 28) }, (_, reihe) => [0.28, 0.72].map((teil) => kasten(x + breite * teil - 7, 346 - hoch + reihe * 28, 14, 14, 2, { f: z.zahl() < 0.4 ? 'akzent' : licht }))).flat()];
    return [...haus(18, 72, 120, 'thema', 'tief'), ...haus(100, 66, 176, 'hell', 'thema'), pfad('M184 124V62h64v62M216 62V30', { l: 'akzent', 'stroke-width': 7, 'stroke-dasharray': '2 15' }), ...haus(180, 72, 206, 'thema', 'tief'), ...haus(264, 62, 146, 'hell', 'thema'), ...haus(338, 74, 98, 'thema', 'tief')];
  },

  // Eine offene Hand, auf jedem Fingerglied ein Merkpunkt.
  hand: () => {
    const finger = (x, y, laenge, winkel) => form('g', { transform: `translate(${x} ${y}) rotate(${winkel})` },
      kasten(-19, -laenge, 38, laenge + 40, 19, { f: 'hell' }), ...[20, laenge / 2 + 6, laenge - 6].map((hoch, i) => kreis(0, -hoch + 4, 8, { f: i === 1 ? 'thema' : 'akzent' })));
    return [kreis(206, 176, 136, { f: 'thema' }), finger(148, 196, 98, -14), finger(186, 180, 122, -4), finger(226, 182, 112, 6), finger(262, 200, 82, 17),
      form('g', { transform: 'translate(142 268) rotate(-56)' }, kasten(-20, -78, 40, 110, 20, { f: 'hell' }), kreis(0, -56, 8, { f: 'akzent' }), kreis(0, -20, 8, { f: 'thema' })),
      pfad('M126 200c0-22 154-26 156 2 2 44-10 78-34 98v40h-84v-40c-24-20-38-52-38-100z', { f: 'hell' }), pfad('M156 236c34-14 70-12 98 4M160 268c26-6 42-24 46-44', { l: 'thema', 'stroke-width': 7 })];
  },

  // Gewellte Chips, die aus der Luft fallen.
  chips: (z) => [
    kreis(200, 160, 128, { f: 'thema' }),
    ...[[118, 92, -24, 'akzent'], [272, 104, 18, 'hell'], [176, 196, 9, 'akzent'], [318, 224, -16, 'akzent'], [70, 236, 22, 'hell']].map(([x, y, winkel, f]) =>
      form('g', { transform: `translate(${x} ${y}) rotate(${winkel + z.zwischen(-6, 6)})` },
        pfad('M-66 4c4-40 40-50 70-42 36 8 66 18 62 46-4 34-44 40-76 36-34-4-60-14-56-40z', { f }),
        pfad('M-40-8c12-12 20 12 32 0s20 12 32 0 18 8 24 2M-44 16c12-12 20 12 32 0s20 12 32 0 18 8 24 2', { l: f === 'hell' ? 'akzent' : 'hell', 'stroke-width': 6 }))),
    ...Array.from({ length: 9 }, () => kreis(z.zwischen(30, 370), z.zwischen(30, 290), z.zwischen(3, 5), { f: 'hell' })),
  ],

  // Eine Mülltonne, aus der Schätze schauen.
  tonne: () => [
    kreis(200, 178, 122, { f: 'thema' }), form('g', { transform: 'translate(52 78) scale(0.74)' },
    kreis(246, 96, 30, { f: 'akzent' }), kreis(246, 96, 17, { l: 'hell', 'stroke-width': 6 }),
    form('g', { transform: 'rotate(-14 160 90)' }, kasten(132, 44, 62, 90, 5, { f: 'hell' }), pfad('M146 64h34M146 82h34M146 100h20', { l: 'thema', 'stroke-width': 6 })),
    pfad('M118 126h164l-16 170H134z', { f: 'hell' }), pfad('M160 158l6 108M200 158v108M240 158l-6 108', { l: 'thema', 'stroke-width': 9 }),
    kasten(104, 116, 192, 24, 12, { f: 'akzent' }),
    form('g', { transform: 'rotate(24 322 250)' }, kasten(238, 262, 128, 20, 10, { f: 'akzent' }))), kasten(-10, 296, 420, 40, 0, { f: 'thema' }),
  ],

  // Ein Holzhaus mit Veranda zwischen Birken.
  huette: () => [
    kreis(312, 76, 34, { f: 'akzent' }), kasten(-10, 268, 420, 70, 0, { f: 'thema' }),
    ...[[52, 118], [92, 150], [352, 134]].flatMap(([x, y]) => [kasten(x - 6, y, 12, 156, 3, { f: 'hell' }), kreis(x, y - 6, 38, { f: 'thema' }), pfad(`M${x - 5} ${y + 62}h7M${x - 2} ${y + 92}h7`, { l: 'tief', 'stroke-width': 4 })]),
    kasten(130, 162, 176, 112, 0, { f: 'hell' }), pfad('M130 184h176M130 206h176M130 228h176M130 250h176', { l: 'thema', 'stroke-width': 4 }),
    pfad('M108 168l110-92 110 92z', { f: 'akzent' }), kreis(218, 134, 13, { f: 'hell' }), kasten(262, 72, 20, 44, 2, { f: 'hell' }),
    ...[148, 188].map((x) => kasten(x, 192, 30, 38, 3, { f: 'tief' })), kasten(244, 194, 38, 80, 3, { f: 'tief' }), kasten(120, 268, 196, 14, 3, { f: 'akzent' }),
  ],

  // Ein klarer Eisblock in der Zange.
  eisblock: () => [form('g', { transform: 'translate(42 74) scale(0.79)' },
    kreis(200, 176, 118, { f: 'thema' }),
    pfad('M112 176l88-40 88 40-88 42z', { f: 'hell' }), pfad('M112 176l88 42v96l-88-42z', { f: 'akzent' }), pfad('M288 176l-88 42v96l88-42z', { f: 'hell' }),
    pfad('M132 204l22 11M132 232l46 23', { l: 'hell', 'stroke-width': 7 }), pfad('M264 208l-34 17', { l: 'thema', 'stroke-width': 7 }),
    pfad('M92 214c-22-60 20-114 108-150 88 36 130 90 108 150M200 64V34', { l: 'hell', 'stroke-width': 11 }), kreis(200, 66, 12, { f: 'akzent' }))],

  // Eine geflammte Tulpe.
  tulpe: () => [
    kreis(200, 150, 124, { f: 'thema' }),
    pfad('M200 190v130', { l: 'hell', 'stroke-width': 12 }),
    pfad('M200 312c-10-62-54-88-92-92 2 52 36 92 92 92z', { f: 'hell' }), pfad('M200 312c8-50 44-76 84-82 0 46-30 82-84 82z', { f: 'hell' }),
    pfad('M138 84c16 8 30 22 36 38 4-26 14-46 26-58 12 12 22 32 26 58 6-16 20-30 36-38 14 62-6 122-62 122s-76-60-62-122z', { f: 'akzent' }),
    pfad('M200 96c-8 30-8 62 0 92M166 128c-2 24 6 42 16 54M234 128c2 24-6 42-16 54', { l: 'hell', 'stroke-width': 7 }),
  ],

  // Eine dampfende Tasse.
  tasse: () => [
    kreis(200, 168, 126, { f: 'thema' }),
    pfad('M160 116c-16-20 16-32 0-54M200 110c-16-20 16-32 0-54M240 116c-16-20 16-32 0-54', { l: 'hell', 'stroke-width': 9 }),
    pfad('M276 164h22a30 30 0 0 1 0 60h-26', { l: 'akzent', 'stroke-width': 15 }),
    pfad('M118 142h164v62a58 58 0 0 1-58 58h-48a58 58 0 0 1-58-58z', { f: 'akzent' }),
    form('ellipse', { cx: 200, cy: 142, rx: 82, ry: 15, f: 'tief' }),
    pfad('M84 276h232c-8 18-26 24-46 24H130c-20 0-38-6-46-24z', { f: 'hell' }),
  ],

  // Eine scharfe Schote.
  chili: () => [
    kreis(200, 164, 128, { f: 'thema' }),
    pfad('M250 100c42 24 28 104-38 148-40 27-88 34-114 22 52-10 82-38 96-76 14-40 20-76 56-94z', { f: 'akzent' }),
    pfad('M222 206c-12 18-28 32-46 42', { l: 'hell', 'stroke-width': 8 }),
    pfad('M212 112c12-24 54-28 68 4-14-4-20 2-28 10-10-10-22-16-40-14z', { f: 'hell' }), pfad('M248 98c0-20 8-34 26-42', { l: 'hell', 'stroke-width': 12 }),
    ...[[98, 108], [318, 208], [126, 72]].map(([x, y]) => pfad(`M${x} ${y}c-14 12-14 30 0 34 14-4 14-22 0-34z`, { f: 'hell' })),
  ],

  // Eine Katze, die sitzt und schaut.
  katze: () => [
    kreis(200, 158, 128, { f: 'thema' }),
    pfad('M262 288c56 4 74-44 46-72-14-14-32 0-22 14', { l: 'akzent', 'stroke-width': 18 }),
    pfad('M132 300c-4-70 20-120 68-120s72 50 68 120z', { f: 'akzent' }),
    pfad('M138 64l38 26h48l38-26v72c0 34-28 56-62 56s-62-22-62-56z', { f: 'akzent' }),
    form('ellipse', { cx: 174, cy: 130, rx: 13, ry: 16, f: 'hell' }), form('ellipse', { cx: 226, cy: 130, rx: 13, ry: 16, f: 'hell' }),
    kasten(171, 117, 6, 26, 3, { f: 'tief' }), kasten(223, 117, 6, 26, 3, { f: 'tief' }),
    pfad('M193 152h14l-7 8z', { f: 'tief' }), pfad('M152 156l-44-6M152 166l-42 8M248 156l44-6M248 166l42 8', { l: 'hell', 'stroke-width': 4 }),
    pfad('M184 298v-38M216 298v-38', { l: 'tief', 'stroke-width': 5 }), kasten(-10, 298, 420, 40, 0, { f: 'hell' }),
  ],

  // Eine Ratte vor der Grenze.
  ratte: () => [
    kreis(176, 166, 124, { f: 'thema' }), kasten(-10, 270, 420, 60, 0, { f: 'hell' }),
    pfad('M92 252c-52 6-76-22-58-52 10-18 32-14 30 4', { l: 'akzent', 'stroke-width': 9 }),
    pfad('M82 270c-8-64 36-104 92-100 44 2 92 36 110 78 4 12-6 22-20 22z', { f: 'akzent' }),
    kreis(206, 172, 24, { f: 'akzent' }), kreis(206, 172, 13, { f: 'hell' }), kreis(242, 222, 7, { f: 'tief' }), kreis(284, 252, 7, { f: 'tief' }),
    pfad('M262 246l34-20M264 252l40-6', { l: 'hell', 'stroke-width': 4 }),
    kasten(330, 92, 16, 190, 3, { f: 'hell' }), ...[104, 152, 200, 248].map((y) => kasten(330, y, 16, 22, 0, { f: 'akzent' })),
  ],

  // Drei, die nicht aufhören können zu tanzen.
  tanz: () => [
    kreis(200, 150, 122, { f: 'thema' }), kasten(-10, 288, 420, 40, 0, { f: 'thema' }),
    ...[[92, 178, 'hell', -8, 0.86], [308, 178, 'hell', 10, 0.86], [200, 156, 'akzent', 0, 1]].map(([x, y, f, winkel, s]) =>
      form('g', { transform: `translate(${x} ${y}) rotate(${winkel}) scale(${s})` },
        kreis(0, -72, 21, { f }), pfad('M0-44L-46-82M0-44L44-20 62-56M-12 44L-34 82-22 128M12 44L50 74 30 104', { l: f, 'stroke-width': 15, 'stroke-linejoin': 'round' }),
        pfad('M-18-50h36l20 102h-76z', { f }))),
  ],

  // Ein Teller mit Gabel und Messer.
  teller: () => [
    kreis(200, 160, 142, { f: 'thema' }),
    kreis(200, 160, 88, { f: 'hell' }), kreis(200, 160, 58, { l: 'thema', 'stroke-width': 5 }),
    pfad('M200 192c-40-26-34-60-14-60 8 0 12 6 14 12 2-6 6-12 14-12 20 0 26 34-14 60z', { f: 'akzent' }),
    pfad('M76 62v44c0 30 44 30 44 0V62M98 62v200', { l: 'akzent', 'stroke-width': 10 }), pfad('M310 262V62c-26 16-32 66-26 110h26', { f: 'akzent' }), pfad('M308 166v96', { l: 'akzent', 'stroke-width': 12 }),
  ],

  // Ein Fußball auf dem Rasen, dahinter die Ränge.
  ball: (z) => [
    ...[56, 92, 128].flatMap((y, reihe) => Array.from({ length: 11 }, (_, i) => kreis(i * 40 + (reihe % 2) * 20, y, 13, { f: z.zahl() > 0.72 ? 'akzent' : 'thema' }))),
    kasten(-10, 168, 420, 150, 0, { f: 'thema' }), pfad('M-10 196h420', { l: 'hell', 'stroke-width': 5 }),
    kreis(200, 208, 74, { f: 'hell' }), pfad('M200 180l27 20-10 32h-34l-10-32z', { f: 'akzent' }),
    pfad('M200 180v-44M227 200l42-14M217 232l26 36M183 232l-26 36M173 200l-42-14', { l: 'akzent', 'stroke-width': 7 }),
  ],

  // Ein Schlauch, der gegen die Flammen spritzt.
  schlauch: () => [
    kreis(290, 176, 100, { f: 'thema' }),
    pfad('M292 74c42 46 68 78 58 128-8 38-32 54-60 54s-54-18-58-52c-4-30 14-44 22-68 10 10 14 18 16 28 16-24 26-54 22-90z', { f: 'akzent' }),
    pfad('M292 166c18 22 28 38 22 60-4 14-12 20-24 20s-22-8-22-22c0-20 18-30 24-58z', { f: 'hell' }),
    pfad('M130 176c40-38 78-42 112-16M132 186c38-18 66-16 94 6', { l: 'hell', 'stroke-width': 8 }),
    pfad('M118 190C70 214 40 222 46 250s96-4 128 12-20 38-184 34', { l: 'akzent', 'stroke-width': 17 }), pfad('M110 196l24-16', { l: 'hell', 'stroke-width': 24, 'stroke-linecap': 'butt' }),
  ],

  // Eine Mango unter Glas, wie ein Heiligtum.
  mango: () => [
    ...Array.from({ length: 13 }, (_, i) => pfad('M200 160L190-60h20z', { f: 'thema', transform: `rotate(${i * 27.7} 200 160)` })),
    pfad('M168 214c-46-8-52-66-12-92 36-24 92-14 100 28 8 40-34 72-88 64z', { f: 'akzent' }), pfad('M170 138c-16 10-22 24-18 40', { l: 'hell', 'stroke-width': 8 }),
    pfad('M224 118c2-22 20-34 44-30-4 22-20 34-44 30z', { f: 'hell' }),
    pfad('M112 232V134a88 88 0 0 1 176 0v98', { l: 'hell', 'stroke-width': 7 }), kreis(200, 38, 9, { f: 'hell' }),
    kasten(92, 230, 216, 22, 4, { f: 'hell' }), kasten(116, 252, 168, 80, 0, { f: 'akzent' }),
  ],

  // Ein Hund, der geduldig wartet.
  hund: () => [
    kasten(92, 28, 216, 246, 6, { f: 'thema' }), kasten(92, 28, 216, 246, 6, { l: 'akzent', 'stroke-width': 13 }),
    pfad('M258 258c34-6 44-30 36-52', { l: 'hell', 'stroke-width': 15 }),
    pfad('M138 300c-2-66 18-118 62-118s66 52 62 118z', { f: 'hell' }),
    pfad('M150 104c0-32 22-48 50-48s50 16 50 48c0 20-8 30-16 42-4 30-14 48-34 48s-30-18-34-48c-8-12-16-22-16-42z', { f: 'hell' }),
    pfad('M156 70c-28 0-40 36-30 72 4 14 20 14 24 0 4-20 2-50 6-72zM244 70c28 0 40 36 30 72-4 14-20 14-24 0-4-20-2-50-6-72z', { f: 'akzent' }),
    kreis(181, 110, 6, { f: 'tief' }), kreis(219, 110, 6, { f: 'tief' }), form('ellipse', { cx: 200, cy: 150, rx: 15, ry: 11, f: 'tief' }), pfad('M200 160v12', { l: 'tief', 'stroke-width': 5 }),
    form('ellipse', { cx: 224, cy: 238, rx: 17, ry: 23, f: 'akzent' }), pfad('M184 300v-36M216 300v-28', { l: 'tief', 'stroke-width': 5 }), kasten(-10, 298, 420, 40, 0, { f: 'akzent' }),
  ],

  // Ein Kopf, in dem die Wolken ziehen.
  wolke: () => [
    pfad('M140 330v-54c-46-26-66-68-60-112C88 104 138 66 198 68c66 2 112 46 114 104l26 46c4 8 0 14-8 16l-18 4v34c0 14-10 22-24 20l-34-4v42z', { f: 'thema' }),
    pfad('M138 196c-28 0-32-38-6-42 2-34 46-42 60-14 26-12 50 12 38 34 18 2 18 22-2 22z', { f: 'hell' }),
    kreis(222, 118, 19, { f: 'akzent' }), pfad('M322 76l12-8 12 8M350 112l10-7 10 7M296 44l10-7 10 7', { l: 'hell', 'stroke-width': 5 }),
    ...[[56, 74], [40, 210], [370, 180]].map(([x, y]) => kreis(x, y, 5, { f: 'akzent' })),
  ],

  // Zwei Klammern, dazwischen ein kleiner Mond.
  klammer: () => [
    kreis(200, 160, 132, { f: 'thema' }),
    pfad('M136 50c-66 62-66 158 0 220', { l: 'akzent', 'stroke-width': 25 }), pfad('M264 50c66 62 66 158 0 220', { l: 'akzent', 'stroke-width': 25 }),
    pfad('M218 112a50 50 0 1 0 18 82 42 42 0 1 1-18-82z', { f: 'hell' }),
    ...[[226, 138, 5], [176, 96, 4], [246, 222, 4]].map(([x, y, r]) => kreis(x, y, r, { f: 'hell' })),
  ],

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

export const MOTIVNAMEN = Object.keys(MOTIVE).filter((name) => !['feierabend', 'frage', 'ordnung', 'lampe'].includes(name));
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
