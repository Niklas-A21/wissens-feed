// Originalartikel öffnen, für später aufheben und nach der Rückkehr kurz nachfragen.
import { baue, melde, symbol } from './dom.js';
import { oeffneBlatt } from './blatt.js';
import { einstellungen, setze } from './einstellungen.js';
import { baueNotizfeld } from './notiz.js';
import { datenZu, merkeZurKarte } from './nutzerdaten.js';
import { texteVon } from './sprache.js';
import { legeWiederholungenAn } from './wiederholungen.js';

// Alle Stellen, die „Später lesen“ zeigen, hören auf dieses Ereignis.
const meldeAenderung = (id) => document.dispatchEvent(new CustomEvent('kartenstand', { detail: id }));

export function baueOriginalLink(karte, klasse = 'gross', inhalt = null) {
  const dauer = karte.source.minutes ? ` · ${karte.source.minutes} Min` : '';
  return baue('a', {
    class: klasse, href: karte.source.url, target: '_blank', rel: 'noopener noreferrer',
    klick: () => originalGeoeffnet(karte),
  }, ...(inhalt ?? [`Originalartikel lesen${dauer}`, symbol('extern')]));
}

function originalGeoeffnet(karte) {
  merkeZurKarte(karte.id, { originalGeoeffnet: Date.now() });
  setze({ offenesOriginal: karte.id });
  // Das Blatt wartet schon, wenn du zurückkommst. So ist es egal, ob iOS den Artikel
  // in Safari oder in einem Fenster über der App öffnet.
  setTimeout(() => frageNachOriginal(karte), 700);
}

export function frageNachOriginal(karte) {
  const erledige = (neu, meldung) => () => {
    merkeZurKarte(karte.id, neu);
    if (neu.originalGelesen) legeWiederholungenAn(karte);
    meldeAenderung(karte.id);
    schliesse();
    melde(meldung);
  };
  const schliesse = oeffneBlatt({
    titel: 'Wieder da?',
    text: texteVon(karte).titel,
    inhalt: [
      baueNotizfeld(karte.id),
      baue('button', { type: 'button', class: 'gross voll', klick: erledige({ originalGelesen: Date.now(), spaeter: null }, 'Schön, dass du ihn gelesen hast.') }, 'Hab ihn gelesen'),
      baue('button', { type: 'button', class: 'gross', klick: erledige({ spaeter: Date.now() }, 'Liegt unter „Gesammelt“ für dich bereit.') }, symbol('spaeter'), 'Später weiterlesen'),
    ],
    beimSchliessen: () => setze({ offenesOriginal: null }),
  });
}

// Hat iOS die App beendet, während der Artikel offen war, fragen wir beim Start nach.
export function frageNachOffenemOriginal(karten) {
  const karte = karten.find(({ id }) => id === einstellungen.offenesOriginal);
  if (karte?.source) frageNachOriginal(karte);
}

// Knopf „Später lesen“. Er hält sich selbst aktuell, wo immer er eingebaut ist.
export function baueSpaeterKnopf(karte, klasse, texte = { aus: 'Später lesen', an: 'Aufgehoben' }) {
  const wort = baue('span', {});
  const knopf = baue('button', { type: 'button', class: klasse, 'data-spaeter': karte.id }, symbol('spaeter'), wort);
  const zeige = () => {
    const an = Boolean(datenZu(karte.id).spaeter);
    knopf.setAttribute('aria-pressed', an);
    wort.textContent = an ? texte.an : texte.aus;
  };
  knopf.zeige = zeige;
  zeige();
  knopf.addEventListener('click', () => {
    const an = !datenZu(karte.id).spaeter;
    merkeZurKarte(karte.id, { spaeter: an ? Date.now() : null });
    meldeAenderung(karte.id);
    melde(an ? 'Liegt unter „Gesammelt“ für dich bereit.' : 'Nicht mehr aufgehoben');
  });
  return knopf;
}

document.addEventListener('kartenstand', ({ detail: id }) => {
  for (const knopf of document.querySelectorAll('[data-spaeter]')) {
    if (knopf.dataset.spaeter === id) knopf.zeige();
  }
});
