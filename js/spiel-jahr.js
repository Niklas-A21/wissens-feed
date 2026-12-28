// „Welches Jahr?“: ein Ereignis oder ein Mensch, du stellst das Jahr ein. Je näher, desto mehr Punkte.
import { baue, symbol } from './dom.js';
import { baueMerkzeile, bewegt } from './spielteile.js';
import { motivFuer, varianteVon } from './motive.js';
import { merkeErgebnis, reihe } from './spielplan.js';
import { faerbe } from './themen.js';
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
  endlosText: 'Läuft, solange du nah genug dran bist.',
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
    let jahr = 1700;
    const epoche = baue('span', { class: 'epoche' });
    const anzeige = baue('output', { class: 'jahr' });
    const regler = baue('input', { type: 'range', class: 'regler', min: '0', max: '1000', step: '1', 'aria-label': 'Jahr' });
    const zeige = () => {
      anzeige.replaceChildren(...schreibeJahr(jahr));
      epoche.textContent = epocheVon(jahr);
      regler.setAttribute('aria-valuetext', jahrText(jahr));
      regler.style.setProperty('--voll', `${regler.value / 10}%`);
    };
    const schiebe = (richtung) => {
      jahr = Math.min(2030, Math.max(-3000, jahr + richtung * schrittBei(jahr)));
      regler.value = stelleVon(jahr);
      zeige();
    };
    regler.value = stelleVon(jahr);
    regler.addEventListener('input', () => {
      jahr = jahrBei(Number(regler.value));
      zeige();
    });
    zeige();
    return {
      inhalt: [
        bauePlakat(zeitpunkt, baue('p', { class: 'plakat-frage' }, frageWort(zeitpunkt))),
        baue('div', { class: 'einstellen' }, epoche,
          baue('div', { class: 'jahrwahl' }, baueFeinknopf('weniger', 'Früher', () => schiebe(-1)), anzeige, baueFeinknopf('mehr', 'Später', () => schiebe(1))),
          regler, baueSkala())],
      knopf: baue('button', { type: 'button', class: 'spielknopf', klick: () => loese(jahr) }, 'Festlegen'),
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
    const plakat = bauePlakat(zeitpunkt, gross);
    plakat.classList.add('enthuellt');
    const du = anStelle(baue('i', { class: 'du' }, baue('span', {}, 'Du')), antwort);
    const wahr = anStelle(baue('i', { class: 'wahr' }), year);
    const [davor, danach] = nachbarnVon(zeitpunkt, runden.filter((runde) => runde.antwort === undefined).map((runde) => runde.id));
    return {
      inhalt: [
        plakat,
        baue('div', { class: 'treffer' },
          baue('strong', {}, daneben === 0 ? 'Aufs Jahr genau' : `${daneben} ${daneben === 1 ? 'Jahr' : 'Jahre'} daneben`),
          baue('span', { class: 'plus' }, `+${punkte}`)),
        baue('div', { class: 'strecke', 'aria-hidden': 'true' }, baue('span', { class: 'spur' }), du, wahr),
        baue('p', { class: 'leise mittig' }, `Dein Tipp: ${jahrText(antwort)}`),
        baue('p', { class: 'erzaehltext' }, text),
        baue('ol', { class: 'anker', 'aria-label': 'Was davor und danach geschah' }, ...[davor, zeitpunkt, danach].filter(Boolean).map((eintrag) =>
          baue('li', { class: eintrag === zeitpunkt ? 'hier' : '' }, baue('b', {}, jahrText(eintrag.year)), baue('span', {}, eintrag === zeitpunkt && kind === 'person' ? `${title} wird geboren` : eintrag.title)))),
        baueWunschknopf(zeitpunkt)],
      nachher: () => zaehleHin(gross, du, antwort, year),
    };
  },

  lernliste: ({ id, punkte }) => [{ sass: punkte >= 600, element: baueMerkzeile(holeZeitpunkt(id)) }],
};

function schreibeJahr(jahr) {
  return jahr < 0 ? [String(-jahr), baue('small', {}, 'v. Chr.')] : [String(jahr)];
}

function bauePlakat(zeitpunkt, unten) {
  const plakat = baue('article', { class: 'plakat' },
    baue('div', { class: 'bild' }, motivFuer(zeitpunkt, 'YMid')),
    baue('div', { class: 'plakat-text' }, baue('h1', {}, zeitpunkt.title), baue('p', {}, zeitpunkt.hint), unten));
  faerbe(plakat, zeitpunkt.topic, varianteVon(zeitpunkt.id));
  return plakat;
}

// Die Zahl läuft von deinem Tipp zum richtigen Jahr. So prägt sich ein, wo es wirklich liegt.
function zaehleHin(element, marke, von, bis) {
  if (!bewegt() || von === bis) return element.classList.add('da');
  const beginn = performance.now();
  const dauer = 1100;
  const schritt = (jetzt) => {
    const anteil = Math.min(1, (jetzt - beginn) / dauer);
    const weich = 1 - (1 - anteil) ** 3;
    element.replaceChildren(...schreibeJahr(Math.round(von + (bis - von) * weich)));
    if (anteil < 1) requestAnimationFrame(schritt);
    else element.classList.add('da');
  };
  requestAnimationFrame(schritt);
}

// Kurz tippen: ein Schritt. Gedrückt halten: läuft weiter und wird schneller.
function baueFeinknopf(zeichen, name, schiebe) {
  let uhr = null;
  const halt = () => { clearTimeout(uhr); uhr = null; };
  const lauf = (pause) => { schiebe(); uhr = setTimeout(() => lauf(Math.max(35, pause * 0.86)), pause); };
  const knopf = baue('button', { type: 'button', class: 'rund', 'aria-label': name }, symbol(zeichen));
  knopf.addEventListener('pointerdown', (ereignis) => {
    if (ereignis.button > 0) return;
    halt();
    schiebe();
    uhr = setTimeout(() => lauf(150), 380);
  });
  for (const ereignis of ['pointerup', 'pointerleave', 'pointercancel']) knopf.addEventListener(ereignis, halt);
  knopf.addEventListener('contextmenu', (ereignis) => ereignis.preventDefault());
  knopf.addEventListener('click', (ereignis) => ereignis.detail === 0 && schiebe()); // Tastatur und VoiceOver
  return knopf;
}

function anStelle(element, jahr) {
  element.style.left = `${stelleVon(jahr) / 10}%`;
  return element;
}

const baueSkala = () => baue('div', { class: 'skala', 'aria-hidden': 'true' },
  ...[-3000, 0, 1000, 1500, 1800, 1900, 2000].map((jahr) => anStelle(baue('span', {}, String(jahr).replace('-', '−')), jahr)));
