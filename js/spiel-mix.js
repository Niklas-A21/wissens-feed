// „Spiel des Tages“: alle Spielarten bunt gemischt. Jede Runde gehört einem der anderen Spiele, hier wird nur verteilt.
import { baue } from './dom.js';
import { baueGelesenes, holeKarte, waehleGelesenes } from './gelesenes.js';
import { echtspiel } from './spiel-echt.js';
import { jahrspiel } from './spiel-jahr.js';
import { ordnungsspiel } from './spiel-ordnen.js';
import { werspiel } from './spiel-wer.js';
import { zahlspiel } from './spiel-zahl.js';
import { mische } from './spielplan.js';

// Ein neues Spiel muss nur hier und in spiel.js eingetragen werden.
const ARTEN = { wer: werspiel, echt: echtspiel, zahl: zahlspiel, jahr: jahrspiel, ordnen: ordnungsspiel };

// Jedes Spiel bekommt nur Runden zu sehen, die es versteht. Drei davon teilen sich Ereignisse und Menschen:
// Was in der einen Runde aufgelöst wurde, darf in der anderen nicht noch einmal drankommen.
const ereignisse = (runden) => runden.flatMap(({ spiel, id, ids, antwort }) => (['jahr', 'wer'].includes(spiel) ? [{ id, antwort }] : (ids ?? []).map((eine) => ({ id: eine, antwort }))));
const eigene = (art) => (runden) => runden.filter(({ spiel }) => spiel === art);
const fuer = {
  jahr: ereignisse,
  wer: ereignisse,
  ordnen: (runden) => [{ ids: ereignisse(runden).map(({ id }) => id) }],
  echt: eigene('echt'),
  zahl: eigene('zahl'),
};

export const mixspiel = {
  name: 'Spiel des Tages',
  thema: 'Wissenschaft',
  motiv: 'wuerfel',
  text: 'Acht Runden, bunt gemischt aus allen Spielen. Was kommt, siehst du erst, wenn es da ist.',
  runden: 8, // jede Spielart mindestens einmal
  // In der Mitte eine Verschnaufpause ohne Frage und ohne Punkte: etwas, das du schon gelesen hast.
  pause: { nach: 4, waehle: () => waehleGelesenes()?.id, seite: (id) => [baue('p', { class: 'mix-art' }, 'Kurze Pause'), baueGelesenes(holeKarte(id))] },
  kann: () => Object.values(ARTEN).filter((spiel) => spiel.kann()).length >= 2,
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
