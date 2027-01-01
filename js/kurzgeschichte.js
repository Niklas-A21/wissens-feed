// „Kurz erzählt“: die Rückseite einer Karte als kleine Geschichte zum Durchtippen.
// Erst eine Frage, dann die Auflösung, am Ende der Satz zum Weitererzählen. Was man wissen will, bevor man es
// erfährt, bleibt leichter hängen. Mit dem letzten Blatt ist Schluss, von selbst geht nichts weiter.
import { baue, symbol } from './dom.js';
import { baueErzaehlbox } from './teilen.js';

const stand = new Map(); // id der Karte → Nummer des Blatts, damit nach dem Lesen alles noch so dasteht

export const beginneVonVorn = (id) => stand.delete(id);

export function baueKurzgeschichte(karte, texte) {
  const englisch = texte.sprache === 'en';
  const blaetter = [
    ...texte.short.map((text) => baue('p', { class: 'geschichte-blatt' }, text)),
    texte.tell && baue('div', { class: 'geschichte-blatt' }, baueErzaehlbox(texte, karte, 'h2')),
  ].filter(Boolean);
  const striche = blaetter.map(() => baue('i'));
  const zurueck = baue('button', { type: 'button', class: 'geschichte-zurueck', 'aria-label': 'Zurück', klick: () => zeige(nr - 1) });
  const vor = baue('button', { type: 'button', class: 'geschichte-vor', 'aria-label': 'Weiter', klick: () => zeige(nr + 1) });
  const weiter = baue('span', { class: 'geschichte-weiter', 'aria-hidden': 'true' }, englisch ? 'Go on' : 'Weiter', symbol('zurueck'));
  let nr = 0;

  function zeige(neu) {
    nr = Math.min(Math.max(neu, 0), blaetter.length - 1);
    stand.set(karte.id, nr);
    blaetter.forEach((blatt, i) => {
      blatt.classList.toggle('sichtbar', i === nr);
      blatt.inert = i !== nr;
    });
    striche.forEach((strich, i) => strich.classList.toggle('voll', i <= nr));
    const amEnde = nr === blaetter.length - 1;
    zurueck.hidden = nr === 0;
    vor.hidden = amEnde; // Auf dem letzten Blatt liegen Knöpfe, da soll nichts im Weg sein.
    weiter.classList.toggle('weg', amEnde);
  }

  zeige(stand.get(karte.id) ?? 0);
  // Ein Tipp zu viel am Ende soll die Karte nicht umdrehen. Dafür gibt es oben den Knopf.
  return baue('div', { class: 'geschichte', klick: (ereignis) => ereignis.stopPropagation() },
    baue('div', { class: 'geschichte-striche', 'aria-hidden': 'true' }, ...striche),
    baue('div', { class: 'geschichte-blaetter', 'aria-live': 'polite' }, ...blaetter),
    zurueck, vor, weiter);
}
