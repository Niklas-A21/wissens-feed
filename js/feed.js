// Der Feed: zeigt eine Runde Karten, merkt sich die Stelle und endet mit „Fertig für jetzt“.
import { backupWaereGut } from './backup.js';
import { oeffneBlatt } from './blatt.js';
import { baue, symbol } from './dom.js';
import { einstellungen, setze } from './einstellungen.js';
import { holeFakt, urteilZu, waehleFakten } from './fakten.js';
import { baueFaktenstapel } from './faktenstapel.js';
import { baueFragenkarte } from './fragenkarte.js';
import { baueKartenzeile, vorbeigewischte } from './gemerkt.js';
import { baueKarte, passeSchriftAn } from './karte.js';
import { alleKarten } from './karten.js';
import { FAKTEN_PRO_RUNDE, UEBERRASCHUNG_JEDE } from './konfiguration.js';
import { startBackup } from './mehr.js';
import { zeichneMotiv } from './motive.js';
import { datenZu, istEigen, istGelesen, merkeZurKarte } from './nutzerdaten.js';
import { baueOriginalLink } from './original.js';
import { berechneProfil } from './profil.js';
import { waehleRunde } from './runde.js';
import { lies, speichere } from './speicher.js';
import { offenesSpiel } from './spiel.js';
import { setzeQuizkarten } from './spiel-quiz.js';
import { baueSpielseite } from './spielen.js';
import { texteVon } from './sprache.js';
import { faerbeStatusleiste } from './statusleiste.js';
import { faerbe } from './themen.js';
import { fuerDieRunde, holeWiederholung, inhaltVon, legeWiederholungenAn } from './wiederholungen.js';
import { istGewuenscht } from './wuensche.js';
import { baueZeitwahl } from './zeit.js';

const feed = document.querySelector('#feed');
const fortschritt = document.querySelector('#fortschritt');

// Die laufende Runde wird gespeichert. Schließt iOS die App, geht es an derselben Stelle
// weiter, statt dass heimlich eine neue Runde beginnt.
// Felder: plaetze ([{ typ: "karte", "frage", "fakten" oder "spiel", id, anlass, ids }]), position, gezeigt (ids), fertig
let runde = null;
let nachId = new Map(); // Alle Karten, nach id

export async function starteFeed() {
  groessenwache.observe(feed);
  // Beim Zurückwechseln in den Bereich kann der Browser die Scrollposition vergessen haben.
  document.addEventListener('bereichswechsel', () => {
    if (feed.closest('.bereich').hidden) return;
    springeZu(feed.children.length === 1 ? 0 : runde.position);
    if (istPause()) sichere(uebernimmNeueKarten()); // Vielleicht wurden gerade Karten importiert.
  });
  document.addEventListener('sprachwechsel', zeichneNeu);
  document.addEventListener('leseansichtzu', zeichneNeu);
  document.addEventListener('spielzu', () => {
    zeichneNeu();
    if (istPause()) fuelleRuheseite(feed.lastElementChild, feed.children.length === 1);
  });

  await merkeKarten();
  runde = (await lies('einstellungen', 'runde')) ?? null;
  if (runde?.plaetze?.every(gibtEs)) {
    if (runde.fertig) zeigeSeiten([baueRuheseite(true)]);
    else zeigeRunde();
  } else await neueRunde();
}

// Gerade läuft keine Runde, zu sehen ist die ruhige Seite davor oder danach.
const istPause = () => !runde || runde.fertig;

// Wurden Karten der laufenden Runde gerade aktualisiert, zeigen wir gleich die neue Fassung.
export async function uebernimmNeueKarten() {
  const vorher = nachId;
  await merkeKarten();
  if (istPause()) return fuelleRuheseite(feed.lastElementChild, feed.children.length === 1);
  const geaendert = runde.plaetze.some(({ id }) => JSON.stringify(vorher.get(id)) !== JSON.stringify(nachId.get(id)));
  if (geaendert) zeichneNeu();
}

async function merkeKarten() {
  nachId = new Map((await alleKarten()).map((karte) => [karte.id, karte]));
  setzeQuizkarten([...nachId.values()]);
  // Auch zu früher Gelesenem gehören inzwischen Begriffe. Vorhandene Fragen bleiben, wie sie sind.
  for (const karte of nachId.values()) if (istGelesen(datenZu(karte.id))) legeWiederholungenAn(karte);
}

const gibtEs = ({ typ, id, ids }) => {
  if (typ === 'fakten') return ids.some(holeFakt);
  if (typ === 'spiel') return true;
  if (typ === 'karte') return nachId.has(id);
  const frage = holeWiederholung(id);
  return Boolean(frage && inhaltVon(frage, nachId.get(frage.karte)));
};

function waehle(rundenNr) {
  const karten = [...nachId.values()];
  const profil = berechneProfil(karten);
  return waehleRunde({
    karten: karten.filter(({ id }) => !istEigen(datenZu(id))), datenZu, // Deine eigenen Einträge kennst du schon.
    gewichtVon: (thema) => profil.get(thema)?.gewicht ?? 1,
    groesse: einstellungen.rundengroesse,
    gewuenscht: ({ wish }) => Boolean(wish) && istGewuenscht(wish),
    ueberraschung: rundenNr % UEBERRASCHUNG_JEDE === 0,
  });
}

async function neueRunde() {
  await merkeKarten();
  const rundenNr = einstellungen.rundenNr + 1;
  const plaetze = waehle(rundenNr).auswahl.map(({ karte, anlass }) => ({ typ: 'karte', id: karte.id, anlass }));
  if (plaetze.length === 0) {
    runde = null;
    zeigeSeiten([baueRuheseite(true)]);
    return;
  }
  // „Weißt du noch?“: eine Karte ungefähr in der Mitte, die zweite gegen Ende.
  const fragen = einstellungen.wiederholungen ? fuerDieRunde(({ id }) => gibtEs({ typ: 'frage', id })) : [];
  const mitte = Math.ceil(plaetze.length / 2);
  fragen.forEach(({ id }, i) => plaetze.splice(i === 0 ? mitte : plaetze.length - 1, 0, { typ: 'frage', id }));

  // Ein kleiner Stapel Fakten als Abwechslung, nach der dritten Karte.
  if (einstellungen.fakten) {
    const profil = berechneProfil([...nachId.values()]);
    const ids = waehleFakten(FAKTEN_PRO_RUNDE, (thema) => profil.get(thema)?.gewicht ?? 1);
    if (ids.length > 0) plaetze.splice(3, 0, { typ: 'fakten', id: 'fakten', ids });
  }

  // Zum Abschluss ein Spiel, falls heute noch eins offen ist.
  if (offenesSpiel()) plaetze.push({ typ: 'spiel', id: 'spiel' });

  sichere(setze({ rundenNr }));
  runde = { name: 'runde', plaetze, position: 0, gezeigt: [], fertig: false };
  zeigeRunde();
}

function zeigeRunde() {
  zeigeSeiten([...runde.plaetze.map((platz) => bauePlatz(platz)), baueRuheseite(false)]);
}

function bauePlatz({ typ, id, anlass, ids }, umgedreht = false) {
  if (typ === 'fakten') {
    // Ist der Stapel leer, geht es kurz danach von selbst weiter, außer du bist schon woanders.
    const seite = baueFaktenstapel(ids, () => setTimeout(() => {
      if (seite.classList.contains('aktiv') && ids.every(urteilZu)) weiter();
    }, 1100));
    return seite;
  }
  if (typ === 'spiel') return baueSpielseite();
  if (typ === 'frage') {
    const frage = holeWiederholung(id);
    return baueFragenkarte(frage, nachId.get(frage.karte), () => setTimeout(weiter, 500));
  }
  return baueKarte(nachId.get(id), {
    anlass, umgedreht,
    beimDrehen: (hinten) => {
      if (hinten && !datenZu(id).umgedreht) sichere(merkeZurKarte(id, { umgedreht: true }));
    },
  });
}

// Baut die Karten neu, ohne dass sich Position oder umgedrehte Seiten ändern.
function zeichneNeu() {
  if (istPause()) return;
  runde.plaetze.forEach((platz, i) => {
    if (platz.typ !== 'karte' && platz.typ !== 'spiel') return;
    const alt = feed.children[i];
    const neu = bauePlatz(platz, alt.querySelector('.dreher')?.classList.contains('umgedreht'));
    neu.classList.toggle('aktiv', alt.classList.contains('aktiv'));
    seitenwache.unobserve(alt);
    alt.replaceWith(neu);
    passeSchriftAn(neu);
    seitenwache.observe(neu);
  });
  springeZu(runde.position);
}

function zeigeSeiten(seiten) {
  seitenwache.disconnect();
  feed.replaceChildren(...seiten);
  fortschritt.replaceChildren(...(seiten.length > 1 ? seiten.slice(1).map(() => baue('i')) : []));
  seiten.forEach(passeSchriftAn);
  springeZu(istPause() ? 0 : runde.position);
  seiten.forEach((seite) => seitenwache.observe(seite));
}

function springeZu(position) {
  feed.scrollTo({ top: position * feed.clientHeight, behavior: 'instant' });
  hebeHervor(Math.min(position, feed.children.length - 1));
}

const weiter = () => feed.scrollBy({ top: feed.clientHeight, behavior: 'smooth' });

// Meldet, welche Seite gerade den Bildschirm füllt.
const seitenwache = new IntersectionObserver((eintraege) => {
  for (const eintrag of eintraege) {
    if (eintrag.isIntersecting) seiteErreicht([...feed.children].indexOf(eintrag.target));
  }
}, { root: feed, threshold: 0.6 });

function seiteErreicht(position) {
  hebeHervor(position);
  if (istPause()) return;
  runde.position = position;
  const platz = runde.plaetze[position];
  if (platz?.typ === 'karte' && !runde.gezeigt.includes(platz.id)) {
    runde.gezeigt.push(platz.id);
    sichere(merkeZurKarte(platz.id, { zuletztGezeigt: Date.now(), anzahlGezeigt: (datenZu(platz.id).anzahlGezeigt ?? 0) + 1 }));
  }
  if (!platz) {
    runde.fertig = true;
    fuelleRuheseite(feed.lastElementChild, false);
  }
  sichere(speichere('einstellungen', [runde]));
}

// Die sichtbare Karte bekommt "aktiv" (dann bewegt sich ihr Bild) und färbt die Statusleiste.
function hebeHervor(position) {
  [...feed.children].forEach((seite, i) => {
    seite.classList.toggle('aktiv', i === position);
    seite.querySelector('.bild')?.toggleAttribute('data-statusfarbe', i === position);
  });
  [...fortschritt.children].forEach((strich, i) => strich.classList.toggle('voll', i <= position));
  faerbeStatusleiste();
}

// Die ruhige Seite vor und nach einer Runde. Der Inhalt kommt erst, wenn du dort ankommst,
// damit er zum aktuellen Stand passt.
function baueRuheseite(amAnfang) {
  const seite = baue('section', { class: 'platz ruhe' }, baue('div', { class: 'bild' }, zeichneMotiv('feierabend')), baue('div', { class: 'ruhe-text' }));
  faerbe(seite, 'Psychologie');
  if (amAnfang) fuelleRuheseite(seite, true);
  return seite;
}

function fuelleRuheseite(seite, amAnfang) {
  const { auswahl, nochmal } = waehle(1);
  const text = !amAnfang ? 'Das war deine Runde. Leg das Handy ruhig weg. Was du weggewischt hast, kommt in ein paar Tagen wieder.'
    : auswahl.length === 0 ? 'Gerade gibt es keine Karten für dich.'
    : nochmal ? 'Neue Karten gibt es gerade nicht. Du kannst dir die bekannten nochmal ansehen.'
    : 'Lust auf eine Runde? Danach ist wieder Schluss.';
  seite.querySelector('.ruhe-text').replaceChildren(...[
    baue('h2', {}, amAnfang ? 'Schön, dass du da bist' : 'Fertig für jetzt'),
    baue('p', {}, text),
    !amAnfang && baueVorbeiknopf(),
    baueLesetipp(),
    nachId.size > 0 && baueZeitwahl([...nachId.values()]),
    // Eine neue Runde beginnt nur, wenn du das hier antippst.
    auswahl.length > 0 && baue('button', { type: 'button', class: amAnfang ? 'gross voll' : 'gross', klick: () => sichere(neueRunde()) }, nochmal ? 'Karten nochmal ansehen' : 'Neue Runde'),
    backupWaereGut() && baue('button', { type: 'button', class: 'textknopf', klick: startBackup }, 'Notizen und Stellen mal wieder sichern?'),
  ].filter(Boolean));
}

// Doch neugierig auf etwas von eben? Hier geht es zurück, ohne bis zur nächsten Runde zu warten.
function baueVorbeiknopf() {
  const vonEben = vorbeigewischte(runde.gezeigt.map((id) => nachId.get(id)).filter(Boolean));
  if (vonEben.length === 0) return null;
  return baue('button', { type: 'button', class: 'gross', klick: () => oeffneBlatt({
    titel: 'Eben weggewischt', text: 'Später findest du sie auch unter „Mein Wissen“ bei „Gemerkt“.', inhalt: [baue('div', {}, ...vonEben.map(baueKartenzeile))],
  }) }, vonEben.length === 1 ? 'Die weggewischte Karte zeigen' : `Die ${vonEben.length} weggewischten zeigen`);
}

// Statt noch einer Runde: ein Artikel, den du dir aufgehoben hast. Der älteste zuerst.
function baueLesetipp() {
  const karte = [...nachId.values()].filter(({ id, source }) => source && datenZu(id).spaeter).sort((a, b) => datenZu(a.id).spaeter - datenZu(b.id).spaeter)[0];
  if (!karte) return null;
  return baueOriginalLink(karte, 'lesetipp', [
    baue('span', {},
      baue('small', {}, `Hast du ${karte.source.minutes ?? 'ein paar'} Minuten? Das wolltest du lesen:`),
      baue('strong', { lang: karte.source.language || 'de' }, texteVon(karte).titel)),
    symbol('extern')]);
}

// Speichern läuft im Hintergrund. Klappt es nicht, soll der Feed trotzdem weiterlaufen.
function sichere(vorgang) {
  vorgang.catch((fehler) => console.error(fehler));
}

// Ändert sich die Größe (z. B. Drehen des Geräts), passen wir die Schrift neu an.
const groessenwache = new ResizeObserver(() => {
  if (feed.clientHeight > 0) [...feed.children].forEach(passeSchriftAn);
});
