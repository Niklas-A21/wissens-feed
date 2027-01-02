// „Der Reihe nach“: Karten von früh nach spät sortieren, durch Ziehen oder Antippen.
import { baue, symbol } from './dom.js';
import { SPIEL } from './konfiguration.js';
import { motivFuer, varianteVon } from './motive.js';
import { macheSortierbar } from './sortieren.js';
import { merkeErgebnis, mische, reihe } from './spielplan.js';
import { baueMerkzeile, bewegt, oeffneZeitblatt } from './spielteile.js';
import { faerbe } from './themen.js';
import { alleZeitpunkte, holeZeitpunkt, jahrText, richtigeReihenfolge, stelleVon } from './zeitpunkte.js';

// Es wird von Runde zu Runde kniffliger: erst alle Zeiten, dann nur noch die jüngeren, die dichter liegen.
const STUFEN = [{ ab: -3000, abstand: 0.15 }, { ab: -3000, abstand: 0.08 }, { ab: 1400, abstand: 0.06 }, { ab: 1700, abstand: 0.05 }, { ab: 1800, abstand: 0.04 }];
const GENUG = 600; // Ein vertauschtes Nachbarpaar kostet im Endlos-Modus noch kein Herz.
const ENDLOS_KARTEN = [3, 3, 4, 4, 5]; // danach bleibt es bei der letzten Zahl

// Punkte von 0 bis 1000. Jedes Paar, das falsch herum liegt, kostet etwas: wenig, wenn es zeitlich nah beieinander
// war, viel, wenn Jahrhunderte dazwischenliegen. Blindes Raten bringt im Schnitt etwa 300.
const NAH = 100; // so viel zählt jedes Paar mindestens, auf der Zeitskala von 0 bis 1000
export function punkteFuer(jahre) {
  let moeglich = 0;
  let verloren = 0;
  for (let i = 0; i < jahre.length; i++) {
    for (let j = i + 1; j < jahre.length; j++) {
      const gewicht = NAH + Math.abs(stelleVon(jahre[i]) - stelleVon(jahre[j]));
      moeglich += gewicht;
      if (jahre[i] > jahre[j]) verloren += gewicht;
    }
  }
  if (verloren === 0) return 1000;
  return Math.min(900, Math.round((1 - verloren / moeglich) ** 2.5 * 100) * 10);
}

// Welche Karten lagen im Verhältnis zu den anderen richtig? Rutscht eine einzige von hinten nach vorn, verschieben
// sich alle Plätze. Falsch einsortiert ist trotzdem nur diese eine.
export function richtigEingeordnet(gewaehlt, richtig) {
  const platz = gewaehlt.map((id) => richtig.indexOf(id));
  const reihen = [];
  for (let wahl = 1; wahl < 2 ** platz.length; wahl++) {
    const eine = platz.filter((_, i) => wahl & (1 << i));
    if (eine.every((wert, i) => i === 0 || wert > eine[i - 1])) reihen.push(eine);
  }
  const laengste = Math.max(...reihen.map(({ length }) => length));
  const beste = reihen.filter(({ length }) => length === laengste);
  return new Set(richtig.filter((_, i) => beste.every((eine) => eine.includes(i))));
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
  text: 'Was war zuerst? Zieh die Karten in die richtige Reihenfolge. Knapp daneben kostet wenig, Jahrhunderte kosten viel.',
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
    const punkte = punkteFuer(antwort.map((id) => holeZeitpunkt(id).year));
    const gut = richtigEingeordnet(antwort, richtig);
    richtig.forEach((id) => merkeErgebnis(id, gut.has(id)));
    return { punkte, richtig: punkte >= GENUG };
  },

  aufloesung({ ids, antwort, punkte }) {
    const richtig = richtigeReihenfolge(ids);
    const versatz = (id) => antwort.indexOf(id) - richtig.indexOf(id);
    const gut = richtigEingeordnet(antwort, richtig);
    const steine = richtig.map((id) => baueLoesung(holeZeitpunkt(id), gut.has(id), antwort.indexOf(id) + 1));
    // Erzählt wird von der Karte, die am weitesten danebenlag. Die ist am spannendsten.
    const thema = holeZeitpunkt([...richtig].sort((a, b) => Math.abs(versatz(b)) - Math.abs(versatz(a)))[0]);
    return {
      inhalt: [
        baue('div', { class: 'treffer oben' }, baue('h1', { class: 'spielfrage' }, punkte === 1000 ? 'Alles richtig' : 'So war es wirklich'), baue('span', { class: 'plus' }, `+${punkte}`)),
        baue('div', { class: 'steine geloest-liste' }, ...steine),
        baue('div', { class: 'erzaehltext' }, baue('b', {}, thema.title), baue('p', {}, thema.text)),
        baue('p', { class: 'leise mittig' }, 'Tippe eine Karte an, um mehr zu erfahren.')],
      nachher: () => ordneSichtbar(steine, richtig.map(versatz)),
    };
  },

  lernliste({ ids, antwort }) {
    const richtig = richtigeReihenfolge(ids);
    const gut = richtigEingeordnet(antwort, richtig);
    return richtig.map((id) => ({ sass: gut.has(id), element: baueMerkzeile(holeZeitpunkt(id)) }));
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
function baueLoesung(zeitpunkt, gut, platz) {
  const { year, circa } = zeitpunkt;
  const stein = baue('button', { type: 'button', class: `stein loesung ${gut ? 'stimmt' : 'daneben'}`, klick: () => oeffneZeitblatt(zeitpunkt) },
    baue('span', { class: 'stein-jahr' }, circa && baue('small', {}, 'um'), baue('b', {}, String(Math.abs(year))), year < 0 && baue('small', {}, 'v. Chr.')),
    steinInhalt(zeitpunkt),
    gut ? baue('span', { class: 'stein-urteil', 'aria-label': 'Richtig' }, symbol('haken')) : baue('span', { class: 'stein-urteil', 'aria-label': `Bei dir auf Platz ${platz}` }, baue('small', {}, 'bei dir'), baue('b', {}, String(platz))));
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
