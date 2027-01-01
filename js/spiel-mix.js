// „Spiel des Tages“: alle Spielarten bunt gemischt. Jede Runde gehört einem der anderen Spiele, hier wird nur verteilt.
import { baue } from './dom.js';
import { jahrspiel } from './spiel-jahr.js';
import { ordnungsspiel } from './spiel-ordnen.js';
import { quizspiel } from './spiel-quiz.js';
import { mische } from './spielplan.js';

// Ein neues Spiel muss nur hier und in spiel.js eingetragen werden.
const ARTEN = { jahr: jahrspiel, ordnen: ordnungsspiel, quiz: quizspiel };

// Jedes Spiel bekommt nur Runden zu sehen, die es versteht. Jahre und Reihenfolgen teilen sich die Ereignisse:
// Was in der einen Runde aufgelöst wurde, darf in der anderen nicht noch einmal drankommen.
const ereignisse = (runden) => runden.flatMap(({ spiel, id, ids, antwort }) => (spiel === 'jahr' ? [{ id, antwort }] : (ids ?? []).map((eine) => ({ id: eine, antwort }))));
const fuer = {
  jahr: ereignisse,
  ordnen: (runden) => [{ ids: ereignisse(runden).map(({ id }) => id) }],
  quiz: (runden) => runden.filter(({ spiel }) => spiel === 'quiz'),
};

export const mixspiel = {
  name: 'Spiel des Tages',
  thema: 'Wissenschaft',
  motiv: 'wuerfel',
  text: 'Alles bunt gemischt: Jahre schätzen, Reihenfolgen finden, Fragen beantworten.',
  runden: 6, // jede Spielart zweimal
  kann: () => jahrspiel.kann() && ordnungsspiel.kann(),
  gibtEs: (runde) => Boolean(ARTEN[runde.spiel]?.gibtEs(runde)),
  themaVon: ({ spiel }) => ARTEN[spiel].thema,

  baueRunde(nr, runden, tag) {
    const anzahl = (spiel) => runden.filter((runde) => runde.spiel === spiel).length;
    // Was am seltensten dran war, kommt zuerst. Nie zweimal hintereinander dasselbe, wenn es anders geht.
    const wieder = (spiel) => Number(spiel === runden.at(-1)?.spiel);
    const reihenfolge = mische(Object.keys(ARTEN).filter((spiel) => ARTEN[spiel].kann())).sort((a, b) => wieder(a) - wieder(b) || anzahl(a) - anzahl(b));
    for (const spiel of reihenfolge) {
      const runde = ARTEN[spiel].baueRunde(tag ? nr : anzahl(spiel), fuer[spiel](runden), tag);
      if (runde) return { ...runde, spiel };
    }
    return null;
  },

  // Über jeder Runde steht, welches Spiel gerade dran ist.
  frage(runde, loese) {
    const { inhalt, ...rest } = ARTEN[runde.spiel].frage(runde, loese, 0);
    return { ...rest, inhalt: [baue('p', { class: 'mix-art' }, ARTEN[runde.spiel].name), ...inhalt] };
  },

  bewerte: (runde) => ARTEN[runde.spiel].bewerte(runde),
  aufloesung: (runde, runden) => ARTEN[runde.spiel].aufloesung(runde, fuer[runde.spiel](runden)),
  lernliste: (runde) => ARTEN[runde.spiel].lernliste(runde),
};
