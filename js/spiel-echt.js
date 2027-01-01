// „Echt oder erfunden?“: eine verblüffende Behauptung, und du entscheidest, ob sie stimmt.
// Hängen bleiben soll immer, was wirklich stimmt. Deshalb steht in der Auflösung die Wahrheit ganz groß.
import { baue } from './dom.js';
import { motivFuer, varianteVon } from './motive.js';
import { alleRaetsel, holeRaetsel } from './raetsel.js';
import { merkeErgebnis, reihe } from './spielplan.js';
import { baueQuellenzeile, baueRaetselzeile } from './spielteile.js';
import { faerbe } from './themen.js';

const wort = (echt) => (echt ? 'Echt' : 'Erfunden');

function bauePlakat(eintrag, klasse, ...inhalt) {
  const plakat = baue('article', { class: `plakat ${klasse}` }, baue('div', { class: 'bild' }, motivFuer(eintrag, 'YMid')), baue('div', { class: 'plakat-text' }, ...inhalt));
  faerbe(plakat, eintrag.topic, varianteVon(eintrag.id));
  return plakat;
}

export const echtspiel = {
  name: 'Echt oder erfunden?',
  thema: 'Alltag',
  motiv: 'auge',
  text: 'Klingt verrückt. Aber stimmt es auch?',
  runden: 8,
  kann: () => alleRaetsel('behauptung').length >= 16,
  gibtEs: ({ id }) => Boolean(holeRaetsel(id)),

  baueRunde(nr, runden) {
    const benutzt = new Set(runden.map(({ id }) => id));
    const offene = reihe(alleRaetsel('behauptung').filter(({ id }) => !benutzt.has(id)), nr % 2 ? 0 : 1);
    // Der Zufall entscheidet. Nur dreimal dasselbe hintereinander gibt es nicht.
    const letzte = runden.slice(-2).map(({ id }) => holeRaetsel(id)?.real);
    const gesucht = letzte.length === 2 && letzte[0] === letzte[1] ? !letzte[0] : Math.random() < 0.5;
    const naechste = offene.find(({ real }) => real === gesucht) ?? offene[0];
    return naechste ? { id: naechste.id } : null;
  },

  frage({ id }, loese) {
    const eintrag = holeRaetsel(id);
    return {
      inhalt: [bauePlakat(eintrag, 'behauptung', baue('p', { class: 'quizthema' }, eintrag.topic), baue('h1', {}, eintrag.claim))],
      knopf: [false, true].map((echt) => baue('button', { type: 'button', class: 'spielknopf urteilsknopf', klick: () => loese(echt) }, wort(echt))),
    };
  },

  bewerte({ id, antwort }) {
    const richtig = antwort === holeRaetsel(id).real;
    merkeErgebnis(id, richtig);
    return { punkte: richtig ? 1000 : 0, richtig };
  },

  aufloesung({ id, punkte, richtig }) {
    const eintrag = holeRaetsel(id);
    const { real, claim, truth, text } = eintrag;
    return {
      inhalt: [
        bauePlakat(eintrag, `behauptung gestempelt${real ? ' echt' : ''}`,
          baue('p', { class: 'siegel' }, wort(real)),
          !real && baue('p', { class: 'irrtum' }, baue('s', {}, claim)),
          baue('h1', {}, real ? claim : truth)),
        baue('div', { class: 'treffer' }, baue('strong', {}, richtig ? 'Richtig erkannt' : 'Reingefallen'), baue('span', { class: 'plus' }, `+${punkte}`)),
        baue('p', { class: 'erzaehltext' }, text),
        baueQuellenzeile(eintrag)],
    };
  },

  lernliste({ id, richtig }) {
    const eintrag = holeRaetsel(id);
    return [{ sass: richtig, element: baueRaetselzeile(eintrag, wort(eintrag.real), eintrag.real ? eintrag.claim : eintrag.truth) }];
  },
};
