// Zuordnung von Themen zu Farben.
import { STANDARDTHEMA, THEMEN } from './konfiguration.js';

export function themaVon(name) {
  // Object.hasOwn schützt vor Themennamen wie "constructor", die jedes Objekt kennt.
  return Object.hasOwn(THEMEN, name) ? THEMEN[name] : STANDARDTHEMA;
}

// Gibt einem Element seine Themenfarben. Das CSS liest sie als var(--thema), var(--akzent) …
// variante wählt einen der dunklen Töne, damit nicht alle Karten eines Themas gleich aussehen.
export function faerbe(element, name, variante = 0) {
  const thema = themaVon(name);
  element.classList.add('hat-thema');
  element.style.setProperty('--thema', thema.farbe);
  element.style.setProperty('--tief', thema.tief[variante % thema.tief.length]);
  element.style.setProperty('--akzent', thema.akzent);
  element.style.setProperty('--hell', thema.hell);
}
