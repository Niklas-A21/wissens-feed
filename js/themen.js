// Zuordnung von Themen zu Farben.
import { THEMENFARBEN, STANDARDFARBE } from './konfiguration.js';

export function farbeFuer(thema) {
  // Object.hasOwn schützt vor Themennamen wie "constructor", die jedes Objekt kennt.
  return Object.hasOwn(THEMENFARBEN, thema) ? THEMENFARBEN[thema] : STANDARDFARBE;
}

// Gibt einem Element seine Themenfarbe. Das CSS liest sie als var(--thema).
export function faerbe(element, thema) {
  element.classList.add('hat-thema');
  element.style.setProperty('--thema', farbeFuer(thema));
}

export function zeigeThemenliste(liste) {
  const zeilen = Object.keys(THEMENFARBEN).map((thema) => {
    const zeile = document.createElement('li');
    zeile.textContent = thema; // textContent statt innerHTML: Inhalte sind immer nur Text.
    faerbe(zeile, thema);
    return zeile;
  });
  liste.replaceChildren(...zeilen);
}
