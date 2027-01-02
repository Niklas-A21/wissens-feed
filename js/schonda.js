// „Dazu gibt es schon“: Karten, die zu einem Wunsch passen und schon in der App sind.
import { baue } from './dom.js';
import { alleKarten } from './karten.js';
import { oeffneKartenblatt } from './kartenliste.js';
import { datenZu, istEigen, istGelesen } from './nutzerdaten.js';
import { passendeKarten } from './passende.js';
import { baueZeile } from './zeile.js';

const standVon = (daten) => (istEigen(daten) ? 'Von dir eingetragen' : istGelesen(daten) ? 'Schon gelesen' : 'Noch nicht gelesen');

// Ein Kasten, der leer bleibt, solange nichts passt. zeige(wunsch) füllt ihn und gibt
// die Karten zurück, zeige(null) leert ihn.
export function baueSchonda() {
  const kasten = baue('div', { class: 'schonda', 'aria-live': 'polite' });
  let zuletzt = 0;
  async function zeige(wunsch) {
    const nummer = ++zuletzt;
    const passende = wunsch?.titel || wunsch?.link ? passendeKarten(wunsch, await alleKarten()) : [];
    if (nummer !== zuletzt) return passende; // Inzwischen wurde weitergetippt.
    kasten.replaceChildren(...(passende.length > 0 ? [baue('p', {}, 'Dazu gibt es schon:')] : []),
      ...passende.map((karte) => baueZeile(karte, [standVon(datenZu(karte.id))], () => oeffneKartenblatt(karte))));
    return passende;
  }
  return { kasten, zeige: (wunsch) => zeige(wunsch).catch((fehler) => {
    console.error(fehler);
    return [];
  }) };
}
