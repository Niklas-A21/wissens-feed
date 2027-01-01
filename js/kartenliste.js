// Das Blatt zu einer Karte in den Listen und die Suche darin.
import { alsBegriff } from './begriffsuche.js';
import { oeffneBlatt } from './blatt.js';
import { baue, melde, mitFett } from './dom.js';
import { baueEintragsknoepfe, herkunftVon } from './eigenes.js';
import { oeffneLeseansicht } from './leseansicht.js';
import { datenZu, istEigen, istGelesen, vergissLesungen } from './nutzerdaten.js';
import { baueOriginalLink, baueQuellenlink, baueSpaeterKnopf, hatArtikel } from './original.js';
import { texteVon } from './sprache.js';
import { baueBewertung } from './sterne.js';
import { entferneWiederholungen } from './wiederholungen.js';

export const suchtext = (karte) =>
  [karte.title, karte.source?.title, karte.source?.publication, karte.topic, karte.subtopic, ...karte.terms.map((eintrag) => alsBegriff(eintrag).term), datenZu(karte.id).notiz].join(' ').toLowerCase();

export function oeffneKartenblatt(karte) {
  if (istEigen(datenZu(karte.id))) return oeffneEigenesBlatt(karte);
  const texte = texteVon(karte);
  const gelesen = istGelesen(datenZu(karte.id));
  const schliesse = oeffneBlatt({
    titel: texte.titel,
    text: texte.blurb,
    inhalt: [
      gelesen && texte.sum && baue('p', { lang: texte.sprache }, ...mitFett(texte.sum)),
      gelesen && texte.tell && baue('aside', { class: 'erzaehlen', lang: texte.sprache }, baue('h3', {}, texte.sprache === 'en' ? 'Worth telling' : 'Zum Weitererzählen'), baue('p', {}, texte.tell)),
      gelesen && baueBewertung(karte.id),
      hatArtikel(karte) ? baueOriginalLink(karte, 'gross voll') : karte.source && baueQuellenlink(karte),
      baue('button', { type: 'button', class: 'gross', klick: () => { schliesse(); oeffneLeseansicht(karte); } }, 'Ausführlich erklärt'),
      hatArtikel(karte) && baueSpaeterKnopf(karte, 'textknopf', { aus: 'Original später lesen', an: 'Von der Liste nehmen' }),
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

function oeffneEigenesBlatt(karte) {
  const { titel, blurb, tell } = texteVon(karte);
  const schliesse = oeffneBlatt({
    titel,
    text: herkunftVon(karte),
    inhalt: [
      baue('p', {}, blurb),
      tell && baue('aside', { class: 'erzaehlen' }, baue('h3', {}, 'Zum Weitererzählen'), baue('p', {}, tell)),
      baue('button', { type: 'button', class: 'gross voll', klick: () => { schliesse(); oeffneLeseansicht(karte); } }, 'Lesen'),
      karte.source && baueQuellenlink(karte),
      ...baueEintragsknoepfe(karte, { vorher: () => schliesse(), danach: oeffneKartenblatt }),
    ].filter(Boolean),
  });
}
