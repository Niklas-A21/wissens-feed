// Deine Zeit in der App als Sanduhr. Jede Schicht ist eine Tätigkeit, ihre Höhe ist ihr Anteil.
// Antippen dreht die Uhr um und wechselt den Zeitraum.
import { bewege, bewegt, svg } from './bewegung.js';
import { baue } from './dom.js';
import { zeitstand } from './zeitmessung.js';

const SCHICHTEN = { lesen: ['Lesen', '#2a78c8'], entdecken: ['Entdecken', '#d9730d'], spielen: ['Spielen', '#a32a68'], stoebern: ['Stöbern', '#5f8f24'] };
const ZEITRAEUME = { 'Letzte 7 Tage': 7, Insgesamt: Infinity };
// Unten ist das Glas ein gerader Zylinder. So stimmen die Höhen mit den Anteilen überein.
const BODEN = 262;
const DECKEL = 158; // So hoch reicht der Sand höchstens.
const GLAS = 'M28 14H132V62C132 104 86 112 86 138C86 164 132 158 132 180V262H28V180C28 158 74 164 74 138C74 112 28 104 28 62z';
let laufnummer = 0;

export function dauer(sekunden) {
  const minuten = Math.round(sekunden / 60);
  if (sekunden > 0 && minuten === 0) return 'unter 1 Min';
  return minuten < 60 ? `${minuten} Min` : `${Math.floor(minuten / 60)} Std ${minuten % 60 > 0 ? `${minuten % 60} Min` : ''}`.trim();
}

export function baueSanduhr() {
  const nr = ++laufnummer;
  let zeitraum = Object.keys(ZEITRAEUME)[0];
  let stand = zeitstand(ZEITRAEUME[zeitraum]);
  let fuellung = 0; // 0 = leer, 1 = alles ist durchgerieselt
  const schichten = Object.fromEntries(Object.entries(SCHICHTEN).map(([was, [, farbe]]) => [was, svg('path', { fill: farbe })]));
  const strahl = svg('path', { class: 'sandstrahl' });
  const koerner = Array.from({ length: 9 }, (_, i) => ({ punkt: svg('circle', { r: 1.5, class: 'sandkorn' }), phase: i / 9, seite: Math.sin(i * 7.3) }));
  const oben = svg('path', { class: 'sand-oben' });
  const bild = svg('svg', { viewBox: '0 0 160 276', 'aria-hidden': 'true' },
    svg('clipPath', { id: `glas-${nr}` }, svg('path', { d: GLAS })),
    svg('path', { d: GLAS, class: 'glas-innen' }),
    svg('g', { 'clip-path': `url(#glas-${nr})` }, oben, strahl, ...Object.values(schichten), ...koerner.map(({ punkt }) => punkt)),
    svg('path', { d: GLAS, class: 'glas' }), svg('path', { d: 'M18 10H142M18 266H142', class: 'glas-halter' }));
  const knopf = baue('button', { type: 'button', class: 'sanduhr', 'aria-label': 'Sanduhr umdrehen und Zeitraum wechseln', klick: () => wechsle(Object.keys(ZEITRAEUME).find((name) => name !== zeitraum)) }, bild);
  const text = baue('div', { class: 'sanduhr-text' });
  const reiter = baue('div', { class: 'reiter', role: 'group', 'aria-label': 'Zeitraum' }, ...Object.keys(ZEITRAEUME).map((name) => baue('button', { type: 'button', klick: () => name !== zeitraum && wechsle(name) }, name)));

  function wechsle(name) {
    zeitraum = name;
    stand = zeitstand(ZEITRAEUME[name]);
    fuellung = 0;
    if (bewegt()) bild.animate([{ transform: 'rotate(-180deg)' }, { transform: 'none' }], { duration: 750, easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)' });
    schreibe();
    if (!bewegt()) for (let i = 0; i < 200; i++) male(1 / 60, i / 60);
  }

  function schreibe() {
    for (const eins of reiter.children) eins.setAttribute('aria-pressed', eins.textContent === zeitraum);
    const { sekunden, gesamt, tage } = stand;
    text.replaceChildren(
      baue('p', { class: 'sanduhr-summe' }, baue('strong', {}, dauer(gesamt)), baue('span', { class: 'leise' }, tage > 1 ? `im Schnitt ${dauer(gesamt / tage)} am Tag` : 'heute')),
      baue('ul', {}, ...Object.entries(SCHICHTEN).map(([was, [name, farbe]]) => {
        const punkt = baue('i');
        punkt.style.background = farbe;
        return baue('li', {}, punkt, baue('span', {}, name, baue('small', {}, dauer(sekunden[was]))), baue('b', {}, gesamt > 0 ? `${Math.round((sekunden[was] / gesamt) * 100)} %` : ''));
      })));
  }

  function male(schritt, zeit) {
    fuellung += (1 - fuellung) * Math.min(1, schritt * 1.5);
    let hoehe = BODEN;
    const reihe = Object.keys(SCHICHTEN);
    reihe.forEach((was, i) => {
      const anteil = stand.gesamt > 0 ? stand.sekunden[was] / stand.gesamt : 0;
      const oberkante = hoehe - anteil * (BODEN - DECKEL - 26) * fuellung;
      // Nur die oberste Schicht hat einen kleinen Hügel, dort landet der Sand.
      const oberste = anteil > 0 && reihe.slice(i + 1).every((spaeter) => stand.sekunden[spaeter] === 0);
      const huegel = oberste ? 7 + Math.sin(zeit * 3) * 0.8 : 0;
      schichten[was].setAttribute('d', anteil > 0 ? `M26 ${hoehe + 0.5}V${oberkante}Q80 ${oberkante - huegel * 2} 134 ${oberkante}V${hoehe + 0.5}z` : '');
      if (anteil > 0) hoehe = oberkante;
    });
    const rest = 1 - fuellung * 0.8; // Ein bisschen Sand bleibt oben: Es geht ja weiter.
    oben.setAttribute('d', `M26 ${116 - 62 * rest}Q80 ${124 - 62 * rest + Math.sin(zeit * 2)} 134 ${116 - 62 * rest}V140H26z`);
    strahl.setAttribute('d', `M${80 + Math.sin(zeit * 20) * 0.4} 128V${hoehe - 4}`);
    for (const { punkt, phase, seite } of koerner) {
      const t = (zeit * 1.1 + phase) % 1;
      punkt.setAttribute('cx', 80 + seite * 16 * t);
      punkt.setAttribute('cy', hoehe - 6 - Math.sin(t * Math.PI) * 11 + t * 6);
      punkt.setAttribute('opacity', 1 - t);
    }
  }

  schreibe();
  const huelle = baue('div', { class: 'sanduhr-box' }, reiter, baue('div', { class: 'sanduhr-reihe' }, knopf, text));
  bewege(bild, male);
  return huelle;
}
