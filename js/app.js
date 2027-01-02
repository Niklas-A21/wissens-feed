// Startpunkt der App: ruft die einzelnen Module auf.
import { ladeEinstellungen } from './einstellungen.js';
import { ladeFakten } from './fakten.js';
import { starteFeed, uebernimmNeueKarten } from './feed.js';
import { alleKarten, ladeKartenVonDerSeite } from './karten.js';
import { oeffneLeseansicht } from './leseansicht.js';
import { zuletztOffene } from './leseort.js';
import { ladeMarkierungen } from './markierungen.js';
import { starteMehr, zeigeLadeprobleme } from './mehr.js';
import { starteNavigation, zeigeBereich } from './navigation.js';
import { ladeNutzerdaten } from './nutzerdaten.js';
import { starteOfflineBetrieb } from './offline.js';
import { frageNachOffenemOriginal } from './original.js';
import { beiRueckkehr } from './rueckkehr.js';
import { bitteUmDauerhaftenSpeicher } from './speicher.js';
import { ladeSpiele } from './spiel.js';
import { ladeRaetsel } from './raetsel.js';
import { starteSpielen } from './spielen.js';
import { ladeStaffeln } from './staffeln.js';
import { starteUebertragung } from './uebertragung.js';
import { ladeWiederholungen } from './wiederholungen.js';
import { starteWissen } from './wissen.js';
import { ladeWoerter } from './woerter.js';
import { ladeWuensche } from './wuensche.js';
import { ladeZeiten, starteZeitmessung } from './zeitmessung.js';
import { ladeZeitpunkte } from './zeitpunkte.js';

starteOfflineBetrieb();
starteNavigation();
starteWissen();
starteSpielen();
starteMehr();
zeigeBereich('entdecken');

try {
  bitteUmDauerhaftenSpeicher();
  await Promise.all([ladeEinstellungen(), ladeNutzerdaten(), ladeFakten(), ladeMarkierungen(), ladeWiederholungen(), ladeWuensche(), ladeWoerter(), ladeZeitpunkte(), ladeRaetsel(), ladeSpiele(), ladeZeiten(), ladeStaffeln()]);
  starteZeitmessung();
  const neueKarten = ladeKartenVonDerSeite();
  // Sind schon Karten gespeichert, geht es sofort los. Neue kommen dann in die nächste Runde.
  if ((await alleKarten()).length === 0) await neueKarten;
  await starteFeed();
  const angefangen = zuletztOffene(await alleKarten());
  if (angefangen) oeffneLeseansicht(angefangen);
  frageNachOffenemOriginal(await alleKarten());
  const nimmAuf = async (probleme) => {
    zeigeLadeprobleme(probleme);
    await uebernimmNeueKarten();
  };
  await nimmAuf(await neueKarten);
  // Wird die App tagelang nicht geschlossen, kämen neue Karten sonst nie an.
  beiRueckkehr(() => ladeKartenVonDerSeite().then(nimmAuf).catch((fehler) => console.error(fehler)));
  starteUebertragung(); // Erst jetzt ist klar, welche Wünsche schon eine Karte haben.
} catch (fehler) {
  console.error(fehler);
  zeigeLadeprobleme(['Der Speicher auf diesem Gerät ist gerade nicht verfügbar.']);
}
