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

  blaetter: (z) => [40, 120, 200, 280, 360].map((x, i) => {
    const hoch = z.zwischen(130, 230);
    return form('g', { transform: `translate(${x} 330) rotate(${z.zwischen(-14, 14)})` },
      pfad(`M0 0C${-hoch / 2.4} ${-hoch / 3} ${-hoch / 3} ${-hoch * 0.8} 0 ${-hoch}C${hoch / 3} ${-hoch * 0.8} ${hoch / 2.4} ${-hoch / 3} 0 0z`, { f: ['thema', 'hell', 'akzent', 'thema', 'hell'][i] }),
      pfad(`M0 0V${-hoch * 0.8}`, { l: 'tief', 'stroke-width': 5 }));
  }),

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
