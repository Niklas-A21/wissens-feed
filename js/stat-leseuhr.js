// Wann du liest, als Uhr mit 24 Stunden. Jede Stunde ist ein Blütenblatt, der Zeiger steht auf jetzt.
import { bewegt, sobaldSichtbar, svg } from './bewegung.js';
import { baue } from './dom.js';

const INNEN = 50;
const LAENGE = 72;
const punkt = (radius, stunde) => {
  const winkel = ((stunde - 6) / 24) * 2 * Math.PI; // Mitternacht ist oben.
  return `${(Math.cos(winkel) * radius).toFixed(2)} ${(Math.sin(winkel) * radius).toFixed(2)}`;
};

function blatt(stunde, laenge) {
  const aussen = INNEN + laenge;
  return `M${punkt(INNEN, stunde + 0.08)}L${punkt(aussen, stunde + 0.08)}A${aussen} ${aussen} 0 0 1 ${punkt(aussen, stunde + 0.92)}L${punkt(INNEN, stunde + 0.92)}A${INNEN} ${INNEN} 0 0 0 ${punkt(INNEN, stunde + 0.08)}z`;
}

export function baueLeseuhr(lesungen) {
  const stunden = Array.from({ length: 24 }, () => 0);
  for (const { am } of lesungen) stunden[new Date(am).getHours()] += 1;
  const meiste = Math.max(...stunden);
  const beste = stunden.indexOf(meiste);
  const gross = svg('text', { class: 'uhr-gross', 'text-anchor': 'middle', y: 3 });
  const klein = svg('text', { class: 'uhr-klein', 'text-anchor': 'middle', y: 20 });
  const sage = (stunde) => {
    gross.textContent = `${stunde} Uhr`;
    klein.textContent = stunden[stunde] === 1 ? '1× gelesen' : `${stunden[stunde]}× gelesen`;
    blaetter.forEach((eins, i) => eins.classList.toggle('an', i === stunde));
  };
  const blaetter = stunden.map((anzahl, stunde) => {
    const eins = svg('path', { d: blatt(stunde, anzahl > 0 ? 8 + (anzahl / meiste) * (LAENGE - 8) : 2.5), class: anzahl > 0 ? 'uhrblatt' : 'uhrblatt leer-blatt' });
    eins.style.transitionDelay = `${stunde * 28}ms`;
    return eins;
  });
  // Die ganze Stunde ist antippbar, nicht nur das sichtbare Blatt.
  const felder = stunden.map((_, stunde) => {
    const feld = svg('path', { d: blatt(stunde, LAENGE + 20), fill: 'transparent' });
    feld.addEventListener('click', () => sage(stunde));
    return feld;
  });
  const jetzt = new Date().getHours() + new Date().getMinutes() / 60;
  const bild = svg('svg', { viewBox: '-150 -150 300 300', class: 'leseuhr', role: 'img', 'aria-label': `Am meisten liest du gegen ${beste} Uhr. ${stunden.map((anzahl, i) => anzahl > 0 && `${i} Uhr: ${anzahl}`).filter(Boolean).join(', ')}` },
    svg('path', { d: `M0 0L${punkt(INNEN + LAENGE + 4, 22)}A${INNEN + LAENGE + 4} ${INNEN + LAENGE + 4} 0 0 1 ${punkt(INNEN + LAENGE + 4, 30)}z`, class: 'uhrnacht' }),
    svg('circle', { r: INNEN + LAENGE + 4, class: 'uhrrand' }), svg('g', { class: 'uhrblaetter' }, ...blaetter), svg('circle', { r: INNEN - 2, class: 'uhrmitte' }),
    ...[0, 6, 12, 18].map((stunde) => {
      const [x, y] = punkt(138, stunde).split(' ');
      return svg('text', { x, y: Number(y) + 5, class: 'uhrzahl', 'text-anchor': 'middle' }, String(stunde));
    }),
    svg('path', { d: `M${punkt(INNEN + 1, jetzt)}L${punkt(INNEN + LAENGE + 4, jetzt)}`, class: 'uhrzeiger' }), gross, klein, ...felder);
  sage(beste);
  if (bewegt()) sobaldSichtbar(bild, () => bild.classList.add('offen'));
  else bild.classList.add('offen');
  return baue('div', { class: 'leseuhr-box' }, bild);
}
