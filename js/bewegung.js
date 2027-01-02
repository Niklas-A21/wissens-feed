// Helfer für bewegte Grafiken. Gerechnet wird nur, solange eine Grafik wirklich zu sehen ist.
import { bewegt } from './spielteile.js';

export { bewegt };

// Wie baue() in dom.js, nur für SVG. Texte werden auch hier immer als reiner Text eingefügt.
export function svg(name, eigenschaften = {}, ...kinder) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [schluessel, wert] of Object.entries(eigenschaften)) element.setAttribute(schluessel, wert);
  element.append(...kinder.filter((kind) => kind != null && kind !== false && kind !== ''));
  return element;
}

// Ruft beimErscheinen() einmal auf, sobald das Element ins Bild kommt.
export function sobaldSichtbar(element, beimErscheinen) {
  const wache = new IntersectionObserver((eintraege) => {
    if (!eintraege.some(({ isIntersecting }) => isIntersecting)) return;
    wache.disconnect();
    beimErscheinen();
  }, { threshold: 0.25 });
  wache.observe(element);
  return element;
}

// Ruft schritt(sekunden seit dem letzten Bild, sekunden insgesamt) für jedes Bild auf. Ist die Grafik nicht zu sehen,
// ruht sie. Wer am Gerät „Bewegung reduzieren“ eingestellt hat, sieht ein ruhiges Bild.
export function bewege(element, schritt) {
  if (!bewegt()) {
    for (let i = 0; i < 240; i++) schritt(1 / 60, i / 60); // gleich im fertigen Zustand
    return element;
  }
  let bild = null;
  let vorher = null;
  let gesamt = 0;
  const male = (jetzt) => {
    const dauer = Math.min(0.05, (jetzt - (vorher ?? jetzt)) / 1000);
    vorher = jetzt;
    gesamt += dauer;
    schritt(dauer, gesamt);
    bild = element.isConnected ? requestAnimationFrame(male) : null;
  };
  new IntersectionObserver(([{ isIntersecting }]) => {
    if (isIntersecting && bild === null) {
      vorher = null;
      bild = requestAnimationFrame(male);
    } else if (!isIntersecting && bild !== null) {
      cancelAnimationFrame(bild);
      bild = null;
    }
  }).observe(element);
  return element;
}

const sanft = (t) => 1 - (1 - t) ** 3;

// Zählt eine Zahl hoch. zeige(wert) macht daraus den Text.
export function zaehleHoch(element, ziel, zeige = (wert) => Math.round(wert).toLocaleString('de-DE'), dauer = 1100) {
  element.textContent = zeige(ziel);
  if (!bewegt() || ziel <= 0) return element;
  element.textContent = zeige(0);
  return sobaldSichtbar(element, () => {
    const start = performance.now();
    const male = (jetzt) => {
      const t = Math.min(1, Math.max(0, (jetzt - start) / dauer));
      element.textContent = zeige(ziel * sanft(t));
      if (t < 1 && element.isConnected) requestAnimationFrame(male);
      else element.textContent = zeige(ziel);
    };
    requestAnimationFrame(male);
  });
}

// Eine Wasseroberfläche in einem Kreis: Welcher Pegel füllt genau diesen Anteil der Fläche? -1 ist ganz unten, 1 ganz oben.
export function pegelFuer(anteil) {
  if (anteil <= 0) return -1;
  if (anteil >= 1) return 1;
  let [unten, oben] = [-1, 1];
  for (let i = 0; i < 20; i++) {
    const h = (unten + oben) / 2;
    const flaeche = (Math.asin(h) + h * Math.sqrt(1 - h * h)) / Math.PI + 0.5;
    if (flaeche < anteil) unten = h;
    else oben = h;
  }
  return (unten + oben) / 2;
}

// Der Umriss der Füllung als SVG-Pfad. schwung: Höhe der Wellen, neigung: wie schräg das Wasser gerade steht.
export function wellenpfad(radius, pegel, zeit, schwung = 2, neigung = 0) {
  const punkte = [];
  for (let i = 0; i <= 14; i++) {
    const x = -radius + (i / 14) * 2 * radius;
    const welle = Math.sin(x / radius * 3.2 + zeit * 2.1) * schwung + Math.sin(x / radius * 5.1 - zeit * 1.4) * schwung * 0.5;
    punkte.push(`${x.toFixed(1)} ${(-pegel * radius + (Math.abs(pegel) === 1 ? 0 : welle + neigung * x)).toFixed(1)}`);
  }
  return `M${punkte.join('L')}L${radius} ${radius + 2}L${-radius} ${radius + 2}z`;
}
