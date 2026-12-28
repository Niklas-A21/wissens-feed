// Baut eine Karte mit Vorder- und Rückseite und kümmert sich ums Umdrehen.
import { baue, melde, symbol } from './dom.js';
import { datenZu, merkeZurKarte } from './nutzerdaten.js';
import { faerbe } from './themen.js';

const HINWEISE = { einseitig: 'Einseitige Perspektive' };

// zaehler: z. B. "2 von 8". beimDrehen(istUmgedreht) wird nach jedem Umdrehen aufgerufen.
export function baueKarte(karte, zaehler, beimDrehen) {
  const vorne = baueVorderseite(karte, zaehler);
  const hinten = baueRueckseite(karte);
  hinten.inert = true; // Die verdeckte Seite ist nicht antippbar.

  const dreher = baue('div', { class: 'dreher' }, vorne, hinten);
  const platz = baue('article', { class: 'platz', 'aria-label': karte.title }, dreher);
  faerbe(platz, karte.topic);

  dreher.addEventListener('click', (ereignis) => {
    // Knöpfe und Links haben ihre eigene Aufgabe, alles andere dreht die Karte.
    if (ereignis.target.closest('a, button:not([data-drehen])')) return;
    const umgedreht = dreher.classList.toggle('umgedreht');
    vorne.inert = umgedreht;
    hinten.inert = !umgedreht;
    beimDrehen(umgedreht);
  });
  return platz;
}

function baueVorderseite(karte, zaehler) {
  return baue('div', { class: 'seite vorne' },
    baue('header', { class: 'kopf' },
      baue('p', {}, baue('strong', {}, karte.topic), karte.subtopic ? ` · ${karte.subtopic}` : ''),
      baue('p', {}, zaehler)),
    baue('div', { class: 'karte-text' },
      baue('p', { class: 'art' }, karte.typeLabel),
      baue('h2', {}, karte.title),
      baue('ul', { class: 'punkte' }, ...karte.bullets.map((punkt) => baue('li', {}, punkt))),
      baue('ul', { class: 'chips' }, ...chips(karte).map((chip) => baue('li', {}, chip)))),
    baue('footer', { class: 'fuss' },
      bewertungsknopf(karte.id, 'weniger', 'Weniger davon'),
      baue('button', { type: 'button', class: 'drehhinweis', 'data-drehen': '' }, symbol('drehen'), 'Tippen zum Umdrehen'),
      bewertungsknopf(karte.id, 'mehr', 'Mehr davon')));
}

function baueRueckseite(karte) {
  return baue('div', { class: 'seite hinten' },
    baue('header', { class: 'kopf' },
      baue('p', {}, karte.title),
      baue('button', { type: 'button', class: 'nur-symbol', 'data-drehen': '', 'aria-label': 'Zurückdrehen' }, symbol('drehen'))),
    baue('div', { class: 'karte-text' },
      baue('h2', {}, 'Worum geht’s?'),
      baue('p', { class: 'klappentext' }, karte.blurb)),
    baue('div', { class: 'wege' },
      baue('button', { type: 'button', class: 'gross voll', klick: () => melde('Die Erklärung kommt im nächsten Schritt.') }, 'Ausführlich erklärt'),
      karte.source &&
        baue('a', { class: 'gross', href: karte.source.url, target: '_blank', rel: 'noopener noreferrer' }, 'Originalartikel lesen', symbol('extern'))),
    baue('footer', { class: 'fuss' },
      bewertungsknopf(karte.id, 'weniger', 'Weniger davon'),
      baue('button', { type: 'button', class: 'klein', klick: () => melde('Notizen kommen in einem der nächsten Schritte.') }, symbol('notiz'), 'Notiz'),
      merkknopf(karte.id),
      bewertungsknopf(karte.id, 'mehr', 'Mehr davon')));
}

function chips(karte) {
  const { source, explanation, flags } = karte;
  return [
    source?.minutes && `Original ${source.minutes} Min`,
    explanation.minutes && `Erklärung ${explanation.minutes} Min`,
    source && (source.paywall ? 'Paywall' : 'Frei lesbar'),
    ...flags.map((hinweis) => (Object.hasOwn(HINWEISE, hinweis) ? HINWEISE[hinweis] : hinweis)),
  ].filter(Boolean);
}

// Die Bewertung steht vorne und hinten, beide Knöpfe zeigen immer denselben Stand.
function bewertungsknopf(id, wert, beschriftung) {
  const knopf = baue('button', { type: 'button', class: 'klein', 'data-bewertung': wert, 'aria-pressed': datenZu(id)?.bewertung === wert }, symbol(wert), beschriftung);
  knopf.addEventListener('click', () => {
    const neu = datenZu(id)?.bewertung === wert ? null : wert; // Nochmal tippen nimmt es zurück.
    speichere(id, { bewertung: neu });
    for (const anderer of knopf.closest('.platz').querySelectorAll('[data-bewertung]')) {
      anderer.setAttribute('aria-pressed', anderer.dataset.bewertung === neu);
    }
    if (neu) melde(neu === 'mehr' ? 'Davon zeige ich dir mehr.' : 'Diese Karte bleibt erstmal weg.');
  });
  return knopf;
}

function merkknopf(id) {
  const knopf = baue('button', { type: 'button', class: 'klein', 'aria-pressed': datenZu(id)?.gemerkt === true }, symbol('merken'), 'Merken');
  knopf.addEventListener('click', () => {
    const gemerkt = !datenZu(id)?.gemerkt;
    speichere(id, { gemerkt });
    knopf.setAttribute('aria-pressed', gemerkt);
    melde(gemerkt ? 'Gemerkt' : 'Nicht mehr gemerkt');
  });
  return knopf;
}

function speichere(id, neu) {
  merkeZurKarte(id, neu).catch((fehler) => {
    console.error(fehler);
    melde('Das konnte leider nicht gespeichert werden.');
  });
}

// Lange Texte werden schrittweise verkleinert, bis sie auf den Bildschirm passen.
export function passeSchriftAn(platz) {
  for (const seite of platz.querySelectorAll('.seite')) {
    const text = seite.querySelector('.karte-text');
    if (!text) continue;
    text.classList.remove('scrollt');
    const passt = [1, 0.93, 0.86, 0.8, 0.74].some((groesse) => {
      seite.style.setProperty('--groesse', groesse);
      return text.scrollHeight <= text.clientHeight + 1;
    });
    // Notlösung für extrem lange Texte: Dieser Teil lässt sich dann scrollen.
    text.classList.toggle('scrollt', !passt);
  }
}
