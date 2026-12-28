// „Wann war das?“: das Spiel des Tages. Erst fünf Dinge ordnen, dann zwei Jahre schätzen.
import { baue, symbol } from './dom.js';
import { varianteVon, zeichneMotiv } from './motive.js';
import { faerbe } from './themen.js';
import { baueWunschknopf } from './wuensche.js';
import {
  holeZeitpunkt, jahrBei, jahrText, merkeErgebnis, merkeSpiel, punkteFuerJahr, punkteFuerPlatz, punkteVon, richtigeReihenfolge,
  schrittBei, spielVonHeute, starteSpiel, stelleVon, zeitText,
} from './zeitpunkte.js';

const SCHLUSS = 6; // Schritte: 0 ordnen, 1 Auflösung, 2 und 4 schätzen, 3 und 5 Auflösung, 6 Ergebnis
const URTEILE = [[90, 'Das war stark.'], [70, 'Richtig gut.'], [45, 'Ordentlich, da saß schon einiges.'], [0, 'Heute war es knifflig. Genau die kommen bald nochmal.']];

// Die Seite im Feed.
export function baueSpielseite() {
  const spiel = spielVonHeute();
  const fertig = spiel?.schritt === SCHLUSS;
  const seite = baue('section', { class: 'platz ruhe', 'aria-label': 'Wann war das?' },
    baue('div', { class: 'bild' }, zeichneMotiv('sanduhr')),
    baue('div', { class: 'ruhe-text' },
      baue('h2', {}, 'Wann war das?'),
      baue('p', {}, fertig ? `Heute hast du ${punkteVon(spiel)} von 100 Punkten. Morgen gibt es ein neues Spiel.`
        : 'Das Spiel des Tages: fünf Ereignisse und Persönlichkeiten ordnen, zwei Jahre schätzen. Dauert etwa drei Minuten.'),
      baue('button', { type: 'button', class: fertig ? 'gross' : 'gross voll', klick: oeffneZeitspiel }, spielwort(spiel))));
  faerbe(seite, 'Geschichte');
  return seite;
}

const spielwort = (spiel) => (!spiel ? 'Spielen' : spiel.schritt === SCHLUSS ? 'Auflösung ansehen' : 'Weiterspielen');

export function baueSpielknopf() {
  const spiel = spielVonHeute();
  return baue('button', { type: 'button', class: 'lesetipp', klick: oeffneZeitspiel },
    baue('span', {}, baue('small', {}, 'Spiel des Tages'), baue('strong', {}, 'Wann war das?')),
    baue('span', {}, spiel?.schritt === SCHLUSS ? `${punkteVon(spiel)} Punkte` : spielwort(spiel)));
}

let offen = false;

export function oeffneZeitspiel() {
  if (offen) return;
  offen = true;
  const spiel = starteSpiel();
  const vorher = document.activeElement;
  const stand = baue('span', { class: 'spielstand', role: 'status' });
  const rolle = baue('div', { class: 'lese-rolle', tabindex: '-1' });
  const fuss = baue('footer', { class: 'spielfuss' });
  const huelle = baue('div', { class: 'lese spiel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Wann war das?' },
    baue('header', { class: 'lese-kopf' }, baue('button', { type: 'button', class: 'zurueck', klick: () => schliesse() }, symbol('zurueck'), 'Zurück'), stand), rolle, fuss);
  faerbe(huelle, 'Geschichte');
  const dahinter = [...document.querySelectorAll('#bereiche, .leiste')];
  dahinter.forEach((element) => (element.inert = true));
  const beiTaste = ({ key }) => key === 'Escape' && schliesse();
  document.addEventListener('keydown', beiTaste);

  function schliesse() {
    if (!offen) return;
    offen = false;
    document.removeEventListener('keydown', beiTaste);
    dahinter.forEach((element) => (element.inert = false));
    huelle.classList.add('geht');
    setTimeout(() => huelle.remove(), 350);
    vorher?.focus?.({ preventScroll: true });
    document.dispatchEvent(new Event('spielzu'));
  }

  function gehe(neu) {
    merkeSpiel(neu).catch((fehler) => console.error(fehler));
    zeichne();
  }

  function zeichne() {
    const { schritt } = spiel;
    stand.textContent = schritt > 0 && schritt < SCHLUSS ? `${punkteVon(spiel)} Punkte` : '';
    const nr = Math.floor((schritt - 2) / 2);
    const { inhalt, knopf } = schritt === 0 ? ordne(spiel, gehe)
      : schritt === 1 ? loeseOrdnungAuf(spiel, gehe)
      : schritt === SCHLUSS ? zeigeErgebnis(spiel, schliesse)
      : schritt % 2 === 0 ? schaetze(spiel, nr, gehe)
      : loeseSchaetzungAuf(spiel, nr, gehe);
    rolle.replaceChildren(baue('div', { class: 'lese-spalte' }, ...inhalt));
    fuss.replaceChildren(knopf);
    rolle.scrollTop = 0;
  }

  zeichne();
  document.body.append(huelle);
  rolle.focus({ preventScroll: true });
}

const weiterKnopf = (text, klick) => baue('button', { type: 'button', class: 'gross voll', klick }, text);

// Antippen in der richtigen Reihenfolge. Das geht mit dem Daumen leichter als Ziehen.
function ordne(spiel, gehe) {
  const gewaehlt = [];
  const knopf = weiterKnopf('Auflösen', () => {
    const richtig = richtigeReihenfolge(spiel.ordnen);
    richtig.forEach((id, i) => merkeErgebnis(id, gewaehlt[i] === id).catch((fehler) => console.error(fehler)));
    gehe({ gewaehlt, schritt: 1 });
  });
  const zeilen = spiel.ordnen.map((id) => {
    const { title, hint } = holeZeitpunkt(id);
    const nummer = baue('b', { class: 'nummer' });
    const zeile = baue('button', { type: 'button', class: 'ordnen', klick: () => {
      if (gewaehlt.includes(id)) gewaehlt.splice(gewaehlt.indexOf(id), 1);
      else gewaehlt.push(id);
      zeige();
    } }, nummer, baue('span', {}, baue('strong', {}, title), hint && baue('small', {}, hint)));
    zeile.zeige = () => {
      const platz = gewaehlt.indexOf(id) + 1;
      nummer.textContent = platz || '';
      zeile.setAttribute('aria-pressed', platz > 0);
      zeile.setAttribute('aria-label', `${title}${platz ? `, Platz ${platz}` : ''}`);
    };
    return zeile;
  });
  const zeige = () => {
    zeilen.forEach((zeile) => zeile.zeige());
    knopf.disabled = gewaehlt.length < zeilen.length;
  };
  zeige();
  return {
    inhalt: [baue('h1', {}, 'Was war zuerst?'), baue('p', { class: 'leise' }, 'Tippe von früh nach spät. Bei Personen zählt das Geburtsjahr. Nochmal tippen nimmt eine Zahl zurück.'), baue('div', { class: 'ordnen-liste' }, ...zeilen)],
    knopf,
  };
}

function loeseOrdnungAuf(spiel, gehe) {
  const abstand = (id, i) => Math.abs(spiel.gewaehlt.indexOf(id) - i);
  const richtig = richtigeReihenfolge(spiel.ordnen);
  const treffer = richtig.filter((id, i) => abstand(id, i) === 0).length;
  return {
    inhalt: [
      baue('h1', {}, treffer === richtig.length ? 'Alles richtig' : treffer === 0 ? 'So war es wirklich' : `${treffer} von ${richtig.length} am richtigen Platz`),
      baue('ol', { class: 'zeitleiste' }, ...richtig.map((id, i) => baueEintrag(holeZeitpunkt(id), {
        punkte: punkteFuerPlatz(abstand(id, i)), offen: abstand(id, i) > 0,
        hinweis: abstand(id, i) > 0 ? `Du hattest es auf Platz ${spiel.gewaehlt.indexOf(id) + 1}.` : '',
      })))],
    knopf: weiterKnopf('Weiter: ein Jahr schätzen', () => gehe({ schritt: 2 })),
  };
}

function schaetze(spiel, nr, gehe) {
  const { id, kind, title, hint } = holeZeitpunkt(spiel.schaetzen[nr]);
  let jahr = 1700;
  const anzeige = baue('output', { class: 'jahr' });
  const regler = baue('input', { type: 'range', class: 'regler', min: '0', max: '1000', step: '1', 'aria-label': 'Jahr' });
  const zeige = () => {
    anzeige.textContent = jahrText(jahr);
    regler.setAttribute('aria-valuetext', jahrText(jahr));
  };
  regler.value = stelleVon(jahr);
  regler.addEventListener('input', () => {
    jahr = jahrBei(Number(regler.value));
    zeige();
  });
  const feiner = (richtung, zeichen, name) => baue('button', { type: 'button', class: 'rund', 'aria-label': name, klick: () => {
    jahr = Math.min(2030, Math.max(-3000, jahr + richtung * schrittBei(jahr)));
    regler.value = stelleVon(jahr);
    zeige();
  } }, symbol(zeichen));
  zeige();
  return {
    inhalt: [
      baue('p', { class: 'lese-art' }, `Schätzfrage ${nr + 1} von ${spiel.schaetzen.length}`),
      baue('h1', {}, title), hint && baue('p', {}, hint),
      baue('p', { class: 'leise' }, kind === 'person' ? 'In welchem Jahr geboren?' : 'In welchem Jahr war das?'),
      baue('div', { class: 'schaetzen' },
        baue('div', { class: 'jahrwahl' }, feiner(-1, 'weniger', 'Früher'), anzeige, feiner(1, 'mehr', 'Später')),
        regler, baueSkala())].filter(Boolean),
    knopf: weiterKnopf('Festlegen', () => {
      merkeErgebnis(id, punkteFuerJahr(jahr, holeZeitpunkt(id).year) >= 15).catch((fehler) => console.error(fehler));
      gehe({ jahre: [...spiel.jahre, jahr], schritt: spiel.schritt + 1 });
    }),
  };
}

const AN_DER_SKALA = [-3000, 0, 1000, 1500, 1800, 1900, 2000];

function anStelle(element, jahr) {
  element.style.left = `${stelleVon(jahr) / 10}%`;
  return element;
}

const baueSkala = () => baue('div', { class: 'skala', 'aria-hidden': 'true' }, ...AN_DER_SKALA.map((jahr) => anStelle(baue('span', {}, jahr < 0 ? `${jahr}` : String(jahr)), jahr)));

function loeseSchaetzungAuf(spiel, nr, gehe) {
  const zeitpunkt = holeZeitpunkt(spiel.schaetzen[nr]);
  const jahr = spiel.jahre[nr];
  const daneben = Math.abs(jahr - zeitpunkt.year);
  const letzte = nr === spiel.schaetzen.length - 1;
  return {
    inhalt: [
      baue('h1', {}, daneben === 0 ? 'Auf das Jahr genau' : `${daneben} ${daneben === 1 ? 'Jahr' : 'Jahre'} daneben`),
      baue('div', { class: 'vergleich', 'aria-hidden': 'true' },
        baue('div', { class: 'strecke' }, anStelle(baue('i', { class: 'du' }), jahr), anStelle(baue('i', { class: 'wahr' }), zeitpunkt.year)), baueSkala()),
      baue('p', { class: 'leise' }, `Dein Tipp: ${jahrText(jahr)}`),
      baue('ol', { class: 'zeitleiste' }, baueEintrag(zeitpunkt, { punkte: punkteFuerJahr(jahr, zeitpunkt.year), offen: true }))],
    knopf: weiterKnopf(letzte ? 'Zum Ergebnis' : 'Weiter', () => gehe({ schritt: spiel.schritt + 1 })),
  };
}

function zeigeErgebnis(spiel, schliesse) {
  const punkte = punkteVon(spiel);
  return {
    inhalt: [
      baue('p', { class: 'ergebnis' }, baue('strong', {}, String(punkte)), ' von 100 Punkten'),
      baue('p', {}, URTEILE.find(([ab]) => punkte >= ab)[1]),
      baue('h2', {}, 'Deine Zeitleiste von heute'),
      baue('ol', { class: 'zeitleiste' }, ...richtigeReihenfolge([...spiel.ordnen, ...spiel.schaetzen]).map((id) => baueEintrag(holeZeitpunkt(id)))),
      baue('p', { class: 'leise' }, 'Tippe an, was du nochmal nachlesen willst. Morgen gibt es ein neues Spiel.')],
    knopf: weiterKnopf('Fertig', schliesse),
  };
}

// Ein Punkt auf der Zeitleiste. Aufgeklappt erzählt er kurz, worum es geht.
function baueEintrag(zeitpunkt, { punkte = null, hinweis = '', offen: aufgeklappt = false } = {}) {
  const { id, topic, title, text, source } = zeitpunkt;
  const eintrag = baue('li', {}, baue('details', aufgeklappt ? { open: '' } : {},
    baue('summary', {}, baue('span', {}, baue('b', {}, zeitText(zeitpunkt)), baue('strong', {}, title)), punkte !== null && baue('span', { class: 'punktzahl' }, `+${punkte}`)),
    hinweis && baue('p', { class: 'leise' }, hinweis),
    baue('p', {}, text),
    baue('div', { class: 'eintrag-fuss' }, baueWunschknopf(zeitpunkt), baue('a', { class: 'textknopf', href: source.url, target: '_blank', rel: 'noopener noreferrer' }, 'Quelle'))));
  faerbe(eintrag, topic, varianteVon(id));
  return eintrag;
}
