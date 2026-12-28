// Das Blatt zu einer Karte in den Listen und die Suche darin.
import { alsBegriff } from './begriffsuche.js';
import { oeffneBlatt } from './blatt.js';
import { baue, melde } from './dom.js';
import { oeffneLeseansicht } from './leseansicht.js';
import { datenZu, istGelesen, vergissLesungen } from './nutzerdaten.js';
import { baueOriginalLink, baueSpaeterKnopf } from './original.js';
import { texteVon } from './sprache.js';
import { baueBewertung } from './sterne.js';
import { entferneWiederholungen } from './wiederholungen.js';

export const suchtext = (karte) =>
  [karte.title, karte.source?.title, karte.source?.publication, karte.topic, karte.subtopic, ...karte.terms.map((eintrag) => alsBegriff(eintrag).term), datenZu(karte.id).notiz].join(' ').toLowerCase();

export function oeffneKartenblatt(karte) {
  const texte = texteVon(karte);
  const gelesen = istGelesen(datenZu(karte.id));
  const schliesse = oeffneBlatt({
    titel: texte.titel,
    text: texte.blurb,
    inhalt: [
      gelesen && texte.tell && baue('aside', { class: 'erzaehlen', lang: texte.sprache }, baue('h3', {}, texte.sprache === 'en' ? 'Worth telling' : 'Zum Weitererzählen'), baue('p', {}, texte.tell)),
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
