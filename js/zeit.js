// „Wie viel Zeit hast du?“: direkt zu etwas Passendem, ohne sich erst durch Karten zu wischen.
import { oeffneBlatt } from './blatt.js';
import { baue } from './dom.js';
import { oeffneLeseansicht } from './leseansicht.js';
import { datenZu } from './nutzerdaten.js';
import { baueOriginalLink } from './original.js';
import { berechneProfil } from './profil.js';
import { baueZeile, faerbeZeile, zeilenInhalt } from './zeile.js';

const ZEITEN = [5, 10, 20]; // Minuten
const VORSCHLAEGE = 3;

export function baueZeitwahl(karten) {
  return baue('div', { class: 'zeitwahl', role: 'group', 'aria-label': 'Wie viel Zeit hast du zum Lesen?' },
    baue('span', {}, 'Zeit zum Lesen?'),
    ...ZEITEN.map((minuten) => baue('button', { type: 'button', klick: () => zeigeVorschlaege(karten, minuten) }, `${minuten} Min`)));
}

// Was von dieser Karte passt in die Zeit? Am liebsten das Original, sonst die Erklärung.
function passendes(karte, minuten) {
  const daten = datenZu(karte.id);
  if (daten.bewertung === 'weniger') return null;
  const original = karte.source?.minutes;
  if (original && original <= minuten && !daten.originalGelesen) return { karte, was: 'original', dauer: original };
  const erklaerung = karte.explanation.minutes;
  if (erklaerung && erklaerung <= minuten && !daten.erklaerungGelesen) return { karte, was: 'erklaerung', dauer: erklaerung };
  return null;
}

export function waehlePassende(karten, minuten) {
  const profil = berechneProfil(karten);
  const gewicht = ({ karte, dauer }) => (profil.get(karte.topic)?.gewicht ?? 1) * (datenZu(karte.id).spaeter ? 4 : 1) * (dauer / minuten) ** 2;
  const sortiert = karten.map((karte) => passendes(karte, minuten)).filter(Boolean)
    .map((vorschlag) => ({ ...vorschlag, los: Math.random() ** (1 / gewicht(vorschlag)) }))
    .sort((a, b) => b.los - a.los);
  // Zuerst aus jedem Thema nur einer, damit die Auswahl abwechslungsreich ist.
  const erste = sortiert.filter(({ karte }, i) => sortiert.findIndex((anderer) => anderer.karte.topic === karte.topic) === i);
  return [...erste, ...sortiert.filter((vorschlag) => !erste.includes(vorschlag))].slice(0, VORSCHLAEGE);
}

function zeigeVorschlaege(karten, minuten) {
  const liste = baue('div', { class: 'vorschlaege' });
  const fuelle = () => liste.replaceChildren(...waehlePassende(karten, minuten).map(baueVorschlag));
  const baueVorschlag = ({ karte, was, dauer }) => {
    const angaben = [`${was === 'original' ? 'Original' : 'Erklärung'}, ${dauer} Min`, datenZu(karte.id).spaeter ? 'Aufgehoben' : karte.topic];
    if (was === 'erklaerung') return baueZeile(karte, angaben, () => { schliesse(); oeffneLeseansicht(karte); });
    const zeile = baueOriginalLink(karte, 'zeile', zeilenInhalt(karte, angaben));
    faerbeZeile(zeile, karte);
    return zeile;
  };
  fuelle();
  const auswahl = karten.filter((karte) => passendes(karte, minuten)).length;
  const schliesse = oeffneBlatt({
    titel: `Das passt in ${minuten} Minuten`,
    text: auswahl === 0 ? 'Dafür habe ich gerade nichts Neues. Probier eine längere Zeit.' : '',
    inhalt: [liste, auswahl > VORSCHLAEGE && baue('button', { type: 'button', class: 'textknopf', klick: fuelle }, 'Andere Vorschläge')].filter(Boolean),
  });
}
