// Untere Leiste: schaltet zwischen den vier Bereichen um.
import { faerbeStatusleiste } from './statusleiste.js';

export function starteNavigation() {
  const leiste = document.querySelector('.leiste');
  leiste.addEventListener('click', (ereignis) => {
    const knopf = ereignis.target.closest('[data-bereich]');
    if (knopf) zeigeBereich(knopf.dataset.bereich);
  });
}

export function zeigeBereich(name) {
  for (const bereich of document.querySelectorAll('.bereich')) {
    bereich.hidden = bereich.id !== `bereich-${name}`;
  }
  for (const knopf of document.querySelectorAll('.leiste [data-bereich]')) {
    if (knopf.dataset.bereich === name) knopf.setAttribute('aria-current', 'page');
    else knopf.removeAttribute('aria-current');
  }
  faerbeStatusleiste();
  document.dispatchEvent(new Event('bereichswechsel')); // Darauf reagiert zum Beispiel der Feed.
}
