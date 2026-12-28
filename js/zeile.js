// Eine Karte als Zeile mit kleinem Bild, für Listen und Vorschläge.
import { baue } from './dom.js';
import { motivFuer, varianteVon } from './motive.js';
import { texteVon } from './sprache.js';
import { zeigeSterne } from './sterne.js';
import { faerbe } from './themen.js';

export function zeilenInhalt(karte, angaben, sterne = null) {
  const texte = texteVon(karte);
  return [
    baue('span', { class: 'bild' }, motivFuer(karte, 'YMid')),
    baue('span', {},
      baue('strong', { lang: texte.titelSprache }, texte.titel),
      sterne > 0 && zeigeSterne(sterne),
      baue('small', {}, angaben.filter(Boolean).join(' · ')))];
}

export const faerbeZeile = (element, karte) => faerbe(element, karte.topic, varianteVon(karte.id));

export function baueZeile(karte, angaben, klick, sterne) {
  const zeile = baue('button', { type: 'button', class: 'zeile', klick }, ...zeilenInhalt(karte, angaben, sterne));
  faerbeZeile(zeile, karte);
  return zeile;
}
