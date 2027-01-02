// Der Feed: zeigt eine Runde Karten, merkt sich die Stelle und endet mit „Fertig für jetzt“.
import { baueAuffrischung } from './auffrischung.js';
import { backupWaereGut } from './backup.js';
import { oeffneBlatt } from './blatt.js';
import { baue, symbol } from './dom.js';
import { einstellungen, setze } from './einstellungen.js';
import { holeFakt, istOffen, waehleFakten } from './fakten.js';
import { baueFaktenstapel } from './faktenstapel.js';
import { baueFragenkarte } from './fragenkarte.js';
import { setzeKarten } from './gelesenes.js';
import { baueKartenzeile, vorbeigewischte } from './gemerkt.js';
import { baueKarte, passeSchriftAn } from './karte.js';
import { holeRaetsel } from './raetsel.js';
import { baueRaetselkarte, waehleRaetsel } from './raetselkarte.js';
import { alleKarten } from './karten.js';
import { FAKTEN_PRO_RUNDE, KARTEN_PRO_AUFFRISCHUNG, KARTEN_PRO_WORT, NICHTS_DABEI_NACH, UEBERRASCHUNG_JEDE } from './konfiguration.js';
import { oeffneLustwahl } from './lust.js';
import { startBackup } from './mehr.js';
import { zeichneMotiv } from './motive.js';
import { datenZu, istEigen, istGelesen, merkeZurKarte } from './nutzerdaten.js';
import { baueOriginalLink } from './original.js';
import { berechneProfil } from './profil.js';
import { beiRueckkehr } from './rueckkehr.js';
import { mitFrischemAnfang, nachLust, ordneNeue, waehleRunde, WUNSCHHINWEIS } from './runde.js';
import { lies, speichere } from './speicher.js';
import { istTagesspielOffen } from './spiel.js';
import { baueSpielseite } from './spielen.js';
import { texteVon } from './sprache.js';
import { baueEinladung } from './staffelansicht.js';
import { holeStaffel, istBegonnen, lassRuhen, setzeFolgen, waehleStaffelplatz } from './staffeln.js';
import { faerbeStatusleiste } from './statusleiste.js';
import { faerbe } from './themen.js';
import { fuerDieRunde, gleicheAb, holeWiederholung, inhaltVon, istPlakat, mitgenommene, uebergangen } from './wiederholungen.js';
import { holeWort, merkeGezeigt, waehleWoerter } from './woerter.js';
import { baueWortseite } from './wortseite.js';
import { erinnerungFaellig, kartenZuWuenschen, nameVon, neueWuensche } from './wuensche.js';
import { oeffneWunschfeld } from './wunschfeld.js';
import { baueZeitwahl } from './zeit.js';

const feed = document.querySelector('#feed');
const fortschritt = document.querySelector('#fortschritt');

// Beim Öffnen der App beginnt eine frische Runde mit einer anderen ersten Karte. Nur wer gerade einen
// Originalartikel offen hatte, kommt an derselben Stelle wieder heraus. Dafür wird die Runde gespeichert.
// Felder: plaetze ([{ typ: "karte", "frage", "fakten", "wort", "raetsel", "staffel", "wuensche" oder "spiel", id, anlass, ids }]), position,
// gezeigt (ids), umgedreht (ids der Karten, die du in dieser Runde umgedreht hast), fertig, gemischt (false nach „Worauf hast du Lust?“)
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

  // Lag die App eine Weile im Hintergrund, beginnt eine neue Runde. Wer gerade liest, schreibt oder spielt, wird nicht unterbrochen.
  beiRueckkehr(() => !document.querySelector('.lese, .blatt, .spiel') && sichere(neueRunde()));

  await merkeKarten();
  runde = einstellungen.offenesOriginal ? await lies('einstellungen', 'runde') : null;
  if (runde && !runde.fertig && runde.plaetze?.every(gibtEs)) zeigeRunde();
  else await neueRunde();
}

// Gerade läuft keine Runde, zu sehen ist die ruhige Seite davor oder danach.
const istPause = () => !runde || runde.fertig;

// Wurden Karten der laufenden Runde gerade aktualisiert, zeigen wir gleich die neue Fassung.
export async function uebernimmNeueKarten() {
  const vorher = nachId;
  await merkeKarten();
  if (istPause()) return fuelleRuheseite(feed.lastElementChild, feed.children.length === 1);
  const geaendert = runde.plaetze.some(({ id }) => JSON.stringify(vorher.get(id)) !== JSON.stringify(nachId.get(id)));
  const getauscht = vorher.size > 0 && tauscheNeueEin([...nachId.values()].filter(({ id }) => !vorher.has(id) && darfInDieMischung(nachId.get(id))));
  if (geaendert || getauscht) zeichneNeu();
}

// Ganz neue Artikel sollen nicht bis zur nächsten Runde warten. Sie nehmen die Plätze von Karten ein,
// die noch nicht zu sehen waren. Die aktuelle und die nächste Seite bleiben, wie sie sind.
function tauscheNeueEin(neue) {
  if (neue.length === 0 || !runde.gemischt) return false; // Wer sich etwas Bestimmtes gewünscht hat, bekommt auch das.
  const gewuenschte = kartenZuWuenschen(neue);
  const frei = runde.plaetze.filter(({ typ, id, anlass }, i) => typ === 'karte' && i > runde.position + 1 && !anlass && !runde.gezeigt.includes(id) && !istUmgedreht(id));
  const reihenfolge = ordneNeue(neue, (karte) => gewuenschte.has(karte), frei.length);
  frei.slice(0, reihenfolge.length).forEach((platz, i) => {
    platz.id = reihenfolge[i].id;
    platz.anlass = gewuenschte.has(reihenfolge[i]) ? WUNSCHHINWEIS : 'Ganz neu';
  });
  return frei.length > 0;
}

async function merkeKarten() {
  nachId = new Map((await alleKarten()).map((karte) => [karte.id, karte]));
  setzeKarten([...nachId.values()]);
  setzeFolgen([...nachId.values()]);
  gleicheAb([...nachId.values()]);
}

const gibtEs = ({ typ, id, ids }) => {
  if (typ === 'fakten') return ids.some(holeFakt);
  if (['spiel', 'wuensche'].includes(typ)) return true;
  if (typ === 'wort') return Boolean(holeWort(id));
  if (typ === 'raetsel') return Boolean(holeRaetsel(id));
  if (typ === 'staffel') return Boolean(holeStaffel(id));
  if (typ === 'karte') return nachId.has(id);
  const frage = holeWiederholung(id);
  return Boolean(frage && inhaltVon(frage, nachId.get(frage.karte)));
};

// Deine eigenen Einträge kennst du schon, und die Folgen einer Staffel kommen der Reihe nach. Gelesene dürfen wiederkommen.
const darfInDieMischung = ({ id, series }) => !istEigen(datenZu(id)) && (!series || istGelesen(datenZu(id)));
const wahlkarten = () => [...nachId.values()].filter(darfInDieMischung);

function gewichte() {
  const profil = berechneProfil([...nachId.values()]);
  return (thema) => profil.get(thema)?.gewicht ?? 1;
}

function waehle(rundenNr) {
  const karten = wahlkarten();
  const passendZumWunsch = kartenZuWuenschen(karten);
  return waehleRunde({
    karten, datenZu,
    gewichtVon: gewichte(),
    groesse: einstellungen.kartenProRunde,
    gewuenscht: (karte) => passendZumWunsch.has(karte),
    ueberraschung: rundenNr % UEBERRASCHUNG_JEDE === 0,
  });
}

// Erst alles, was zu deiner Lust passt, danach geht es bunt weiter.
function waehleNachLust({ passt, anlass = '' }, rundenNr) {
  const groesse = einstellungen.kartenProRunde;
  const passende = nachLust({ karten: wahlkarten(), datenZu, passt, groesse, gewichtVon: gewichte() });
  const danach = waehle(rundenNr).auswahl.filter(({ karte }) => !passende.includes(karte)).slice(0, groesse - passende.length);
  return [
    ...mitFrischemAnfang(passende.map((karte) => ({ karte, anlass })), einstellungen.letzteErste),
    ...danach.map((platz, i) => (i === 0 ? { ...platz, anlass: 'Ab hier wieder gemischt' } : platz)),
  ];
}

// Nur Fakten, Wörter und etwas zum Auffrischen, für wenig Zeit oder einen müden Kopf.
function baueHaeppchen(rundenNr) {
  const fakten = waehleFakten(FAKTEN_PRO_RUNDE * 2, gewichte());
  const plaetze = waehleWoerter(rundenNr, 8).map((id) => ({ typ: 'wort', id }));
  [fakten.slice(0, FAKTEN_PRO_RUNDE), fakten.slice(FAKTEN_PRO_RUNDE)].forEach((ids, i) => {
    if (ids.length > 0) plaetze.splice(2 + i * 4, 0, { typ: 'fakten', id: 'fakten', ids });
  });
  return verteile(plaetze, gleichmaessig(waehleAuffrischungen(plaetze.length), plaetze.length));
}

const waehleLust = () => oeffneLustwahl(wahlkarten(), kartenZuWuenschen(wahlkarten()), (lust) => sichere(neueRunde(lust)));

// lust: was du unter „Worauf hast du Lust?“ angetippt hast, sonst leer. Siehe lust.js.
async function neueRunde(lust = null) {
  await merkeKarten();
  const rundenNr = einstellungen.rundenNr + 1;
  const auswahl = lust?.haeppchen ? [] : lust ? waehleNachLust(lust, rundenNr) : mitFrischemAnfang(waehle(rundenNr).auswahl, einstellungen.letzteErste);
  const plaetze = lust?.haeppchen ? baueHaeppchen(rundenNr) : baueMischung(auswahl, rundenNr, lust?.thema);
  if (plaetze.length === 0) {
    runde = null;
    zeigeSeiten([baueRuheseite(true)]);
    return;
  }

  // Höchstens ein Platz für eine Staffel: die nächste Folge oder eine Einladung. Wer nach Laune wählt, bekommt genau das.
  const staffelplatz = lust ? null : waehleStaffelplatz();
  if (staffelplatz) plaetze.splice(Math.min(staffelplatz.typ === 'staffel' ? 2 : 1, plaetze.length), 0, staffelplatz);

  // Haben sich Wünsche angesammelt, die noch nicht bei Claude waren? Ein Hinweis, dann ein paar Tage Ruhe.
  if (erinnerungFaellig([...nachId.values()])) plaetze.splice(Math.min(3, plaetze.length), 0, { typ: 'wuensche', id: 'wuensche' });

  // Zum Abschluss ein Spiel, falls heute noch eins offen ist.
  if (istTagesspielOffen()) plaetze.push({ typ: 'spiel', id: 'spiel' });

  const erste = auswahl.slice(0, 1).map(({ karte }) => karte.id);
  sichere(setze({ rundenNr, letzteErste: [...erste, ...einstellungen.letzteErste].slice(0, 5) }));
  runde = { name: 'runde', plaetze, position: 0, gezeigt: [], umgedreht: [], fertig: false, gemischt: !lust };
  zeigeRunde();
}

// Die Karten, dazwischen Fragen, Fakten und Wörter.
function baueMischung(auswahl, rundenNr, thema) {
  // Ist alles gelesen, kommen bekannte Artikel wieder. Das soll man sehen und nicht erst beim Lesen merken.
  const plaetze = auswahl.map(({ karte, anlass }) => ({ typ: 'karte', id: karte.id, anlass: anlass || (istGelesen(datenZu(karte.id)) ? 'Kennst du schon' : '') }));
  if (plaetze.length === 0) return [];
  const dazwischen = [];

  // Ein kleiner Stapel Fakten als Abwechslung, nach der dritten Karte.
  if (einstellungen.fakten) {
    const gewichtVon = gewichte();
    const ids = waehleFakten(FAKTEN_PRO_RUNDE, (eins) => gewichtVon(eins) * (eins === thema ? 20 : 1)); // Zur Lust auf ein Thema passen auch die Fakten.
    if (ids.length > 0) dazwischen.push({ nach: 3, platz: { typ: 'fakten', id: 'fakten', ids } });
  }

  // Einmal kurz mitraten, in der zweiten Hälfte, wenn die Runde sonst gleichförmig würde.
  const raetsel = einstellungen.raetsel && plaetze.length > 4 && waehleRaetsel();
  if (raetsel) dazwischen.push({ nach: Math.round(plaetze.length * 0.55), platz: { typ: 'raetsel', id: raetsel } });

  // Das erste Wort nach der zweiten Karte, die anderen gleichmäßig über die Runde verteilt.
  if (einstellungen.woerter) {
    const ids = waehleWoerter(rundenNr, Math.ceil(auswahl.length / KARTEN_PRO_WORT));
    ids.forEach((id, i) => dazwischen.push({ nach: 2 + i * (plaetze.length / ids.length), platz: { typ: 'wort', id } }));
  }
  return verteile(plaetze, [...dazwischen, ...gleichmaessig(waehleAuffrischungen(plaetze.length), plaetze.length)]);
}

// Was du gelesen, notiert oder behalten hast und was jetzt wieder dran ist.
const waehleAuffrischungen = (anzahlKarten) => (einstellungen.wiederholungen
  ? fuerDieRunde((id) => nachId.get(id), Math.ceil(anzahlKarten / KARTEN_PRO_AUFFRISCHUNG)).map(({ id }) => ({ typ: 'frage', id })) : []);

const gleichmaessig = (plaetze, laenge) => plaetze.map((platz, i) => ({ nach: ((i + 1) * laenge) / (plaetze.length + 1), platz }));

// Schiebt jeden Platz hinter die gewünschte Karte. Ist dort schon etwas, kommt er in die nächste freie Lücke,
// damit zwischen zwei Unterbrechungen möglichst immer eine Karte liegt.
function verteile(karten, dazwischen) {
  const luecken = karten.slice(1).map(() => []);
  if (luecken.length === 0) return [...karten, ...dazwischen.map(({ platz }) => platz)];
  for (const { nach, platz } of dazwischen) {
    const naechste = [...luecken.keys()].sort((a, b) => Math.abs(a + 1 - nach) - Math.abs(b + 1 - nach));
    luecken[naechste.find((i) => luecken[i].length === 0) ?? naechste[0]].push(platz);
  }
  return karten.flatMap((karte, i) => [karte, ...(luecken[i] ?? [])]);
}

function zeigeRunde() {
  zeigeSeiten([...runde.plaetze.map((platz) => bauePlatz(platz)), baueRuheseite(false)]);
}

function bauePlatz({ typ, id, anlass, ids }, umgedreht = false) {
  if (typ === 'fakten') {
    // War nichts Interessantes dabei, geht es nach dem letzten Fakt von selbst weiter, außer du bist schon woanders.
    const seite = baueFaktenstapel(ids, () => setTimeout(() => {
      if (seite.classList.contains('aktiv') && !ids.some(istOffen)) weiter();
    }, 1100));
    return seite;
  }
  if (typ === 'spiel') return baueSpielseite();
  if (typ === 'wuensche') return baueErinnerung();
  if (typ === 'staffel') return baueEinladung(holeStaffel(id), weiter);
  if (typ === 'raetsel') return baueRaetselkarte(id);
  if (typ === 'wort') {
    const seite = baueWortseite(id, () => gleichWeiter(seite));
    return seite;
  }
  if (typ === 'frage') {
    const frage = holeWiederholung(id);
    const seite = (istPlakat(frage) ? baueAuffrischung : baueFragenkarte)(frage, nachId.get(frage.karte), () => gleichWeiter(seite));
    return seite;
  }
  return baueKarte(nachId.get(id), {
    anlass, umgedreht,
    beimDrehen: (hinten) => {
      if (!hinten || !runde || istUmgedreht(id)) return;
      runde.umgedreht = [...(runde.umgedreht ?? []), id];
      sichere(speichere('einstellungen', [runde]));
      sichere(merkeZurKarte(id, { umgedreht: true, vorbei: 0 })); // Doch interessant: Früheres Vorbeiwischen ist vergessen.
    },
  });
}

// Baut die Karten neu, ohne dass sich Position oder umgedrehte Seiten ändern.
function zeichneNeu() {
  if (istPause()) return;
  runde.plaetze.forEach((platz, i) => {
    if (!['karte', 'spiel', 'staffel'].includes(platz.typ)) return;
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
  // Ein Strich für jeden Artikel, ein Punkt für alles dazwischen.
  fortschritt.replaceChildren(...(seiten.length > 1 ? seiten.slice(1).map((_, i) => baue('i', runde.plaetze[i]?.typ === 'karte' ? {} : { class: 'punkt' })) : []));
  seiten.forEach(passeSchriftAn);
  springeZu(istPause() ? 0 : runde.position);
  seiten.forEach((seite) => seitenwache.observe(seite));
}

function springeZu(position) {
  feed.scrollTo({ top: position * feed.clientHeight, behavior: 'instant' });
  hebeHervor(Math.min(position, feed.children.length - 1));
}

const weiter = () => feed.scrollBy({ top: feed.clientHeight, behavior: 'smooth' });

// Nach einer Antwort von selbst weiter. Wer schon selbst gewischt hat, soll keine Seite verpassen.
function gleichWeiter(seite) {
  const von = feed.scrollTop;
  setTimeout(() => {
    if (seite.classList.contains('aktiv') && Math.abs(feed.scrollTop - von) < 4) weiter();
  }, 700);
}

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

const istUmgedreht = (id) => Boolean(runde.umgedreht?.includes(id));

function merkeGesehen({ typ, id }) {
  if (!['karte', 'wort', 'frage', 'staffel'].includes(typ) || runde.gezeigt.includes(id)) return;
  runde.gezeigt.push(id);
  if (typ === 'wort') sichere(merkeGezeigt(id));
  else if (typ === 'frage') uebergangen(id);
  else if (typ === 'staffel') !istBegonnen(holeStaffel(id)) && sichere(lassRuhen(holeStaffel(id), 'uebergangen'));
  else {
    const { zuletztGezeigt = 0, vorbei = 0 } = datenZu(id);
    // Wer die App oft öffnet, wischt dieselbe Karte mehrmals weg. Das zählt nur einmal am Tag.
    const zaehlt = !istUmgedreht(id) && new Date(zuletztGezeigt).toDateString() !== new Date().toDateString();
    sichere(merkeZurKarte(id, { zuletztGezeigt: Date.now(), ...(zaehlt && { vorbei: vorbei + 1 }) }));
  }
}

// Der Knopf „Worauf hast du Lust?“ steht auf der ersten Karte und dann wieder, wenn länger nichts dabei war.
function zeigeLustknopf(position) {
  if (istPause() || runde.plaetze[position]?.typ !== 'karte') return;
  const vorher = runde.plaetze.slice(0, position).filter(({ typ }) => typ === 'karte');
  const inFolge = vorher.length - 1 - vorher.findLastIndex(({ id }) => istUmgedreht(id));
  if (position > 0 && (inFolge === 0 || inFolge % NICHTS_DABEI_NACH !== 0)) return;
  const bild = feed.children[position].querySelector('.vorne .bild');
  if (bild.querySelector('.lustknopf')) return;
  bild.append(baue('button', { type: 'button', class: 'lustknopf', klick: waehleLust }, position === 0 ? 'Worauf hast du Lust?' : 'Nichts dabei?'));
}

// Die sichtbare Karte bekommt "aktiv" (dann bewegt sich ihr Bild) und färbt die Statusleiste.
function hebeHervor(position) {
  [...feed.children].forEach((seite, i) => {
    seite.classList.toggle('aktiv', i === position);
    const oben = seite.matches('.wortseite, .fakten') ? seite : seite.querySelector('.bild');
    oben?.toggleAttribute('data-statusfarbe', i === position);
  });
  [...fortschritt.children].forEach((strich, i) => strich.classList.toggle('voll', i <= position));
  zeigeLustknopf(position);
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
    !amAnfang && baueMitgenommenes(),
    !amAnfang && baueVorbeiknopf(),
    baueLesetipp(),
    nachId.size > 0 && baueZeitwahl([...nachId.values()].filter(({ id, series }) => !series || istGelesen(datenZu(id)))),
    // Eine neue Runde beginnt nur, wenn du das hier antippst.
    auswahl.length > 0 && baue('div', { class: 'nebeneinander' },
      baue('button', { type: 'button', class: amAnfang ? 'gross voll' : 'gross', klick: () => sichere(neueRunde()) }, nochmal ? 'Nochmal ansehen' : 'Neue Runde'),
      baue('button', { type: 'button', class: 'gross', klick: waehleLust }, 'Nach Laune')),
    baue('button', { type: 'button', class: 'textknopf', klick: oeffneWunschfeld }, 'Worüber willst du mehr wissen?'),
    backupWaereGut() && baue('button', { type: 'button', class: 'textknopf', klick: startBackup }, 'Notizen und Stellen mal wieder sichern?'),
  ].filter(Boolean));
}

// Was du gerade mitgenommen hast, steht zum Schluss noch einmal da. Wer etwas bald weitererzählt, behält es länger.
function baueMitgenommenes() {
  const karte = nachId.get(mitgenommene().find(({ karte: id, am }) => runde.gezeigt.includes(id) && Date.now() - am < 2 * 60 * 60 * 1000)?.karte);
  if (!karte) return null;
  const { tell, sprache } = texteVon(karte);
  const kasten = baue('div', { class: 'mitgenommen' }, baue('h3', {}, 'Erzähl es heute jemandem'), baue('p', { lang: sprache }, tell));
  faerbe(kasten, karte.topic);
  return kasten;
}

function baueErinnerung() {
  const wuensche = neueWuensche([...nachId.values()]);
  const weitere = wuensche.length - 3;
  const seite = baue('section', { class: 'platz ruhe' }, baue('div', { class: 'bild' }, zeichneMotiv('lampe')), baue('div', { class: 'ruhe-text' },
    baue('h2', {}, 'Noch neugierig?'),
    baue('ul', { class: 'erinnerung' }, ...wuensche.slice(0, 3).map((wunsch) => baue('li', {}, nameVon(wunsch))), weitere > 0 && baue('li', { class: 'leise' }, weitere === 1 ? 'und 1 weiterer Wunsch' : `und ${weitere} weitere`)),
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
