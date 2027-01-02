// „Wer war’s?“: Nach und nach kommen Hinweise. Je früher du den Menschen erkennst, desto mehr Punkte.
import { baue, symbol } from './dom.js';
import { merkeErgebnis, mische, reihe } from './spielplan.js';
import { baueMerkzeile, baueZeitplakat } from './spielteile.js';
import { baueWunschknopf } from './wuensche.js';
import { alleZeitpunkte, holeZeitpunkt, zeitText } from './zeitpunkte.js';

const NAMEN = 6; // so viele stehen zur Wahl
const planId = (id) => `wer/${id}`; // Wer jemanden erkennt, kennt deshalb noch nicht das Geburtsjahr.
const menschen = () => alleZeitpunkte().filter(({ clues }) => clues?.length > 0);
const wert = (hinweise, anzahl) => Math.round((1000 * (anzahl - hinweise + 1)) / anzahl);

// Die anderen Namen kommen aus demselben Fach, zu einer Komponistin also andere aus der Musik. Sonst verrät schon
// der erste Hinweis die Antwort. Ein Fach ist das wichtigste („Hauptfach“), weitere kann es geben. Gleich gute
// entscheidet die Zeit, in der jemand lebte, und der Zufall, damit nicht immer dieselben Namen zusammenstehen.
export function waehleAndere(person, alle = menschen()) {
  const [hauptfach, ...weitere] = person.roles ?? [];
  const ferne = (andere) => {
    const faecher = andere.roles ?? [];
    const fach = faecher[0] === hauptfach ? 0 : faecher.includes(hauptfach) ? 200 : weitere.some((eins) => faecher.includes(eins)) ? 600 : 2000;
    return fach + Math.min(400, Math.abs(andere.year - person.year)) + Math.random() * 250;
  };
  return alle.filter(({ id }) => id !== person.id).map((andere) => [ferne(andere), andere]).sort(([a], [b]) => a - b).slice(0, NAMEN - 1).map(([, andere]) => andere);
}

export const werspiel = {
  name: 'Wer war’s?',
  thema: 'Philosophie',
  motiv: 'hut',
  text: 'Vier Hinweise, vom kniffligsten zum leichtesten. Je früher du es weißt, desto besser.',
  kann: () => menschen().length >= NAMEN * 2,
  gibtEs: ({ id, wahl }) => Boolean(holeZeitpunkt(id)?.clues?.length) && wahl.every(holeZeitpunkt),

  baueRunde(nr, runden) {
    const benutzt = new Set(runden.map(({ id }) => id));
    const naechster = reihe(menschen().filter(({ id }) => !benutzt.has(id)).map((person) => ({ id: planId(person.id), person })), nr % 2 ? 0 : 1)[0];
    return naechster ? { id: naechster.person.id, wahl: mische([naechster.person, ...waehleAndere(naechster.person)]).map(({ id }) => id) } : null;
  },

  frage(runde, loese, nr) {
    const { clues } = holeZeitpunkt(runde.id);
    runde.offen ??= 1; // So viele Hinweise sind zu sehen. Steht in der Runde, damit Schließen und Öffnen nicht von vorn anfängt.
    runde.falsch ??= [];
    const liste = baue('ol', { class: 'hinweise', 'aria-live': 'polite' });
    const punkte = baue('span', { class: 'plus' });
    const mehr = baue('button', { type: 'button', class: 'spielknopf leer-knopf', klick: () => decke() }, 'Noch ein Hinweis');
    const namen = baue('div', { class: 'namen' }, ...runde.wahl.map((id) => {
      const knopf = baue('button', { type: 'button', class: 'name', klick: () => rate(id, knopf) }, holeZeitpunkt(id).title);
      knopf.disabled = runde.falsch.includes(id);
      return knopf;
    }));

    function zeige() {
      for (const text of clues.slice(liste.children.length, runde.offen)) liste.append(baue('li', {}, text));
      punkte.textContent = `Jetzt ${wert(runde.offen, clues.length)}`;
      // Der Knopf bleibt stehen, damit die Namen nicht unter dem Finger wegrutschen.
      mehr.disabled = runde.offen >= clues.length;
      if (mehr.disabled) mehr.textContent = 'Das war der letzte Hinweis';
      liste.lastElementChild.scrollIntoView({ block: 'nearest' });
    }
    function decke() {
      runde.offen++;
      zeige();
    }
    function rate(id, knopf) {
      if (id === runde.id) return loese({ hinweise: runde.offen, erkannt: true });
      runde.falsch.push(id);
      if (runde.offen >= clues.length) return loese({ hinweise: runde.offen, erkannt: false });
      knopf.disabled = true;
      decke();
    }
    zeige();
    return {
      inhalt: [
        baue('div', { class: 'treffer oben' }, baue('h1', { class: 'spielfrage' }, 'Wer spricht hier?'), punkte),
        nr === 0 && baue('p', { class: 'leise' }, 'Tippe auf einen Namen, sobald du es ahnst. Liegst du daneben, kommt der nächste Hinweis.'),
        liste],
      knopf: baue('div', { class: 'wer-fuss' }, namen, mehr),
    };
  },

  bewerte({ id, antwort: { hinweise, erkannt } }) {
    const { clues } = holeZeitpunkt(id);
    merkeErgebnis(planId(id), erkannt && hinweise < clues.length);
    return { punkte: erkannt ? wert(hinweise, clues.length) : 0, richtig: erkannt }; // Ein falscher Name kostet nur Punkte, dafür gibt es ja die Hinweise.
  },

  aufloesung({ id, antwort: { hinweise, erkannt }, punkte }) {
    const person = holeZeitpunkt(id);
    const plakat = baueZeitplakat(person, baue('p', { class: 'plakat-frage' }, zeitText(person)));
    plakat.classList.add('enthuellt', 'mensch');
    return {
      inhalt: [
        plakat,
        baue('div', { class: 'treffer' },
          baue('strong', {}, !erkannt ? 'Diesmal nicht erkannt' : hinweise === 1 ? 'Beim ersten Hinweis!' : `Nach ${hinweise} Hinweisen`), baue('span', { class: 'plus' }, `+${punkte}`)),
        baue('p', { class: 'erzaehltext' }, person.text),
        baue('ol', { class: 'hinweise alle', 'aria-label': 'Alle Hinweise' }, ...person.clues.map((text, i) =>
          baue('li', { class: erkannt && i === hinweise - 1 ? 'hier' : '' }, text, erkannt && i === hinweise - 1 && symbol('haken')))),
        baueWunschknopf(person)],
    };
  },

  lernliste: ({ id, antwort, punkte }) => [{ sass: antwort.erkannt && punkte >= 500, element: baueMerkzeile(holeZeitpunkt(id)) }],
};
