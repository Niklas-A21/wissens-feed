// Bausteine für Staffeln: der Füllstand mit Prozent, der Balken mit einem Stück pro Folge und die Kästen in der Leseansicht.
import { bewege, pegelFuer, svg, wellenpfad } from './bewegung.js';
import { baue, symbol } from './dom.js';
import { prozent } from './stat-ringe.js';
import { alleStaffeln, anteilDerFolge, anteilDerStaffel, folgenVon, naechsteFolge, staffelZu } from './staffeln.js';
import { texteVon } from './sprache.js';
import { faerbe, themaVon } from './themen.js';

let laufnummer = 0;

// Ein Glas, das sich mit jeder Folge weiter füllt. In der Mitte steht, wie viel Prozent du schon kennst.
export function baueFuellstand(anteil, thema) {
  const { farbe, tief, hell } = themaVon(thema);
  const nr = ++laufnummer;
  const wasser = svg('path', { fill: farbe });
  const zahl = svg('text', { class: 'fuellstand-zahl', 'text-anchor': 'middle', y: 9 });
  const bild = svg('svg', { viewBox: '-50 -50 100 100', class: 'fuellstand', role: 'img', 'aria-label': prozent(anteil * 100) },
    svg('clipPath', { id: `fuellstand-${nr}` }, svg('circle', { r: 46 })), svg('circle', { r: 46, fill: tief[0] }),
    svg('g', { 'clip-path': `url(#fuellstand-${nr})` }, wasser),
    svg('ellipse', { cx: -18, cy: -27, rx: 11, ry: 6, fill: '#fff', opacity: 0.16, transform: 'rotate(-32 -18 -27)' }),
    svg('circle', { r: 46, fill: 'none', stroke: hell, 'stroke-width': 1.5, opacity: 0.5 }), zahl);
  const ziel = pegelFuer(anteil);
  let pegel = -1;
  let schwung = 6;
  let anfang; // Die Zahl zählt in gut einer Sekunde hoch, auch wenn das Wasser noch nachschwappt.
  return bewege(bild, (dauer, zeit) => {
    pegel += (ziel - pegel) * Math.min(1, dauer * 2.4);
    schwung += (1.6 - schwung) * Math.min(1, dauer * 0.9);
    wasser.setAttribute('d', wellenpfad(46, pegel, zeit, schwung));
    anfang ??= performance.now();
    zahl.textContent = prozent(anteil * 100 * Math.min(1, (performance.now() - anfang) / 1200));
  });
}

// Ein Stück pro Folge, gefüllt bis dorthin, wo du bist. jetzt: die Folge, um die es gerade geht.
export function baueFolgenbalken(staffel, jetzt, schonFertig) {
  return baue('div', { class: 'folgenbalken', 'aria-hidden': 'true' }, ...folgenVon(staffel).map((folge) => {
    const fuellung = baue('i');
    fuellung.style.width = `${(folge.id === schonFertig?.id ? 1 : anteilDerFolge(folge)) * 100}%`;
    return baue('span', { class: folge.id === jetzt?.id ? 'jetzt' : '' }, fuellung);
  }));
}

export function folgenname(karte) {
  const staffel = staffelZu(karte);
  return staffel ? `Folge ${karte.series.part} von ${staffel.episodes.length}` : `Folge ${karte.series.part}`;
}

// Steht in der Leseansicht vor dem Text. Wer die letzte Folge vor zwei Wochen gelesen hat, ist gleich wieder drin.
export function baueRueckblende(karte) {
  return karte.series.recap ? baue('aside', { class: 'bisher' }, baue('h2', {}, 'Was bisher geschah'), baue('p', {}, karte.series.recap)) : null;
}

// Steht am Ende einer Folge: wie weit du bist und worum es als Nächstes geht, nach der letzten der Abschluss.
// weiter(karte): zählt diese Folge als gelesen und öffnet die andere.
export function baueFolgenende(karte, weiter) {
  const staffel = staffelZu(karte);
  if (!staffel) return null;
  const folgen = folgenVon(staffel);
  const letzte = karte.series.part === folgen.length;
  const naechste = folgen[karte.series.part] ?? naechsteFolge(staffel, karte);
  const kasten = baue('section', { class: 'lese-teil folgenende' },
    baue('div', { class: 'folgenende-stand' },
      baueFuellstand(anteilDerStaffel(staffel, karte), staffel.topic),
      baue('div', {}, baue('strong', {}, staffel.title), baue('span', { class: 'leise' }, `Mit dieser Folge kennst du ${prozent(anteilDerStaffel(staffel, karte) * 100)} der Staffel.`), baueFolgenbalken(staffel, karte, karte))),
    ...(letzte ? baueAbschluss(staffel) : [baue('h2', {}, 'Und wie geht es weiter?'), baue('p', {}, karte.series.teaser)]),
    naechste && baue('button', { type: 'button', class: letzte ? 'gross' : 'gross voll', klick: () => weiter(naechste) }, `${letzte ? 'Noch offen: ' : ''}Folge ${naechste.series.part}${letzte ? '' : ' gleich lesen'}${naechste.explanation.minutes ? ` · ${naechste.explanation.minutes} Min` : ''}`),
    !letzte && baue('p', { class: 'leise' }, 'Oder später. Die Folge kommt in einer der nächsten Runden vorbei und liegt auch unter „Mein Wissen“.'));
  faerbe(kasten, staffel.topic);
  return kasten;
}

export const baueAbschluss = (staffel) => [
  baue('h2', {}, 'Die ganze Staffel in fünf Sätzen'),
  baue('ol', { class: 'fuenfsaetze' }, ...staffel.finale.map((satz) => baue('li', {}, satz)))];

// Eine Folge beruht auf mehreren Quellen, nicht auf einem einzigen Artikel.
export function baueQuellen(karte) {
  const alle = [{ title: `${karte.source.publication}: ${karte.source.title}`, url: karte.source.url }, ...karte.sources];
  return baue('section', { class: 'lese-teil original-kasten' }, baue('h2', {}, 'Woher das kommt'),
    baue('p', { class: 'leise' }, 'Diese Folge ist aus mehreren frei lesbaren Quellen selbst geschrieben. Hier kannst du nachlesen.'),
    baue('ul', { class: 'quellen' }, ...alle.map(({ title, url }) => baue('li', {}, baue('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, title, symbol('extern'))))));
}

// Alle Staffeln mit Folgen, die man schon kennt, zuerst die am weitesten gelesene.
export const staffelnNachStand = () => alleStaffeln().map((staffel) => ({ staffel, anteil: anteilDerStaffel(staffel) })).sort((a, b) => (b.anteil % 1) - (a.anteil % 1) || a.anteil - b.anteil);
export const kurztitel = (karte) => texteVon(karte).titel;
