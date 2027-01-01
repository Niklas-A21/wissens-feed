// „Schätz mal“: Wie viele, wie weit, wie schwer? Es zählt, wie nah du auf der Skala dran bist.
import { baue } from './dom.js';
import { motivFuer, varianteVon } from './motive.js';
import { alleRaetsel, holeRaetsel } from './raetsel.js';
import { merkeErgebnis, reihe } from './spielplan.js';
import { baueQuellenzeile, baueRaetselzeile, baueRegler, baueStrecke, zaehleHin } from './spielteile.js';
import { faerbe } from './themen.js';
import { schreibeZahl, skalaFuer } from './zahlenskala.js';

const NAH = 0.1; // So weit darfst du im Endlos-Modus danebenliegen: ein Zehntel der Skala.

function bauePlakat(eintrag, ...inhalt) {
  const plakat = baue('article', { class: 'plakat' }, baue('div', { class: 'bild' }, motivFuer(eintrag, 'YMid')), baue('div', { class: 'plakat-text' }, baue('h1', {}, eintrag.question), ...inhalt));
  faerbe(plakat, eintrag.topic, varianteVon(eintrag.id));
  return plakat;
}

// Lange Zahlen werden kleiner gesetzt, damit sie in eine Zeile passen.
const mitBreite = (element, laenge) => {
  element.style.setProperty('--zeichen', laenge);
  return element;
};

// Bei großen Zahlen sagt „5-mal zu hoch“ mehr als jeder Abstand.
function wieWeit({ inStufen }, tipp, richtig, abstand) {
  const mal = inStufen ? Math.round(Math.max(tipp / richtig, richtig / tipp)) : 0;
  return mal >= 2 ? `Rund ${schreibeZahl(mal)}-mal` : Math.abs(abstand) > 0.2 ? 'Weit' : 'Etwas';
}

export const zahlspiel = {
  name: 'Schätz mal',
  thema: 'Natur',
  motiv: 'waage',
  text: 'Wie viele, wie weit, wie schwer? Ein Gefühl für Zahlen zählt mehr als Wissen.',
  kann: () => alleRaetsel('zahl').length >= 10,
  gibtEs: ({ id }) => Boolean(holeRaetsel(id)),

  baueRunde(nr, runden) {
    const benutzt = new Set(runden.map(({ id }) => id));
    const naechste = reihe(alleRaetsel('zahl').filter(({ id }) => !benutzt.has(id)), nr % 2 ? 0 : 1)[0];
    return naechste ? { id: naechste.id } : null;
  },

  frage({ id }, loese) {
    const eintrag = holeRaetsel(id);
    const skala = skalaFuer(eintrag);
    const regler = baueRegler({
      // Der Anfang liegt jedes Mal woanders, sonst wäre die Mitte oft schon ein guter Tipp.
      start: skala.wertBei(150 + Math.random() * 700),
      wertBei: skala.wertBei, stelleVon: skala.stelleVon, schiebe: skala.schiebe,
      schreibe: (wert) => [schreibeZahl(wert)], text: (wert) => `${schreibeZahl(wert)} ${eintrag.unit}`, name: 'Schätzung',
      unten: () => eintrag.unit, marken: skala.marken.map((wert) => [skala.stelleVon(wert), schreibeZahl(wert, true)]), weniger: 'Weniger', mehr: 'Mehr',
    });
    mitBreite(regler.element, schreibeZahl(eintrag.max).length).classList.add('zahlenwahl');
    return { inhalt: [bauePlakat(eintrag), regler.element], knopf: baue('button', { type: 'button', class: 'spielknopf', klick: () => loese(regler.wert()) }, 'Festlegen') };
  },

  bewerte({ id, antwort }) {
    const eintrag = holeRaetsel(id);
    const abstand = Math.abs(skalaFuer(eintrag).abstand(antwort));
    const punkte = Math.round(1000 * Math.exp(-abstand / 0.15));
    merkeErgebnis(id, punkte >= 600);
    return { punkte, richtig: abstand <= NAH };
  },

  aufloesung({ id, antwort, punkte }) {
    const eintrag = holeRaetsel(id);
    const { answer, unit, text } = eintrag;
    const skala = skalaFuer(eintrag);
    const abstand = skala.abstand(antwort);
    const urteil = abstand === 0 ? 'Genau getroffen' : Math.abs(abstand) < 0.04 ? 'Ganz nah dran' : `${wieWeit(skala, antwort, answer, abstand)} zu ${abstand > 0 ? 'hoch' : 'niedrig'}`;
    const gross = mitBreite(baue('p', { class: 'jahr-gross zahl-gross', 'aria-label': `${schreibeZahl(answer)} ${unit}` }, schreibeZahl(answer)), schreibeZahl(answer).length);
    const plakat = bauePlakat(eintrag, gross, baue('p', { class: 'einheit' }, unit));
    plakat.classList.add('enthuellt');
    // Hochgezählt wird gleichmäßig auf der Skala, sonst rasten große Zahlen nur so vorbei.
    const [von, bis] = [skala.stelleVon(antwort), skala.stelleVon(answer)];
    return {
      inhalt: [
        plakat,
        baue('div', { class: 'treffer' }, baue('strong', {}, urteil), baue('span', { class: 'plus' }, `+${punkte}`)),
        baueStrecke(von, bis),
        baue('p', { class: 'leise mittig' }, `Dein Tipp: ${schreibeZahl(antwort)} ${unit}`),
        baue('p', { class: 'erzaehltext' }, text),
        baueQuellenzeile(eintrag)],
      nachher: () => zaehleHin(gross, von, bis, (stelle) => [schreibeZahl(stelle === bis ? answer : skala.wertBei(stelle))]),
    };
  },

  lernliste({ id, punkte }) {
    const eintrag = holeRaetsel(id);
    return [{ sass: punkte >= 600, element: baueRaetselzeile(eintrag, `${schreibeZahl(eintrag.answer)} ${eintrag.unit}`, eintrag.question) }];
  },
};
