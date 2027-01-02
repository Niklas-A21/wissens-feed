// Dein Interessenprofil als lebendige Form: Je mehr dich ein Thema anzieht, desto weiter wölbt sie sich dorthin.
import { bewege, svg } from './bewegung.js';
import { baue } from './dom.js';
import { themaVon } from './themen.js';

const RADIUS = 84;
const MITTE = 22; // So weit reicht die Form auch ohne jedes Interesse.

// anteile: [[thema, prozent]]
export function baueForm(anteile) {
  const groesster = Math.max(1, ...anteile.map(([, anteil]) => anteil));
  const ecken = anteile.map(([thema, anteil], i) => ({ thema, anteil, winkel: (i / anteile.length) * 2 * Math.PI - Math.PI / 2, weite: MITTE + (anteil / groesster) * (RADIUS - MITTE), jetzt: MITTE, tempo: 0 }));
  const form = svg('path', { class: 'profilform' });
  const schatten = svg('path', { class: 'profilform-schatten' });
  const punkte = ecken.map(({ thema }) => svg('circle', { r: 5, fill: themaVon(thema).farbe, class: 'profilpunkt' }));
  const ort = (radius, winkel) => [Math.cos(winkel) * radius, Math.sin(winkel) * radius];
  const schilder = ecken.map(({ thema, anteil, winkel }) => {
    const [x, y] = ort(RADIUS + 20, winkel);
    const anker = Math.abs(x) < 12 ? 'middle' : x > 0 ? 'start' : 'end';
    return svg('text', { x: x.toFixed(1), y: (y + (Math.abs(x) < 12 ? (y > 0 ? 8 : -6) : 0)).toFixed(1), 'text-anchor': anker, class: 'profilname' }, thema,
      svg('tspan', { x: x.toFixed(1), dy: 15, class: 'profilzahl' }, `${anteil} %`));
  });
  const bild = svg('svg', { viewBox: '-195 -125 390 262', class: 'profil', role: 'img', 'aria-label': anteile.map(([thema, anteil]) => `${thema} ${anteil} Prozent`).join(', ') },
    ...[0.5, 1].map((teil) => svg('circle', { r: RADIUS * teil, class: 'profilkreis' })), schatten, form, ...punkte, ...schilder);

  const umriss = (dehnung, zeit) => {
    const orte = ecken.map(({ jetzt, winkel }, i) => ort(jetzt * dehnung + Math.sin(zeit * 1.3 + i * 1.9) * 1.8, winkel));
    const nach = (i) => orte[(i + orte.length) % orte.length];
    const zahl = (wert) => wert.toFixed(1);
    return `M${orte[0].map(zahl).join(' ')}${orte.map((_, i) => {
      const [a, b, c, d] = [nach(i - 1), nach(i), nach(i + 1), nach(i + 2)];
      return `C${zahl(b[0] + (c[0] - a[0]) / 6)} ${zahl(b[1] + (c[1] - a[1]) / 6)} ${zahl(c[0] - (d[0] - b[0]) / 6)} ${zahl(c[1] - (d[1] - b[1]) / 6)} ${zahl(c[0])} ${zahl(c[1])}`;
    }).join('')}z`;
  };
  bewege(bild, (dauer, zeit) => {
    ecken.forEach((ecke, i) => {
      ecke.tempo += ((ecke.weite - ecke.jetzt) * 42 - ecke.tempo * 6.5) * dauer; // federt ein wenig nach
      ecke.jetzt += ecke.tempo * dauer;
      const [x, y] = ort(ecke.jetzt, ecke.winkel);
      punkte[i].setAttribute('cx', x.toFixed(1));
      punkte[i].setAttribute('cy', y.toFixed(1));
    });
    form.setAttribute('d', umriss(1, zeit));
    schatten.setAttribute('d', umriss(1.12, zeit * 0.8 + 2));
  });
  // Angestupst wackelt sie.
  return baue('button', { type: 'button', class: 'profilknopf', 'aria-label': 'Interessenprofil anstupsen', klick: () => ecken.forEach((ecke) => (ecke.tempo += (Math.random() - 0.5) * 420)) }, bild);
}
