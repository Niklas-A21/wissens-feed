// „Echt oder erfunden?“ im Feed: ein kurzer Tipp, dann dreht sich die Karte um und zeigt, was stimmt.
// Ohne Punkte. Wer nicht raten mag, tippt einfach auf die Karte oder wischt weiter.
import { baue } from './dom.js';
import { baueDrehkarte } from './karte.js';
import { motivFuer, varianteVon } from './motive.js';
import { alleRaetsel, holeRaetsel } from './raetsel.js';
import { baueSorte } from './sorte.js';
import { merkeErgebnis, reihe } from './spielplan.js';
import { faerbe } from './themen.js';

export const waehleRaetsel = () => reihe(alleRaetsel('behauptung'))[0]?.id;

export function baueRaetselkarte(id) {
  const eintrag = holeRaetsel(id);
  const { topic, claim, real, truth, text, source } = eintrag;
  const gefuehl = baue('p', { class: 'raetsel-gefuehl' });
  let getippt = false;
  // data-drehen: Derselbe Tipp dreht auch die Karte um.
  const knopf = (echt) => baue('button', { type: 'button', class: 'gross raetselknopf', 'data-drehen': '', klick: () => {
    gefuehl.textContent = echt === real ? 'Dein Gefühl hat gestimmt.' : 'Hättest du nicht gedacht, oder?';
    if (!getippt) merkeErgebnis(id, echt === real); // Dann kommt es in den Spielen nicht gleich wieder.
    getippt = true;
  } }, echt ? 'Echt' : 'Erfunden');

  const platz = baueDrehkarte({
    name: claim,
    vorne: baue('div', { class: 'seite vorne raetsel-vorne' },
      baue('div', { class: 'bild' }, motivFuer(eintrag)),
      baue('header', { class: 'kopf' }, baueSorte('raten', 'Rätsel', topic)),
      baue('div', { class: 'karte-text' }, baue('p', { class: 'raetsel-frage' }, 'Echt oder erfunden?'), baue('h2', { class: 'frage' }, claim)),
      baue('div', { class: 'wege unten nebeneinander' }, knopf(false), knopf(true))),
    hinten: baue('div', { class: 'seite hinten raetsel-hinten' },
      baue('div', { class: 'bild' }, motivFuer(eintrag, 'YMid')),
      baue('div', { class: 'karte-text' },
        baue('p', { class: real ? 'siegel echtes' : 'siegel' }, real ? 'Echt' : 'Erfunden'),
        gefuehl,
        baue('h2', {}, real ? claim : truth),
        baue('p', { class: 'klappentext' }, text),
        baue('a', { class: 'fakt-quelle', href: source.url, target: '_blank', rel: 'noopener noreferrer' }, `Quelle: ${source.title}`))),
  });
  faerbe(platz, topic, varianteVon(id));
  return platz;
}
