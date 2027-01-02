// Misst, wie viel Zeit du in der App verbringst und womit. Alles bleibt auf diesem Gerät.
// Gezählt wird nur, wenn die App zu sehen ist und du sie auch benutzt. Liegt das Handy nur offen herum, zählt das nicht.
import { baueSammlung } from './sammlung.js';

// Pro Tag ein Eintrag, die id ist das Datum: { id: "2027-01-02", lesen, entdecken, spielen, stoebern } in Sekunden
const sammlung = baueSammlung('zeiten');
export const ladeZeiten = sammlung.lade;

const TAKT = 5; // Sekunden zwischen zwei Messungen
const SPEICHERN_NACH = 30; // Sekunden
const PAUSE_NACH = { lesen: 150, entdecken: 60, spielen: 90, stoebern: 60 }; // So lange ohne Tippen oder Scrollen gilt noch als benutzt.
export const TAETIGKEITEN = Object.keys(PAUSE_NACH);

const tagVon = (datum) => datum.toLocaleDateString('sv');
let puffer = {};
let zuletztBenutzt = Date.now();
let letzteMessung = Date.now();

function wasGerade() {
  if (document.querySelector('.lese:not(.geht)')) return 'lesen';
  if (document.querySelector('.spiel:not(.geht), #bereich-spielen:not([hidden])')) return 'spielen';
  return document.querySelector('#bereich-entdecken:not([hidden])') ? 'entdecken' : 'stoebern';
}

function miss() {
  const jetzt = Date.now();
  const vergangen = Math.min(2 * TAKT, (jetzt - letzteMessung) / 1000); // iOS hält Uhren im Hintergrund an.
  letzteMessung = jetzt;
  if (document.hidden) return;
  const was = wasGerade();
  if (jetzt - zuletztBenutzt > PAUSE_NACH[was] * 1000 && !window.speechSynthesis?.speaking) return;
  puffer[was] = (puffer[was] ?? 0) + vergangen;
  if (Object.values(puffer).reduce((a, b) => a + b, 0) >= SPEICHERN_NACH) sichere();
}

function sichere() {
  if (Object.keys(puffer).length === 0) return;
  const id = tagVon(new Date());
  const bisher = sammlung.hole(id) ?? {};
  const neu = Object.fromEntries(Object.entries(puffer).map(([was, sekunden]) => [was, Math.round((bisher[was] ?? 0) + sekunden)]));
  puffer = {};
  sammlung.aendere(id, neu).catch((fehler) => console.error(fehler));
}

export function starteZeitmessung() {
  for (const art of ['pointerdown', 'keydown', 'scroll']) document.addEventListener(art, () => (zuletztBenutzt = Date.now()), { capture: true, passive: true });
  setInterval(miss, TAKT * 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sichere();
    else zuletztBenutzt = letzteMessung = Date.now();
  });
  addEventListener('pagehide', sichere);
}

// Die Summen der letzten Tage, heute eingeschlossen. Ohne Angabe: seit Beginn. { sekunden: { lesen, … }, gesamt, tage, seit }
// tage: so viele Kalendertage liegen in dem Zeitraum, in dem schon gemessen wurde.
export function zeitstand(letzteTage = Infinity) {
  sichere();
  const alle = sammlung.alle().sort((a, b) => a.id.localeCompare(b.id));
  const ab = new Date();
  if (letzteTage < Infinity) ab.setDate(ab.getDate() - letzteTage + 1);
  const gueltig = letzteTage < Infinity ? alle.filter(({ id }) => id >= tagVon(ab)) : alle;
  const sekunden = Object.fromEntries(TAETIGKEITEN.map((was) => [was, gueltig.reduce((summe, tag) => summe + (tag[was] ?? 0), 0)]));
  const seit = alle[0]?.id ?? null;
  const tageSeit = seit ? Math.round((new Date(`${tagVon(new Date())}T12:00`) - new Date(`${seit}T12:00`)) / 86_400_000) + 1 : 0;
  return { sekunden, gesamt: Object.values(sekunden).reduce((a, b) => a + b, 0), tage: Math.min(letzteTage, tageSeit), seit };
}
