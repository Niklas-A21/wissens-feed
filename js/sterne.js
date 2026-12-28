// Bewertung mit bis zu fünf Sternen in halben Schritten. Antippen oder darüberziehen.
import { baue, melde } from './dom.js';
import { datenZu, merkeZurKarte } from './nutzerdaten.js';

const WORTE = ['', 'Nicht meins', 'Ging so', 'Ganz gut', 'Richtig gut', 'Großartig'];
export const alsZahl = (wert) => wert.toLocaleString('de-DE', { maximumFractionDigits: 1 });

function stern() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const pfad = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  pfad.setAttribute('d', 'M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z');
  svg.append(pfad);
  return svg;
}

// Leere Sterne, darüber volle, die nur bis zur passenden Breite zu sehen sind.
function reihe(wert) {
  const voll = baue('span', { class: 'sterne-voll' }, ...Array.from({ length: 5 }, stern));
  voll.style.width = `${wert * 20}%`;
  return [baue('span', { class: 'sterne-leer' }, ...Array.from({ length: 5 }, stern)), voll];
}

// Nur zum Anschauen, zum Beispiel in Listen.
export function zeigeSterne(wert) {
  return baue('span', { class: 'sterne klein-sterne', role: 'img', 'aria-label': `${alsZahl(wert)} von 5 Sternen` }, ...reihe(wert));
}

// Zum Bewerten. Hält sich selbst aktuell, falls dieselbe Karte an zwei Stellen offen ist.
// danach(wert) wird nach jeder Änderung aufgerufen, 0 heißt: zurückgenommen.
export function baueBewertung(id, danach = () => {}) {
  const [leer, voll] = reihe(0);
  const wort = baue('span', { class: 'sterne-wort' });
  const regler = baue('div', {
    class: 'sterne', role: 'slider', tabindex: '0', 'aria-label': 'Deine Bewertung', 'aria-valuemin': '0', 'aria-valuemax': '5',
  }, leer, voll);
  const huelle = baue('div', { class: 'bewertung', 'data-sterne': id }, regler, wort);

  const zeige = (wert = datenZu(id).sterne ?? 0) => {
    voll.style.width = `${wert * 20}%`;
    wort.textContent = wert ? `${alsZahl(wert)} · ${WORTE[Math.ceil(wert)]}` : 'Tippen oder ziehen, halbe Sterne gehen auch';
    regler.setAttribute('aria-valuenow', wert);
    regler.setAttribute('aria-valuetext', wert ? `${alsZahl(wert)} Sterne, ${WORTE[Math.ceil(wert)]}` : 'Noch keine Bewertung');
  };
  huelle.zeige = () => zeige();
  zeige();

  const setze = (wert) => {
    merkeZurKarte(id, { sterne: wert || null, sterneAm: wert ? Date.now() : null }).catch((fehler) => {
      console.error(fehler);
      melde('Die Bewertung konnte nicht gespeichert werden.');
    });
    danach(wert);
    document.dispatchEvent(new CustomEvent('kartenstand', { detail: id }));
  };

  const wertBei = (x) => {
    const { left, width } = regler.getBoundingClientRect();
    return Math.min(10, Math.max(1, Math.ceil(((x - left) / width) * 10))) / 2;
  };
  let start = null;
  regler.addEventListener('pointerdown', (ereignis) => {
    start = ereignis.clientX;
    regler.setPointerCapture(ereignis.pointerId);
    zeige(wertBei(start));
  });
  regler.addEventListener('pointermove', (ereignis) => start !== null && zeige(wertBei(ereignis.clientX)));
  regler.addEventListener('pointerup', (ereignis) => {
    if (start === null) return;
    const getippt = Math.abs(ereignis.clientX - start) < 6;
    start = null;
    const wert = wertBei(ereignis.clientX);
    // Nochmal auf denselben Stern tippen nimmt die Bewertung zurück.
    setze(getippt && wert === datenZu(id).sterne ? 0 : wert);
  });
  regler.addEventListener('pointercancel', () => {
    start = null;
    zeige();
  });
  regler.addEventListener('keydown', ({ key }) => {
    const schritt = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5 }[key];
    if (schritt) setze(Math.min(5, Math.max(0, (datenZu(id).sterne ?? 0) + schritt)));
  });
  return huelle;
}

document.addEventListener('kartenstand', ({ detail: id }) => {
  for (const element of document.querySelectorAll('[data-sterne]')) if (element.dataset.sterne === id) element.zeige();
});
