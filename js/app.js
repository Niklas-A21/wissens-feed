// Startpunkt der App: ruft die einzelnen Module auf.
import { starteFeed } from './feed.js';
import { alleKarten, ladeKartenVonDerSeite } from './karten.js';
import { zeigeKartenstand } from './mehr.js';
import { starteNavigation, zeigeBereich } from './navigation.js';
import { ladeNutzerdaten } from './nutzerdaten.js';
import { bitteUmDauerhaftenSpeicher } from './speicher.js';
import { zeigeThemenliste } from './themen.js';

starteNavigation();
zeigeThemenliste(document.querySelector('#themenliste'));
zeigeBereich('entdecken');

try {
  bitteUmDauerhaftenSpeicher();
  await ladeNutzerdaten();
  const neueKarten = ladeKartenVonDerSeite();
  // Sind schon Karten gespeichert, geht es sofort los. Neue kommen dann in die nächste Runde.
  if ((await alleKarten()).length === 0) await neueKarten;
  await starteFeed();
  zeigeKartenstand(await alleKarten(), await neueKarten);
} catch (fehler) {
  console.error(fehler);
  zeigeKartenstand([], ['Der Speicher auf diesem Gerät ist gerade nicht verfügbar.']);
}
