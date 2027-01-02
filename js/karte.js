// Baut eine Karte mit Vorder- und Rückseite und kümmert sich ums Umdrehen.
import { baue, melde, symbol } from './dom.js';
import { baueKurzgeschichte, beginneVonVorn } from './kurzgeschichte.js';
import { oeffneLeseansicht } from './leseansicht.js';
import { motivFuer, varianteVon } from './motive.js';
import { oeffneNotiz } from './notiz.js';
import { datenZu, merkeZurKarte } from './nutzerdaten.js';
import { baueOriginalLink, baueQuellenlink, baueSpaeterKnopf, hatArtikel, istVideo } from './original.js';
import { baueSorte } from './sorte.js';
import { baueSprachknopf, hatEnglisch, texteVon } from './sprache.js';
import { staffelZu } from './staffeln.js';
import { baueFolgenbalken, folgenname } from './staffelteile.js';
import { faerbe } from './themen.js';
import { dauerText } from './video.js';
import { baueVorschau } from './vorschau.js';

const HINWEISE = { einseitig: 'Einseitige Perspektive', 'ohne-transkript': 'Aus anderer Quelle erklärt' };

// anlass: kleiner Hinweis, warum die Karte da ist, z. B. „Überraschung“ (oder leer).
// beimDrehen(istUmgedreht) wird nach jedem Umdrehen aufgerufen.
export function baueKarte(karte, { anlass = '', umgedreht = false, beimDrehen = () => {} } = {}) {
  if (!umgedreht) beginneVonVorn(karte.id);
  const texte = texteVon(karte);
  const platz = baueDrehkarte({
    name: texte.titel, vorne: baueVorderseite(karte, texte, anlass), hinten: baueRueckseite(karte, texte), umgedreht, beimDrehen,
  });
  faerbe(platz, karte.topic, varianteVon(karte.id));
  return platz;
}

// Das Umdrehen selbst, auch für „Weißt du noch?“-Karten.
export function baueDrehkarte({ name, vorne, hinten, umgedreht = false, beimDrehen = () => {} }) {
  const dreher = baue('div', { class: 'dreher' }, vorne, hinten);
  const stelle = (hintenOben) => {
    dreher.classList.toggle('umgedreht', hintenOben);
    vorne.inert = hintenOben; // Die verdeckte Seite ist nicht antippbar.
    hinten.inert = !hintenOben;
  };
  stelle(umgedreht);
  dreher.addEventListener('click', (ereignis) => {
    // Knöpfe und Links haben ihre eigene Aufgabe, alles andere dreht die Karte.
    if (ereignis.target.closest('a, button:not([data-drehen])')) return;
    stelle(!dreher.classList.contains('umgedreht'));
    beimDrehen(dreher.classList.contains('umgedreht'));
  });
  return baue('article', { class: 'platz', 'aria-label': name }, dreher);
}

function baueVorderseite(karte, texte, anlass) {
  return baue('div', { class: 'seite vorne' },
    baue('div', { class: 'bild' }, motivFuer(karte), istVideo(karte) && baueVorschau(karte.source.url)),
    baue('header', { class: 'kopf' },
      karte.series ? baueSorte('staffel', folgenname(karte), staffelZu(karte)?.title, karte.topic) : istVideo(karte) ? baueSorte('abspielen', 'Video', karte.topic, karte.subtopic) : baueSorte('artikel', 'Artikel', karte.topic, karte.subtopic),
      hatEnglisch(karte) && baueSprachknopf(karte)),
    baue('div', { class: 'karte-text', lang: texte.sprache },
      anlass && baue('p', { class: 'anlass', lang: 'de' }, anlass),
      staffelZu(karte) && baueFolgenbalken(staffelZu(karte), karte),
      baue('p', { class: 'art' }, texte.typeLabel, karte.source && !karte.series && ` · ${karte.source.publication}`),
      baue('h2', { lang: texte.titelSprache }, texte.titel),
      texte.untertitel && baue('p', { class: 'untertitel' }, texte.untertitel),
      baue('ul', { class: 'punkte' }, ...texte.bullets.map((punkt) => baue('li', {}, punkt))),
      baue('ul', { class: 'chips', lang: 'de' }, ...chips(karte).map((chip) => baue('li', {}, chip)))),
    baue('footer', { class: 'fuss' },
      baueBewertungsknopf(karte.id, 'weniger', 'Weniger davon'),
      baue('button', { type: 'button', class: 'drehhinweis', 'data-drehen': '' }, symbol('drehen'), 'Tippen zum Umdrehen'),
      baueBewertungsknopf(karte.id, 'mehr', 'Mehr davon')));
}

function baueRueckseite(karte, texte) {
  const { minutes } = texte.explanation;
  // Bei einem Video steht hier die Wahl: lesen oder ansehen.
  const erklaerung = baue('button', { type: 'button', class: 'gross', klick: () => oeffneLeseansicht(karte) }, `${karte.series ? 'Folge lesen' : istVideo(karte) && hatArtikel(karte) ? 'Erklärung lesen' : 'Ausführlich erklärt'}${minutes ? ` · ${minutes} Min` : ''}`);
  const original = hatArtikel(karte) ? baueOriginalLink(karte) : karte.source && !karte.series && baueQuellenlink(karte);
  // Hast du die Erklärung schon gelesen und das Original aufgehoben, ist jetzt das Original dran.
  const { spaeter, erklaerungGelesen } = datenZu(karte.id);
  const wege = original && spaeter && erklaerungGelesen ? [original, erklaerung] : [erklaerung, original];
  wege[0].classList.add('voll');

  return baue('div', { class: 'seite hinten' },
    baue('div', { class: 'bild' }, motivFuer(karte, 'YMid')),
    baue('div', { class: 'kopf kopf-hinten' },
      hatEnglisch(karte) && baueSprachknopf(karte),
      baue('button', { type: 'button', class: 'nur-symbol umdrehen', 'data-drehen': '', 'aria-label': 'Umdrehen' }, symbol('drehen'))),
    baue('div', { class: 'karte-text', lang: texte.sprache },
      baue('p', { class: 'herkunft', lang: texte.titelSprache }, texte.titel),
      // Eigene und ältere Karten haben noch keine Kurzgeschichte, dann steht hier der Klappentext.
      ...(texte.short.length > 0 ? [baueKurzgeschichte(karte, texte)] : [
        baue('h2', {}, texte.sprache === 'en' ? 'What’s it about?' : 'Worum geht’s?'),
        baue('p', { class: 'klappentext' }, texte.blurb)])),
    baue('div', { class: 'wege' }, ...wege),
    baue('footer', { class: 'fuss' },
      baueBewertungsknopf(karte.id, 'weniger', 'Weniger davon'),
      baue('button', { type: 'button', class: 'klein', klick: () => oeffneNotiz(karte) }, symbol('notiz'), 'Notiz'),
      hatArtikel(karte) && baueSpaeterKnopf(karte, 'klein'),
      baueBewertungsknopf(karte.id, 'mehr', 'Mehr davon')));
}

function chips(karte) {
  return [
    !karte.series && karte.source?.minutes && `${dauerText(karte.source.minutes)} ${istVideo(karte) ? 'Video' : 'Original'}`,
    karte.explanation.minutes && `${karte.explanation.minutes} Min ${karte.series ? 'lesen' : 'Erklärung'}`,
    karte.source?.paywall && 'Paywall',
    ...karte.flags.map((hinweis) => (Object.hasOwn(HINWEISE, hinweis) ? HINWEISE[hinweis] : hinweis)),
  ].filter(Boolean);
}

// Die Bewertung steht vorne und hinten, beide Knöpfe zeigen immer denselben Stand.
function baueBewertungsknopf(id, wert, beschriftung) {
  const knopf = baue('button', { type: 'button', class: 'klein', 'data-bewertung': wert, 'aria-pressed': datenZu(id).bewertung === wert }, symbol(wert), beschriftung);
  knopf.addEventListener('click', () => {
    const neu = datenZu(id).bewertung === wert ? null : wert; // Nochmal tippen nimmt es zurück.
    merkeZurKarte(id, { bewertung: neu }).catch((fehler) => {
      console.error(fehler);
      melde('Das konnte leider nicht gespeichert werden.');
    });
    for (const anderer of knopf.closest('.platz').querySelectorAll('[data-bewertung]')) {
      anderer.setAttribute('aria-pressed', anderer.dataset.bewertung === neu);
    }
    if (neu) melde(neu === 'mehr' ? 'Davon zeige ich dir mehr.' : 'Davon zeige ich dir weniger.');
  });
  return knopf;
}

// Lange Texte werden schrittweise verkleinert, bis sie auf den Bildschirm passen.
export function passeSchriftAn(platz) {
  const karteikarte = platz.querySelector('.wort-text');
  platz.classList.remove('eng');
  if (karteikarte) platz.classList.toggle('eng', karteikarte.scrollHeight > karteikarte.clientHeight + 1);
  for (const seite of platz.querySelectorAll('.seite')) {
    const text = seite.querySelector('.karte-text');
    if (!text) continue;
    text.classList.remove('scrollt');
    const passt = [1, 0.94, 0.88, 0.82, 0.76].some((groesse) => {
      seite.style.setProperty('--groesse', groesse);
      return text.scrollHeight <= text.clientHeight + 1;
    });
    // Notlösung für extrem lange Texte: Dieser Teil lässt sich dann scrollen.
    text.classList.toggle('scrollt', !passt);
  }
}
