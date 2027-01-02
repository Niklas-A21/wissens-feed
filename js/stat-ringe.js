// Drei Ringe, die sich füllen: Wie viel von allem, was in der App steckt, kennst du schon?
import { bewegt, sobaldSichtbar, svg, zaehleHoch } from './bewegung.js';
import { baue } from './dom.js';

const BREITE = 15;

// werte: [{ name, zahl, von, farbe }], der äußerste Ring zuerst
export function baueRinge(werte) {
  const summe = werte.reduce((bisher, { zahl }) => bisher + zahl, 0);
  const boegen = werte.map(({ zahl, von, farbe }, i) => {
    const radius = 88 - i * (BREITE + 5);
    const umfang = 2 * Math.PI * radius;
    const anteil = von > 0 ? Math.min(1, zahl / von) : 0;
    const bogen = svg('circle', { r: radius, class: 'ring', stroke: farbe, 'stroke-width': BREITE, 'stroke-dasharray': `${umfang} ${umfang}`, 'stroke-dashoffset': umfang, visibility: zahl > 0 ? 'visible' : 'hidden' });
    bogen.style.transitionDelay = `${i * 140}ms`;
    return { radius, farbe, bogen, ziel: umfang * (1 - anteil) };
  });
  const bild = svg('svg', { viewBox: '-100 -100 200 200', class: 'ringe', 'aria-hidden': 'true' },
    svg('g', { transform: 'rotate(-90)' }, ...boegen.flatMap(({ radius, farbe, bogen }) => [svg('circle', { r: radius, class: 'ring-spur', stroke: farbe, 'stroke-width': BREITE }), bogen])));
  const fuelle = () => boegen.forEach(({ bogen, ziel }) => bogen.setAttribute('stroke-dashoffset', ziel));
  if (bewegt()) sobaldSichtbar(bild, () => requestAnimationFrame(fuelle));
  else fuelle();

  return baue('div', { class: 'ringe-box' },
    baue('div', { class: 'ringe-bild' }, bild, baue('p', {}, zaehleHoch(baue('strong', {}), summe), baue('span', {}, 'entdeckt'))),
    baue('ul', { class: 'ringe-liste' }, ...werte.map(({ name, zahl, von, farbe }) => {
      const punkt = baue('i');
      punkt.style.background = farbe;
      return baue('li', {}, punkt, baue('span', {}, name, baue('small', {}, `${zahl} von ${von}`)), zaehleHoch(baue('b', {}), von > 0 ? (zahl / von) * 100 : 0, prozent));
    })));
}

// Ein einziger gelesener Artikel soll nicht als 0 % dastehen.
export const prozent = (wert) => (wert > 0 && wert < 1 ? '< 1 %' : `${Math.floor(wert)} %`);
