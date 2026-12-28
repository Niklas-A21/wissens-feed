// Der Feed: zeigt eine Runde Karten, merkt sich die Stelle und endet mit „Fertig für jetzt“.
import { baue } from './dom.js';
import { baueKarte, passeSchriftAn } from './karte.js';
import { alleKarten } from './karten.js';
import { datenZu, merkeZurKarte } from './nutzerdaten.js';
import { waehleRunde } from './runde.js';
import { lies, speichere } from './speicher.js';
import { faerbeStatusleiste } from './statusleiste.js';

const feed = document.querySelector('#feed');

// Die laufende Runde wird gespeichert. Schließt iOS die App, geht es an derselben Stelle
// weiter, statt dass heimlich eine neue Runde beginnt.
// Felder: karten (ids), position, gezeigt (ids), umgedreht (ids), fertig
let runde = null;

export async function starteFeed() {
  beobachter.observe(feed);
  // Beim Zurückwechseln in den Bereich kann der Browser die Scrollposition vergessen haben.
  document.addEventListener('bereichswechsel', () => {
    if (runde && !feed.closest('.bereich').hidden) springeZu(runde.position);
  });

  const karten = await alleKarten();
  runde = (await lies('einstellungen', 'runde')) ?? null;
  const vorhanden = new Set(karten.map((karte) => karte.id));
  const nochDa = runde?.karten.filter((id) => vorhanden.has(id)) ?? [];

  if (runde?.fertig) zeigeSeiten([baueStartseite()]);
  else if (runde && nochDa.length === runde.karten.length) zeigeRunde(karten);
  else await neueRunde();
}

async function neueRunde() {
  const karten = await alleKarten();
  const auswahl = waehleRunde(karten, datenZu).karten;
  if (auswahl.length === 0) {
    runde = null;
    zeigeSeiten([baueEndseite('Noch nichts da', 'Gerade gibt es keine Karten für dich. Schau später nochmal vorbei.')]);
    return;
  }
  runde = { name: 'runde', karten: auswahl.map((karte) => karte.id), position: 0, gezeigt: [], umgedreht: [], fertig: false };
  zeigeRunde(karten);
}

function zeigeRunde(karten) {
  const nachId = new Map(karten.map((karte) => [karte.id, karte]));
  const seiten = runde.karten.map((id, i) =>
    baueKarte(nachId.get(id), `${i + 1} von ${runde.karten.length}`, (umgedreht) => {
      if (umgedreht && !runde.umgedreht.includes(id)) {
        runde.umgedreht.push(id);
        sichere(merkeZurKarte(id, { umgedreht: true }), speichereRunde());
      }
      markiereSichtbareFlaeche();
    }));
  zeigeSeiten([...seiten, baueEndseite('Fertig für jetzt', '')]);
}

function zeigeSeiten(seiten) {
  feed.replaceChildren(...seiten);
  seiten.forEach(passeSchriftAn);
  springeZu(runde?.fertig ? 0 : (runde?.position ?? 0));
  wache.disconnect();
  seiten.forEach((seite) => wache.observe(seite));
}

function springeZu(position) {
  feed.scrollTo({ top: position * feed.clientHeight, behavior: 'instant' });
  markiereSichtbareFlaeche(position);
}

// Meldet, welche Seite gerade den Bildschirm füllt.
const wache = new IntersectionObserver((eintraege) => {
  for (const eintrag of eintraege) {
    if (eintrag.isIntersecting) seiteErreicht([...feed.children].indexOf(eintrag.target));
  }
}, { root: feed, threshold: 0.6 });

function seiteErreicht(position) {
  markiereSichtbareFlaeche(position);
  if (!runde || runde.fertig) return;
  runde.position = position;

  const id = runde.karten[position];
  if (id && !runde.gezeigt.includes(id)) {
    runde.gezeigt.push(id);
    sichere(merkeZurKarte(id, { zuletztGezeigt: Date.now(), anzahlGezeigt: (datenZu(id)?.anzahlGezeigt ?? 0) + 1 }));
  }
  if (position === runde.karten.length) beendeRunde();
  sichere(speichereRunde());
}

function beendeRunde() {
  runde.fertig = true;
  const gemerkt = runde.karten.filter((id) => datenZu(id)?.gemerkt).length;
  const teile = [
    runde.umgedreht.length > 0 && `${runde.umgedreht.length} umgedreht`,
    gemerkt > 0 && `${gemerkt} gemerkt`,
  ].filter(Boolean);
  const anzahl = runde.karten.length === 1 ? '1 Karte' : `${runde.karten.length} Karten`;
  feed.lastElementChild.querySelector('.zusammenfassung').textContent =
    `${[`${anzahl} angesehen`, ...teile].join(', ')}. Leg das Handy ruhig weg, die nächste Runde läuft nicht davon.`;
  sichere(ergaenzeRundenknopf(feed.lastElementChild));
}

function baueEndseite(titel, text) {
  return baue('section', { class: 'platz ruhe' },
    baue('h2', {}, titel),
    baue('p', { class: 'zusammenfassung' }, text));
}

// Beim Öffnen der App, wenn die letzte Runde schon fertig war.
function baueStartseite() {
  const seite = baueEndseite('Schön, dass du da bist', 'Lust auf eine Runde? Danach ist wieder Schluss.');
  sichere(ergaenzeRundenknopf(seite));
  return seite;
}

// Eine neue Runde beginnt nur, wenn du das hier antippst.
async function ergaenzeRundenknopf(seite) {
  const { karten, nochmal } = waehleRunde(await alleKarten(), datenZu);
  if (karten.length === 0) return;
  if (nochmal) seite.append(baue('p', { class: 'leise' }, 'Neue Karten gibt es gerade nicht.'));
  seite.append(baue('button', { type: 'button', class: 'gross', klick: () => sichere(neueRunde()) },
    nochmal ? 'Karten nochmal ansehen' : 'Neue Runde'));
}

const speichereRunde = () => speichere('einstellungen', [runde]);

// Speichern läuft im Hintergrund. Klappt es nicht, soll der Feed trotzdem weiterlaufen.
function sichere(...vorgaenge) {
  Promise.all(vorgaenge).catch((fehler) => console.error(fehler));
}

// Sagt der Statusleiste, ob oben gerade die Themenfarbe oder Papier zu sehen ist.
function markiereSichtbareFlaeche(position = runde?.position ?? 0) {
  feed.querySelector('[data-statusfarbe]')?.removeAttribute('data-statusfarbe');
  const dreher = feed.children[position]?.querySelector('.dreher');
  if (dreher && !dreher.classList.contains('umgedreht')) dreher.querySelector('.vorne').dataset.statusfarbe = '';
  faerbeStatusleiste();
}

// Ändert sich die Größe (z. B. Drehen des Geräts), passen wir die Schrift neu an.
const beobachter = new ResizeObserver(() => {
  if (feed.clientHeight > 0) [...feed.children].forEach(passeSchriftAn);
});
