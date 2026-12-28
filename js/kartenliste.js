// Karten als Zeilen in einer Liste und das Blatt, das sich beim Antippen öffnet.
import { oeffneBlatt } from './blatt.js';
import { baue, melde } from './dom.js';
import { oeffneLeseansicht } from './leseansicht.js';
import { motivFuer, varianteVon } from './motive.js';
import { datenZu, istGelesen, vergissLesungen } from './nutzerdaten.js';
import { baueOriginalLink, baueSpaeterKnopf } from './original.js';
import { texteVon } from './sprache.js';
import { baueBewertung, zeigeSterne } from './sterne.js';
import { faerbe } from './themen.js';
import { entferneWiederholungen } from './wiederholungen.js';

export const suchtext = (karte) =>
  [karte.title, karte.source?.title, karte.source?.publication, karte.topic, karte.subtopic, ...karte.terms, datenZu(karte.id).notiz].join(' ').toLowerCase();

export function baueZeile(karte, angaben, sterne = null) {
  const texte = texteVon(karte);
  const zeile = baue('button', { type: 'button', class: 'zeile', klick: () => oeffneKartenblatt(karte) },
    baue('span', { class: 'bild' }, motivFuer(karte, 'YMid')),
    baue('span', {},
      baue('strong', { lang: texte.titelSprache }, texte.titel),
      sterne && zeigeSterne(sterne),
      baue('small', {}, angaben.filter(Boolean).join(' · '))));
  faerbe(zeile, karte.topic, varianteVon(karte.id));
  return zeile;
}

export function oeffneKartenblatt(karte) {
  const texte = texteVon(karte);
  const gelesen = istGelesen(datenZu(karte.id));
  const schliesse = oeffneBlatt({
    titel: texte.titel,
    text: texte.blurb,
    inhalt: [
      gelesen && baueBewertung(karte.id),
      karte.source && baueOriginalLink(karte, 'gross voll'),
      baue('button', { type: 'button', class: 'gross', klick: () => { schliesse(); oeffneLeseansicht(karte); } }, 'Ausführlich erklärt'),
      karte.source && baueSpaeterKnopf(karte, 'textknopf', { aus: 'Original später lesen', an: 'Von der Liste nehmen' }),
      gelesen && baue('button', { type: 'button', class: 'textknopf', klick: () => {
        vergissLesungen(karte.id);
        entferneWiederholungen(karte.id);
        schliesse();
        document.dispatchEvent(new CustomEvent('kartenstand', { detail: karte.id }));
        melde('Zählt nicht mehr als gelesen');
      } }, 'Doch nicht gelesen'),
    ].filter(Boolean),
  });
}
