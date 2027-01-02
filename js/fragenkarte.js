// Eine „Weißt du noch?“-Karte: vorne die Frage, hinten die Antwort.
import { baue, melde, symbol } from './dom.js';
import { baueDrehkarte } from './karte.js';
import { zeichneMotiv } from './motive.js';
import { baueSorte } from './sorte.js';
import { faerbe } from './themen.js';
import { beantworte, inhaltVon } from './wiederholungen.js';

// danach() wird nach der Antwort aufgerufen.
export function baueFragenkarte(wiederholung, karte, danach) {
  const { frage, zusatz, antwort, titel, sprache, thema } = inhaltVon(wiederholung, karte);
  const urteil = (gewusst, text) => baue('button', { type: 'button', class: gewusst ? 'gross voll' : 'gross', klick: () => {
    beantworte(wiederholung.id, gewusst);
    melde(gewusst ? 'Schön, sitzt.' : 'Kein Problem, die kommt nochmal vorbei.');
    danach();
  } }, text);

  const platz = baueDrehkarte({
    name: frage,
    vorne: baue('div', { class: 'seite vorne' },
      baue('div', { class: 'bild' }, zeichneMotiv('frage')),
      baue('header', { class: 'kopf' }, baueSorte('drehen', 'Weißt du noch?', thema)),
      baue('div', { class: 'karte-text', lang: sprache }, baue('h2', { class: 'frage' }, frage), zusatz && baue('p', { class: 'klappentext frage-zusatz' }, zusatz)),
      baue('footer', { class: 'fuss mittig' }, baue('button', { type: 'button', class: 'drehhinweis', 'data-drehen': '' }, symbol('drehen'), 'Tippen für die Antwort'))),
    hinten: baue('div', { class: 'seite hinten' },
      baue('div', { class: 'bild' }, zeichneMotiv('frage', 'frage', 'YMid')),
      baue('div', { class: 'karte-text', lang: sprache },
        baue('p', { class: 'herkunft' }, zusatz ?? frage),
        baue('p', { class: 'klappentext antworttext' }, antwort),
        baue('p', { class: 'herkunft' }, `Aus: ${titel}`)),
      baue('div', { class: 'wege unten' }, urteil(true, 'Wusste ich'), urteil(false, 'Zeig sie mir nochmal'))),
  });
  faerbe(platz, thema);
  return platz;
}
