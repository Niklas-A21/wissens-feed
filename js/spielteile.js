// Bausteine, die mehrere Spiele brauchen.
import { oeffneBlatt } from './blatt.js';
import { baue } from './dom.js';
import { motivFuer, varianteVon } from './motive.js';
import { faerbe } from './themen.js';
import { baueWunschknopf } from './wuensche.js';
import { zeitText } from './zeitpunkte.js';

export const bewegt = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

// Alles zu einem Ereignis oder Menschen, mit Quelle und Kartenwunsch.
export function oeffneZeitblatt(zeitpunkt) {
  const { id, title, text, topic, source } = zeitpunkt;
  const inhalt = baue('div', { class: 'zeitblatt' },
    baue('p', { class: 'zeitblatt-jahr' }, zeitText(zeitpunkt)),
    baue('p', { class: 'zeitblatt-text' }, text),
    baue('div', { class: 'eintrag-fuss' }, baueWunschknopf(zeitpunkt),
      baue('a', { class: 'textknopf', href: source.url, target: '_blank', rel: 'noopener noreferrer' }, 'Quelle')));
  faerbe(inhalt, topic, varianteVon(id));
  oeffneBlatt({ titel: title, inhalt: [inhalt] });
}

// Eine Zeile auf der Ergebnisseite: das Jahr groß, daneben, was war.
export function baueMerkzeile(zeitpunkt) {
  const zeile = baue('button', { type: 'button', class: 'merkzeile', klick: () => oeffneZeitblatt(zeitpunkt) },
    baue('span', { class: 'bild' }, motivFuer(zeitpunkt, 'YMid')),
    baue('span', {}, baue('b', {}, zeitText(zeitpunkt)), baue('strong', {}, zeitpunkt.title)));
  faerbe(zeile, zeitpunkt.topic, varianteVon(zeitpunkt.id));
  return zeile;
}
