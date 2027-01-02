// Dein Sternenhimmel: Jeder gelesene Artikel ist ein Stern, jedes Thema ein Sternbild.
// Je besser deine Bewertung, desto größer der Stern. Der feine Staub dazwischen sind deine Fakten.
import { bewegt, sobaldSichtbar, svg } from './bewegung.js';
import { baue } from './dom.js';
import { texteVon } from './sprache.js';
import { alsZahl } from './sterne.js';
import { themaVon } from './themen.js';

const BREITE = 380;
const ZELLE = 124; // Höhe eines Sternbilds

// Immer dieselben Zufallszahlen für dieselbe id, damit ein Stern an seinem Platz bleibt.
function wuerfel(id) {
  let zustand = [...id].reduce((summe, zeichen) => Math.imul(summe ^ zeichen.codePointAt(0), 16777619), 2166136261);
  return () => {
    zustand = Math.imul(zustand ^ (zustand >>> 15), 2246822519) + 0x9e3779b9;
    return ((zustand ^ (zustand >>> 13)) >>> 0) / 4294967296;
  };
}

// gelesene: [{ karte, am, sterne }], der älteste zuerst. staub: so viele Fakten. oeffne(karte) bei einem Tipp auf den Titel.
export function baueHimmel(gelesene, staub, oeffne) {
  const themen = new Map();
  for (const eintrag of gelesene) themen.set(eintrag.karte.topic, [...(themen.get(eintrag.karte.topic) ?? []), eintrag]);
  const spalten = themen.size > 1 ? 2 : 1;
  const hoehe = Math.ceil(themen.size / spalten) * ZELLE + 16;
  const zettel = baue('div', { class: 'himmel-zettel' });
  const sterne = [];

  const bilder = [...themen].map(([thema, eintraege], nr) => {
    const breite = BREITE / spalten;
    // Ein einzelnes Sternbild in der letzten Reihe steht in der Mitte.
    const allein = spalten === 2 && nr === themen.size - 1 && nr % 2 === 0;
    const [links, oben] = [allein ? breite / 2 : (nr % spalten) * breite, Math.floor(nr / spalten) * ZELLE + 8];
    const orte = [];
    for (const { karte } of eintraege) {
      const zufall = wuerfel(karte.id);
      let bester = eintraege.length === 1 ? { x: links + breite / 2, y: oben + ZELLE / 2 - 14, abstand: 999 } : null; // Ein einzelner Stern steht in der Mitte.
      for (let versuch = 0; versuch < 24 && !(bester?.abstand > 34); versuch++) {
        const ort = { x: links + 24 + zufall() * (breite - 48), y: oben + 14 + zufall() * (ZELLE - 56) };
        const abstand = Math.min(999, ...orte.map((anderer) => Math.hypot(anderer.x - ort.x, anderer.y - ort.y)));
        if (!bester || abstand > bester.abstand) bester = { ...ort, abstand };
      }
      orte.push(bester);
    }
    const { akzent } = themaVon(thema);
    const linie = svg('path', { d: `M${orte.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`, class: 'sternlinie', stroke: akzent, pathLength: 1 });
    linie.style.transitionDelay = `${nr * 180}ms`;
    return svg('g', {}, linie, svg('text', { x: links + breite / 2, y: oben + ZELLE - 16, class: 'sternbildname', 'text-anchor': 'middle' }, thema),
      ...eintraege.map((eintrag, i) => {
        const groesse = 2.4 + (eintrag.sterne || 2) * 0.75;
        const { x, y } = orte[i];
        const stern = svg('g', { class: 'stern', transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` },
          svg('circle', { r: 17, fill: 'transparent' }),
          svg('circle', { r: groesse * 2.3, fill: akzent, class: 'sternschein' }),
          svg('path', { d: `M0 ${-groesse * 1.7}Q0 0 ${groesse * 1.7} 0Q0 0 0 ${groesse * 1.7}Q0 0 ${-groesse * 1.7} 0Q0 0 0 ${-groesse * 1.7}z`, fill: '#fff' }), svg('circle', { r: groesse * 0.62, fill: '#fff' }));
        stern.style.setProperty('--takt', `${(2.4 + wuerfel(`${eintrag.karte.id}takt`)() * 3).toFixed(2)}s`);
        stern.addEventListener('click', () => waehle(eintrag, stern));
        sterne.push(stern);
        return stern;
      }));
  });

  function waehle({ karte, sterne: bewertung, am }, stern) {
    sterne.forEach((eins) => eins.classList.toggle('an', eins === stern));
    const { titel, titelSprache } = texteVon(karte);
    zettel.replaceChildren(baue('button', { type: 'button', klick: () => oeffne(karte) }, baue('strong', { lang: titelSprache }, titel),
      baue('small', {}, [karte.topic, new Date(am).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }), bewertung && `${alsZahl(bewertung)} Sterne`].filter(Boolean).join(' · '))));
  }

  const zufall = wuerfel('staub');
  const bild = svg('svg', { viewBox: `0 0 ${BREITE} ${hoehe}`, role: 'img', 'aria-label': `${gelesene.length} Sterne in ${themen.size} Sternbildern` },
    ...Array.from({ length: Math.min(400, staub) }, () => svg('circle', { cx: (zufall() * BREITE).toFixed(1), cy: (zufall() * hoehe).toFixed(1), r: (0.4 + zufall() * 0.7).toFixed(2), fill: '#fff', opacity: (0.18 + zufall() * 0.4).toFixed(2) })), ...bilder);
  const himmel = baue('div', { class: 'himmel' }, bild, zettel);
  waehle(gelesene.at(-1), null); // Ganz unten steht zuerst dein neuester Stern.
  if (bewegt()) sobaldSichtbar(bild, () => himmel.classList.add('offen'));
  else himmel.classList.add('offen');
  return himmel;
}
