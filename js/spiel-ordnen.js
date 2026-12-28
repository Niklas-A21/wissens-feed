// „Der Reihe nach“: Karten von früh nach spät sortieren, durch Ziehen oder Antippen.
import { baue, symbol } from './dom.js';
import { SPIEL } from './konfiguration.js';
import { motivFuer, varianteVon } from './motive.js';
import { macheSortierbar } from './sortieren.js';
import { merkeErgebnis, mische, reihe } from './spielplan.js';
import { baueMerkzeile, bewegt, oeffneZeitblatt } from './spielteile.js';
import { faerbe } from './themen.js';
import { alleZeitpunkte, holeZeitpunkt, jahrText, richtigeReihenfolge } from './zeitpunkte.js';

// Es wird von Runde zu Runde kniffliger: erst alle Zeiten, dann nur noch die jüngeren, die dichter liegen.
const STUFEN = [{ ab: -3000, abstand: 0.15 }, { ab: -3000, abstand: 0.08 }, { ab: 1400, abstand: 0.06 }, { ab: 1700, abstand: 0.05 }, { ab: 1800, abstand: 0.04 }];
const ENDLOS_KARTEN = [3, 3, 4, 4, 5]; // danach bleibt es bei der letzten Zahl

// Wie viele Paare stehen richtig herum? 1 = alle, 0 = genau verkehrt herum.
export function anteilRichtig(gewaehlt, richtig) {
  let paare = 0;
  let gut = 0;
  for (let i = 0; i < gewaehlt.length; i++) {
    for (let j = i + 1; j < gewaehlt.length; j++) {
      paare++;
      if (richtig.indexOf(gewaehlt[i]) < richtig.indexOf(gewaehlt[j])) gut++;
    }
  }
  return gut / paare;
}

export function waehleKarten(kandidaten, anzahl, { ab, abstand }) {
  // Liegen Jahre dicht beieinander, wäre es geraten. Je länger her, desto größer muss der Abstand sein.
  for (const strenge of [abstand, abstand / 2, 0]) {
    const passt = (a, b) => Math.abs(a - b) >= Math.max(4, strenge * (2030 - Math.min(a, b)));
    for (const seit of [ab, -3000]) {
      const karten = [];
      for (const eintrag of kandidaten) {
        if (karten.length < anzahl && eintrag.year >= seit && karten.every(({ year }) => passt(year, eintrag.year))) karten.push(eintrag);
      }
      if (karten.length === anzahl) return karten;
    }
  }
  return null;
}

export const ordnungsspiel = {
  name: 'Der Reihe nach',
  thema: 'Sprache',
  motiv: 'ordnung',
  text: 'Was war zuerst? Zieh die Karten in die richtige Reihenfolge.',
  endlosText: 'Läuft, bis eine Reihe nicht stimmt.',
  kann: () => alleZeitpunkte().length >= SPIEL.ordnen * SPIEL.runden,
  gibtEs: ({ ids }) => ids.every(holeZeitpunkt),

  baueRunde(nr, runden, tag) {
    const benutzt = new Set(runden.flatMap(({ ids }) => ids));
    const anzahl = tag ? SPIEL.ordnen : ENDLOS_KARTEN[Math.min(nr, ENDLOS_KARTEN.length - 1)];
    const frei = alleZeitpunkte().filter(({ id }) => !benutzt.has(id));
    const karten = waehleKarten(reihe(frei, Math.ceil(anzahl / 2)), anzahl, STUFEN[nr % STUFEN.length]);
    if (!karten) return null;
    const richtig = richtigeReihenfolge(karten.map(({ id }) => id));
    let ids = mische(richtig);
    while (ids.every((id, i) => id === richtig[i])) ids = mische(richtig); // Nicht schon fertig sortiert anbieten.
    return { ids };
  },

  frage({ ids }, loese, nr) {
    const liste = baue('div', { class: 'steine' }, ...ids.map((id) => baueStein(holeZeitpunkt(id))));
    macheSortierbar(liste);
    return {
      inhalt: [
        baue('h1', { class: 'spielfrage' }, 'Was war zuerst?'),
        // Die Anleitung reicht am Anfang, danach gehört der Platz den Karten.
        nr === 0 && baue('p', { class: 'leise' }, 'Zieh die Karten. Oder tippe eine an und dann ihren neuen Platz.'),
        baue('div', { class: 'zeitachse' }, baue('span', {}, 'Früher'), liste, baue('span', {}, 'Später'))],
      knopf: baue('button', { type: 'button', class: 'spielknopf', klick: () => loese([...liste.children].map(({ dataset }) => dataset.id)) }, 'Auflösen'),
    };
  },

  bewerte({ ids, antwort }) {
    const richtig = richtigeReihenfolge(ids);
    const anteil = anteilRichtig(antwort, richtig);
    richtig.forEach((id, i) => merkeErgebnis(id, antwort[i] === id));
    return { punkte: Math.round(anteil ** 2 * 100) * 10, richtig: anteil === 1 };
  },

  aufloesung({ ids, antwort, punkte }) {
    const richtig = richtigeReihenfolge(ids);
    const versatz = (id) => antwort.indexOf(id) - richtig.indexOf(id);
    const steine = richtig.map((id) => baueLoesung(holeZeitpunkt(id), versatz(id), antwort.indexOf(id) + 1));
    const treffer = richtig.filter((id) => versatz(id) === 0).length;
    // Erzählt wird von der Karte, die am weitesten danebenlag. Die ist am spannendsten.
    const thema = holeZeitpunkt([...richtig].sort((a, b) => Math.abs(versatz(b)) - Math.abs(versatz(a)))[0]);
    return {
      inhalt: [
        baue('div', { class: 'treffer oben' }, baue('h1', { class: 'spielfrage' }, treffer === ids.length ? 'Alles richtig' : 'So war es wirklich'), baue('span', { class: 'plus' }, `+${punkte}`)),
        baue('div', { class: 'steine geloest-liste' }, ...steine),
        baue('div', { class: 'erzaehltext' }, baue('b', {}, thema.title), baue('p', {}, thema.text)),
        baue('p', { class: 'leise mittig' }, 'Tippe eine Karte an, um mehr zu erfahren.')],
      nachher: () => ordneSichtbar(steine, richtig.map(versatz)),
    };
  },

  lernliste({ ids, antwort }) {
    const richtig = richtigeReihenfolge(ids);
    return richtig.map((id, i) => ({ sass: antwort[i] === id, element: baueMerkzeile(holeZeitpunkt(id)) }));
  },
};

function steinInhalt({ title, hint, kind }) {
  return baue('span', { class: 'stein-text' }, baue('strong', {}, title), baue('small', {}, kind === 'person' ? `Geburt · ${hint}` : hint));
}

function baueStein(zeitpunkt) {
  const stein = baue('button', { type: 'button', class: 'stein', 'data-id': zeitpunkt.id },
    baue('span', { class: 'bild' }, motivFuer(zeitpunkt, 'YMid')), steinInhalt(zeitpunkt), symbol('griff'));
  faerbe(stein, zeitpunkt.topic, varianteVon(zeitpunkt.id));
  return stein;
}

// In der Auflösung steht das Jahr ganz groß vorn, denn das soll hängen bleiben.
function baueLoesung(zeitpunkt, versatz, platz) {
  const { year, circa } = zeitpunkt;
  const stein = baue('button', { type: 'button', class: `stein loesung ${versatz === 0 ? 'stimmt' : 'daneben'}`, klick: () => oeffneZeitblatt(zeitpunkt) },
    baue('span', { class: 'stein-jahr' }, circa && baue('small', {}, 'um'), baue('b', {}, String(Math.abs(year))), year < 0 && baue('small', {}, 'v. Chr.')),
    steinInhalt(zeitpunkt),
    versatz === 0 ? baue('span', { class: 'stein-urteil', 'aria-label': 'Richtig' }, symbol('haken')) : baue('span', { class: 'stein-urteil', 'aria-label': `Bei dir auf Platz ${platz}` }, baue('small', {}, 'bei dir'), baue('b', {}, String(platz))));
  stein.setAttribute('aria-label', `${jahrText(year)}: ${zeitpunkt.title}`);
  faerbe(stein, zeitpunkt.topic, varianteVon(zeitpunkt.id));
  return stein;
}

// Erst liegen die Karten so, wie du sie sortiert hast. Dann rutschen sie an ihren Platz und zeigen ihr Jahr.
function ordneSichtbar(steine, versatz) {
  if (!bewegt()) return;
  const schritt = steine.length > 1 ? steine[1].offsetTop - steine[0].offsetTop : 0;
  steine.forEach((stein, i) => {
    const von = `translateY(${versatz[i] * schritt}px)`;
    stein.animate([{ transform: von }, { transform: von, offset: 0.2 }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' });
    stein.querySelector('.stein-jahr').animate([{ opacity: 0, transform: 'scale(0.4)' }, { opacity: 1, transform: 'scale(1.12)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 500 + i * 110, fill: 'backwards' });
    stein.querySelector('.stein-urteil').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: 650 + i * 110, fill: 'backwards' });
  });
}
