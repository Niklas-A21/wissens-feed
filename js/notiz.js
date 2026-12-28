// Notizen gehören immer zur Karte, egal wo sie geschrieben werden.
import { baue, melde } from './dom.js';
import { oeffneBlatt } from './blatt.js';
import { datenZu, merkeZurKarte } from './nutzerdaten.js';
import { texteVon } from './sprache.js';

// Ein Textfeld, das beim Tippen von selbst speichert. Man kann also nichts verlieren.
export function baueNotizfeld(id) {
  const feld = baue('textarea', { class: 'notizfeld', rows: '4', 'aria-label': 'Notiz', placeholder: 'Ein Gedanke, eine Frage oder eine kopierte Stelle …' });
  feld.value = datenZu(id).notiz ?? '';
  feld.addEventListener('input', () => {
    merkeZurKarte(id, { notiz: feld.value }).catch((fehler) => {
      console.error(fehler);
      melde('Die Notiz konnte nicht gespeichert werden.');
    });
  });
  return feld;
}

export function oeffneNotiz(karte, beimSchliessen) {
  const schliesse = oeffneBlatt({
    titel: 'Notiz',
    text: texteVon(karte).titel,
    inhalt: [baueNotizfeld(karte.id), baue('button', { type: 'button', class: 'gross voll', klick: () => schliesse() }, 'Fertig')],
    beimSchliessen,
  });
}
