// Das Blatt zu einer Karte in den Listen und die Suche darin.
import { alsBegriff } from './begriffsuche.js';
import { oeffneBlatt } from './blatt.js';
import { baue, melde, mitFett } from './dom.js';
import { baueEintragsknoepfe, herkunftVon } from './eigenes.js';
import { oeffneLeseansicht } from './leseansicht.js';
import { datenZu, istEigen, istGelesen, vergissLesungen } from './nutzerdaten.js';
import { baueOriginalLink, baueQuellenlink, baueSpaeterKnopf, hatArtikel, istVideo } from './original.js';
import { texteVon } from './sprache.js';
import { folgenname } from './staffelteile.js';
import { baueBewertung } from './sterne.js';
import { baueErzaehlbox } from './teilen.js';
import { entferneWiederholungen } from './wiederholungen.js';

// Oft erinnert man sich an eine Einzelheit und nicht an den Titel. Deshalb zählen auch die Kurztexte, in beiden Sprachen.
const kurztexte = (fassung) => (fassung ? [fassung.blurb, ...(fassung.bullets ?? []), ...(fassung.short ?? []), fassung.sum, fassung.tell] : []);
export const suchtext = (karte) =>
  [karte.title, karte.source?.title, karte.source?.publication, karte.topic, karte.subtopic, ...karte.terms.map((eintrag) => alsBegriff(eintrag).term), ...kurztexte(karte), ...kurztexte(karte.en), datenZu(karte.id).notiz].join(' ').replaceAll('**', '').toLowerCase();

// Kurze Wörter zählen nur am Wortanfang, sonst findet „TED“ auch „started“.
export const enthaelt = (text, wort) => (wort.length > 3 ? text.includes(wort) : text.split(/[^\p{L}\d]+/u).some((teil) => teil.startsWith(wort)));

// Steht das Wort schon im Titel oder ist es die Quelle, war wahrscheinlich diese Karte gemeint.
export const trifftGenau = (karte, wort) => enthaelt([karte.title, karte.source?.title, karte.source?.publication].join(' ').toLowerCase(), wort);

export function oeffneKartenblatt(karte) {
  if (istEigen(datenZu(karte.id))) return oeffneEigenesBlatt(karte);
  const texte = texteVon(karte);
  const gelesen = istGelesen(datenZu(karte.id));
  const schliesse = oeffneBlatt({
    titel: texte.titel,
    text: texte.blurb,
    inhalt: [
      gelesen && texte.sum && baue('p', { lang: texte.sprache }, ...mitFett(texte.sum)),
      gelesen && texte.tell && baueErzaehlbox(texte, karte),
      gelesen && baueBewertung(karte.id),
      hatArtikel(karte) ? baueOriginalLink(karte, 'gross voll') : karte.source && !karte.series && baueQuellenlink(karte),
      baue('button', { type: 'button', class: karte.series ? 'gross voll' : 'gross', klick: () => { schliesse(); oeffneLeseansicht(karte); } }, karte.series ? `${folgenname(karte)} lesen` : 'Ausführlich erklärt'),
      hatArtikel(karte) && baueSpaeterKnopf(karte, 'textknopf', { aus: istVideo(karte) ? 'Video später ansehen' : 'Original später lesen', an: 'Von der Liste nehmen' }),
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
      tell && baueErzaehlbox({ tell }, karte),
      baue('button', { type: 'button', class: 'gross voll', klick: () => { schliesse(); oeffneLeseansicht(karte); } }, 'Lesen'),
      karte.source && baueQuellenlink(karte),
      ...baueEintragsknoepfe(karte, { vorher: () => schliesse(), danach: oeffneKartenblatt }),
    ].filter(Boolean),
  });
}
