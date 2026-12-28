// Ein Blatt, das von unten hereinkommt, zum Beispiel für Notizen.
import { baue, symbol } from './dom.js';

let offen = null;

// inhalt: Elemente im Blatt. beimSchliessen wird immer aufgerufen, egal wie es zugeht.
// Gibt eine Funktion zum Schließen zurück.
export function oeffneBlatt({ titel, text, inhalt = [], beimSchliessen }) {
  offen?.();
  const vorher = document.activeElement;
  const blatt = baue('div', { class: 'blatt', role: 'dialog', 'aria-modal': 'true', 'aria-label': titel, tabindex: '-1' },
    baue('header', { class: 'blatt-kopf' },
      baue('h2', {}, titel),
      baue('button', { type: 'button', class: 'nur-symbol', 'aria-label': 'Schließen', klick: () => schliesse() }, symbol('zu'))),
    text && baue('p', { class: 'leise' }, text),
    ...inhalt);
  const grund = baue('div', { class: 'blatt-grund' }, blatt);
  grund.addEventListener('click', (ereignis) => ereignis.target === grund && schliesse());
  grund.addEventListener('keydown', (ereignis) => {
    if (ereignis.key !== 'Escape') return;
    ereignis.stopPropagation();
    schliesse();
  });

  const dahinter = [...document.body.children].filter((element) => !element.inert && element.id !== 'meldung');
  dahinter.forEach((element) => (element.inert = true));
  document.body.append(grund);
  blatt.focus({ preventScroll: true });

  function schliesse() {
    if (offen !== schliesse) return;
    offen = null;
    dahinter.forEach((element) => (element.inert = false));
    grund.classList.add('geht');
    setTimeout(() => grund.remove(), 250);
    vorher?.focus?.({ preventScroll: true });
    beimSchliessen?.();
  }
  offen = schliesse;
  return schliesse;
}

// Die iPhone-Tastatur verdeckt sonst den unteren Teil des Blatts.
visualViewport?.addEventListener('resize', () => {
  const verdeckt = Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop);
  document.documentElement.style.setProperty('--tastatur', `${verdeckt}px`);
});
