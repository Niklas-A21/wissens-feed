// Startpunkt der App: ruft die einzelnen Module auf.
import { alleKarten, ladeKartenVonDerSeite } from './karten.js';
import { zeigeKartenstand } from './mehr.js';
import { starteNavigation, zeigeBereich } from './navigation.js';
import { bitteUmDauerhaftenSpeicher } from './speicher.js';
import { faerbe, zeigeThemenliste } from './themen.js';

starteNavigation();
zeigeThemenliste(document.querySelector('#themenliste'));
faerbe(document.querySelector('.platzhalter-karte'), 'Psychologie');
zeigeBereich('entdecken');

try {
  bitteUmDauerhaftenSpeicher();
  // Erst zeigen, was schon da ist, dann im Hintergrund nach neuen Karten schauen.
  zeigeKartenstand(await alleKarten(), []);
  const probleme = await ladeKartenVonDerSeite();
  zeigeKartenstand(await alleKarten(), probleme);
} catch (fehler) {
  console.error(fehler);
  zeigeKartenstand([], ['Der Speicher auf diesem Gerät ist gerade nicht verfügbar.']);
}
