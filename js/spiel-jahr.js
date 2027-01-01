// „Welches Jahr?“: ein Ereignis oder ein Mensch, du stellst das Jahr ein. Je näher, desto mehr Punkte.
import { baue } from './dom.js';
import { merkeErgebnis, reihe } from './spielplan.js';
import { baueMerkzeile, baueRegler, baueStrecke, baueZeitplakat, zaehleHin } from './spielteile.js';
import { alleZeitpunkte, epocheVon, holeZeitpunkt, jahrBei, jahrText, nachbarnVon, schrittBei, stelleVon } from './zeitpunkte.js';
import { baueWunschknopf } from './wuensche.js';

// Je länger etwas her ist, desto weiter darfst du danebenliegen: 1000 Punkte fürs genaue Jahr.
export const punkteFuer = (geschaetzt, jahr) => Math.round(1000 * Math.exp(-Math.abs(geschaetzt - jahr) / (0.2 * Math.max(40, 2030 - jahr))));
// So viele Jahre Abstand sind im Endlos-Modus erlaubt.
export const spielraum = (jahr) => Math.max(10, Math.round((0.1 * (2030 - jahr)) / 5) * 5);

const frageWort = ({ kind }) => (kind === 'person' ? 'Wann geboren?' : 'Wann war das?');

export const jahrspiel = {
  name: 'Welches Jahr?',
  thema: 'Psychologie',
  motiv: 'sanduhr',
  text: 'Stell das Jahr ein. Je näher du dran bist, desto mehr Punkte.',
  kann: () => alleZeitpunkte().length >= 20,
  gibtEs: ({ id }) => Boolean(holeZeitpunkt(id)),

  baueRunde(nr, runden) {
    // Was in einer Auflösung schon als Nachbar zu sehen war, wäre danach zu leicht.
    const gesehen = new Set([...runden.map(({ id }) => id), ...runden.slice(-4).flatMap(({ id }) => nachbarnVon(holeZeitpunkt(id)).map((eintrag) => eintrag?.id))]);
    const naechster = reihe(alleZeitpunkte().filter(({ id, circa }) => !circa && !gesehen.has(id)), nr % 2 ? 0 : 1)[0];
    return naechster ? { id: naechster.id } : null;
  },

  frage(runde, loese) {
    const zeitpunkt = holeZeitpunkt(runde.id);
    const regler = baueRegler({
      start: 1700, wertBei: jahrBei, stelleVon, schiebe: (jahr, richtung) => Math.min(2030, Math.max(-3000, jahr + richtung * schrittBei(jahr))),
      schreibe: schreibeJahr, text: jahrText, name: 'Jahr', oben: epocheVon, marken: [-3000, 0, 1000, 1500, 1800, 1900, 2000].map((jahr) => [stelleVon(jahr), String(jahr).replace('-', '−')]), weniger: 'Früher', mehr: 'Später',
    });
    return {
      inhalt: [
        baueZeitplakat(zeitpunkt, baue('p', { class: 'plakat-frage' }, frageWort(zeitpunkt))),
        regler.element],
      knopf: baue('button', { type: 'button', class: 'spielknopf', klick: () => loese(regler.wert()) }, 'Festlegen'),
    };
  },

  bewerte({ id, antwort }) {
    const { year } = holeZeitpunkt(id);
    const punkte = punkteFuer(antwort, year);
    merkeErgebnis(id, punkte >= 600);
    return { punkte, richtig: Math.abs(antwort - year) <= spielraum(year) };
  },

  aufloesung({ id, antwort, punkte }, runden) {
    const zeitpunkt = holeZeitpunkt(id);
    const { year, title, text, kind } = zeitpunkt;
    const daneben = Math.abs(antwort - year);
    const gross = baue('p', { class: 'jahr-gross', 'aria-label': jahrText(year) }, ...schreibeJahr(year));
    const plakat = baueZeitplakat(zeitpunkt, gross);
    plakat.classList.add('enthuellt');
    const [davor, danach] = nachbarnVon(zeitpunkt, runden.filter((runde) => runde.antwort === undefined).map((runde) => runde.id));
    return {
      inhalt: [
        plakat,
        baue('div', { class: 'treffer' },
          baue('strong', {}, daneben === 0 ? 'Aufs Jahr genau' : `${daneben} ${daneben === 1 ? 'Jahr' : 'Jahre'} daneben`),
          baue('span', { class: 'plus' }, `+${punkte}`)),
        baueStrecke(stelleVon(antwort), stelleVon(year)),
        baue('p', { class: 'leise mittig' }, `Dein Tipp: ${jahrText(antwort)}`),
        baue('p', { class: 'erzaehltext' }, text),
        baue('ol', { class: 'anker', 'aria-label': 'Was davor und danach geschah' }, ...[davor, zeitpunkt, danach].filter(Boolean).map((eintrag) =>
          baue('li', { class: eintrag === zeitpunkt ? 'hier' : '' }, baue('b', {}, jahrText(eintrag.year)), baue('span', {}, eintrag === zeitpunkt && kind === 'person' ? `${title} wird geboren` : eintrag.title)))),
        baueWunschknopf(zeitpunkt)],
      nachher: () => zaehleHin(gross, antwort, year, (jahr) => schreibeJahr(Math.round(jahr))),
    };
  },

  lernliste: ({ id, punkte }) => [{ sass: punkte >= 600, element: baueMerkzeile(holeZeitpunkt(id)) }],
};

function schreibeJahr(jahr) {
  return jahr < 0 ? [String(-jahr), baue('small', {}, 'v. Chr.')] : [String(jahr)];
}
