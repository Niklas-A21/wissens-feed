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
import { FAKTEN_PRO_RUNDE, FRISCH_NACH_MINUTEN, KARTEN_PRO_WORT, UEBERRASCHUNG_JEDE } from './konfiguration.js';
import { startBackup } from './mehr.js';
import { zeichneMotiv } from './motive.js';
import { datenZu, istEigen, istGelesen, merkeZurKarte } from './nutzerdaten.js';
import { baueOriginalLink } from './original.js';
import { berechneProfil } from './profil.js';
import { mitFrischemAnfang, waehleRunde } from './runde.js';
import { lies, speichere } from './speicher.js';
import { offenesSpiel } from './spiel.js';
import { setzeQuizkarten } from './spiel-quiz.js';
import { baueSpielseite } from './spielen.js';
import { texteVon } from './sprache.js';
import { faerbeStatusleiste } from './statusleiste.js';
import { faerbe } from './themen.js';
import { fuerDieRunde, holeWiederholung, inhaltVon, legeWiederholungenAn } from './wiederholungen.js';
import { holeWort, merkeGezeigt, waehleWoerter } from './woerter.js';
import { baueWortseite } from './wortseite.js';
import { erinnerungFaellig, istGewuenscht, neueWuensche } from './wuensche.js';
import { oeffneWunschfeld } from './wunschfeld.js';
import { baueZeitwahl } from './zeit.js';

const feed = document.querySelector('#feed');
const fortschritt = document.querySelector('#fortschritt');

// Beim Öffnen der App beginnt eine frische Runde mit einer anderen ersten Karte. Nur wer gerade einen
// Originalartikel offen hatte, kommt an derselben Stelle wieder heraus. Dafür wird die Runde gespeichert.
// Felder: plaetze ([{ typ: "karte", "frage", "fakten", "wort", "wuensche" oder "spiel", id, anlass, ids }]), position, gezeigt (ids), fertig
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

  document.addEventListener('visibilitychange', frischeAuf);

  await merkeKarten();
  runde = einstellungen.offenesOriginal ? await lies('einstellungen', 'runde') : null;
  if (runde && !runde.fertig && runde.plaetze?.every(gibtEs)) zeigeRunde();
  else await neueRunde();
}

// Lag die App eine Weile im Hintergrund, fühlt sich das Zurückkommen an wie neu geöffnet.
let wegSeit = null;
function frischeAuf() {
  if (document.hidden) {
    wegSeit = Date.now();
    return;
  }
  const lange = wegSeit && Date.now() - wegSeit > FRISCH_NACH_MINUTEN * 60 * 1000;
  wegSeit = null;
  // Wer gerade liest, schreibt oder spielt, wird nicht unterbrochen.
  if (lange && !document.querySelector('.lese, .blatt, .spiel')) sichere(neueRunde());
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
  if (['spiel', 'wuensche'].includes(typ)) return true;
  if (typ === 'wort') return Boolean(holeWort(id));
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
    groesse: einstellungen.kartenProRunde,
    gewuenscht: ({ wish }) => Boolean(wish) && istGewuenscht(wish),
    ueberraschung: rundenNr % UEBERRASCHUNG_JEDE === 0,
  });
}

async function neueRunde() {
  await merkeKarten();
  const rundenNr = einstellungen.rundenNr + 1;
  const auswahl = mitFrischemAnfang(waehle(rundenNr).auswahl, einstellungen.letzteErste);
  const plaetze = auswahl.map(({ karte, anlass }) => ({ typ: 'karte', id: karte.id, anlass }));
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

  // Das erste Wort nach der zweiten Karte, die anderen gleichmäßig über die Runde verteilt.
  if (einstellungen.woerter) {
    const ids = waehleWoerter(rundenNr, Math.ceil(auswahl.length / KARTEN_PRO_WORT));
    const abstand = Math.floor(plaetze.length / ids.length);
    ids.map((id, i) => [2 + i * abstand, id]).reverse().forEach(([stelle, id]) => plaetze.splice(stelle, 0, { typ: 'wort', id }));
  }

  // Haben sich Wünsche angesammelt, die noch nicht bei Claude waren? Ein Hinweis, dann ein paar Tage Ruhe.
  if (erinnerungFaellig([...nachId.values()])) plaetze.splice(Math.min(3, plaetze.length), 0, { typ: 'wuensche', id: 'wuensche' });

  // Zum Abschluss ein Spiel, falls heute noch eins offen ist.
  if (offenesSpiel()) plaetze.push({ typ: 'spiel', id: 'spiel' });

  sichere(setze({ rundenNr, letzteErste: [auswahl[0].karte.id, ...einstellungen.letzteErste].slice(0, 5) }));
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
  if (typ === 'wuensche') return baueErinnerung();
  if (typ === 'wort') return baueWortseite(id, () => setTimeout(weiter, 700));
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
  // Gesehen ist eine Karte erst, wenn du weiterwischst. Kurz die App zu öffnen, verbraucht also nichts.
  runde.plaetze.slice(0, position).forEach(merkeGesehen);
  if (platz?.typ === 'wuensche') sichere(setze({ wunschErinnertAm: Date.now() }));
  if (!platz) {
    runde.fertig = true;
    fuelleRuheseite(feed.lastElementChild, false);
  }
  sichere(speichere('einstellungen', [runde]));
}

function merkeGesehen({ typ, id }) {
  if (!['karte', 'wort'].includes(typ) || runde.gezeigt.includes(id)) return;
  runde.gezeigt.push(id);
  if (typ === 'wort') sichere(merkeGezeigt(id));
  else sichere(merkeZurKarte(id, { zuletztGezeigt: Date.now() }));
}

// Die sichtbare Karte bekommt "aktiv" (dann bewegt sich ihr Bild) und färbt die Statusleiste.
function hebeHervor(position) {
  [...feed.children].forEach((seite, i) => {
    seite.classList.toggle('aktiv', i === position);
    seite.querySelector('.bild, .wort-kopf')?.toggleAttribute('data-statusfarbe', i === position);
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
  const text = !amAnfang ? 'Das war deine Runde. Leg das Handy ruhig weg. Was du weggewischt hast, kommt bald wieder.'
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
    baue('button', { type: 'button', class: 'textknopf', klick: oeffneWunschfeld }, 'Worüber willst du mehr wissen?'),
    backupWaereGut() && baue('button', { type: 'button', class: 'textknopf', klick: startBackup }, 'Notizen und Stellen mal wieder sichern?'),
  ].filter(Boolean));
}

function baueErinnerung() {
  const wuensche = neueWuensche([...nachId.values()]);
  const weitere = wuensche.length - 3;
  const seite = baue('section', { class: 'platz ruhe' }, baue('div', { class: 'bild' }, zeichneMotiv('lampe')), baue('div', { class: 'ruhe-text' },
    baue('h2', {}, 'Noch neugierig?'),
    baue('ul', { class: 'erinnerung' }, ...wuensche.slice(0, 3).map(({ titel }) => baue('li', {}, titel)), weitere > 0 && baue('li', { class: 'leise' }, weitere === 1 ? 'und 1 weiterer Wunsch' : `und ${weitere} weitere`)),
    baue('p', {}, 'Das wolltest du wissen. Schick die Liste an Claude, dann werden Karten daraus. Oder wisch einfach weiter.'),
    baue('button', { type: 'button', class: 'gross voll', klick: oeffneWunschfeld }, 'Ansehen und schicken')));
  faerbe(seite, 'Wissenschaft');
  return seite;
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
