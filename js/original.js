// Originalartikel öffnen, für später aufheben und nach der Rückkehr kurz nachfragen.
import { baue, melde, symbol } from './dom.js';
import { oeffneBlatt } from './blatt.js';
import { einstellungen, setze } from './einstellungen.js';
import { baueNotizfeld } from './notiz.js';
import { datenZu, merkeLesung, merkeZurKarte } from './nutzerdaten.js';
import { texteVon } from './sprache.js';
import { baueBewertung } from './sterne.js';
import { dauerText, linkAb, zeitmarke } from './video.js';
import { legeWiederholungenAn } from './wiederholungen.js';

// Alle Stellen, die „Später lesen“ zeigen, hören auf dieses Ereignis.
const meldeAenderung = (id) => document.dispatchEvent(new CustomEvent('kartenstand', { detail: id }));

export const istVideo = ({ source }) => source?.platform === 'YouTube';

// Eigene Einträge haben keinen Artikel zum Aufheben, nur einen Link zum Video oder zur Seite. Folgen einer Staffel haben mehrere Quellen.
export const hatArtikel = (karte) => Boolean(karte.source) && karte.kind !== 'wissen' && !karte.series;

export function baueQuellenlink({ source }, klasse = 'gross') {
  return baue('a', { class: klasse, href: source.url, target: '_blank', rel: 'noopener noreferrer' }, source.publication === 'YouTube' ? 'Video ansehen' : `Zu ${source.publication}`, symbol('extern'));
}

export function baueOriginalLink(karte, klasse = 'gross', inhalt = null) {
  const dauer = karte.source.minutes ? ` · ${dauerText(karte.source.minutes)}` : '';
  return baue('a', {
    class: klasse, href: karte.source.url, target: '_blank', rel: 'noopener noreferrer',
    klick: () => originalGeoeffnet(karte),
  }, ...(inhalt ?? [`${istVideo(karte) ? 'Video ansehen' : 'Originalartikel lesen'}${dauer}`, symbol(istVideo(karte) ? 'abspielen' : 'extern')]));
}

// Die besten Stellen eines Videos. Ein Tipp öffnet es genau dort, so reichen auch mal zwei Minuten.
export const baueVideostellen = ({ source }, { moments, sprache }) => baue('ul', { class: 'videostellen', lang: sprache }, ...moments.map(({ at, text }) => baue('li', {},
  baue('a', { href: linkAb(source.url, at), target: '_blank', rel: 'noopener noreferrer' }, baue('b', {}, zeitmarke(at)), baue('span', {}, text)))));

function originalGeoeffnet(karte) {
  merkeZurKarte(karte.id, { originalGeoeffnet: Date.now() });
  setze({ offenesOriginal: karte.id });
  // Das Blatt wartet schon, wenn du zurückkommst. So ist es egal, ob iOS den Artikel
  // in Safari oder in einem Fenster über der App öffnet.
  setTimeout(() => frageNachOriginal(karte), 700);
}

export function frageNachOriginal(karte) {
  const erledige = (gelesen, meldung) => () => {
    merkeZurKarte(karte.id, { spaeter: gelesen ? null : Date.now() });
    if (gelesen) {
      merkeLesung(karte.id, 'original');
      legeWiederholungenAn(karte);
    }
    meldeAenderung(karte.id);
    schliesse();
    melde(meldung);
  };
  const schliesse = oeffneBlatt({
    titel: 'Wieder da?',
    text: texteVon(karte).titel,
    inhalt: [
      baueBewertung(karte.id),
      baueNotizfeld(karte.id),
      baue('button', { type: 'button', class: 'gross voll', klick: erledige(true, 'Steht jetzt unter „Mein Wissen“.') }, istVideo(karte) ? 'Hab es gesehen' : 'Hab ihn gelesen'),
      baue('button', { type: 'button', class: 'gross', klick: erledige(false, 'Liegt unter „Gemerkt“ für dich bereit.') }, symbol('spaeter'), istVideo(karte) ? 'Später weiterschauen' : 'Später weiterlesen'),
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
export function baueSpaeterKnopf(karte, klasse, texte = { aus: istVideo(karte) ? 'Später ansehen' : 'Später lesen', an: 'Aufgehoben' }) {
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
    melde(an ? 'Liegt unter „Gemerkt“ für dich bereit.' : 'Nicht mehr aufgehoben');
  });
  return knopf;
}

document.addEventListener('kartenstand', ({ detail: id }) => {
  for (const knopf of document.querySelectorAll('[data-spaeter]')) {
    if (knopf.dataset.spaeter === id) knopf.zeige();
  }
});
