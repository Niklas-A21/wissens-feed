// Der Rahmen für alle Spiele: Runden, Punkte, Auflösung, Ergebnis und Rekorde.
//
// Jedes Spiel steht in einer eigenen Datei (spiel-jahr.js, spiel-wer.js, …), spiel-mix.js mischt sie alle.
// Jedes liefert:
//   name, thema (Farben), motiv, text, freiwillig runden (Anzahl am Tag) und themaVon(runde)
//   kann()                       gibt es genug Inhalt?
//   baueRunde(nr, runden, tag)   die nächste Runde oder null, wenn nichts mehr übrig ist
//   gibtEs(runde)                gibt es den Inhalt der Runde noch?
//   frage(runde, loese, nr)      { inhalt, knopf }, ruft loese(antwort) auf
//   bewerte(runde)               { punkte (0 bis 1000), richtig (sonst kostet es im Endlos-Modus ein Herz) }, merkt sich, was saß
//   aufloesung(runde, runden)    { inhalt, nachher }, nachher() läuft, sobald alles zu sehen ist
//   lernliste(runde)             [{ sass, element }] für die Ergebnisseite
//   pause                        freiwillig: { nach (so viele Runden), waehle() gibt eine id, seite(id) den Inhalt }, nur beim Tagesspiel
import { baue, symbol } from './dom.js';
import { SPIEL } from './konfiguration.js';
import { liesAlle, speichere } from './speicher.js';
import { echtspiel } from './spiel-echt.js';
import { jahrspiel } from './spiel-jahr.js';
import { mixspiel } from './spiel-mix.js';
import { ordnungsspiel } from './spiel-ordnen.js';
import { werspiel } from './spiel-wer.js';
import { zahlspiel } from './spiel-zahl.js';
import { ladeSpielplan, meldeRekord, rekordVon } from './spielplan.js';
import { faerbe } from './themen.js';

export const SPIELE = { mix: mixspiel, wer: werspiel, echt: echtspiel, zahl: zahlspiel, jahr: jahrspiel, ordnen: ordnungsspiel };
const WORTE = ['keins', 'eins', 'zwei', 'drei', 'vier', 'fünf'];
export const zahl = (wert) => wert.toLocaleString('de-DE');
const URTEILE = [[0.9, 'Das war stark.'], [0.7, 'Richtig gut.'], [0.45, 'Ordentlich, da saß schon einiges.'], [0, 'Heute war es knifflig. Genau die kommen bald nochmal.']];

// Angefangene Spiele werden gespeichert. Schließt iOS die App, geht es an derselben Stelle weiter.
// Felder: name, tag, nr (laufende Runde), runden ([{ …, antwort, punkte, richtig }]), pause (id, bis sie vorbei ist), fertig,
// bestwert (der Rekord, bevor es losging), rekord (übertroffen?), geschafft (alles durchgespielt)
const staende = new Map();

export async function ladeSpiele() {
  await ladeSpielplan();
  for (const eintrag of await liesAlle('einstellungen')) if (eintrag.name.startsWith('spiel-')) staende.set(eintrag.name, eintrag);
}

const heute = () => new Date().toLocaleDateString('sv'); // 2027-01-03

function standVon(art, modus) {
  const stand = staende.get(`spiel-${art}-${modus}`);
  const gilt = stand && (modus === 'tag' ? stand.tag === heute() : !stand.fertig) && stand.runden.every(SPIELE[art].gibtEs);
  if (!gilt) return null;
  // Eine Runde ohne Antwort gehört nicht ins fertige Spiel. Das konnte passieren, wenn eine nicht aufging.
  if (stand.fertig) {
    stand.runden = stand.runden.filter(({ antwort }) => antwort !== undefined);
    stand.nr = stand.runden.length - 1;
  }
  return stand.runden.length > 0 ? stand : null;
}

export const punkteVon = ({ runden }) => runden.reduce((summe, { punkte = 0 }) => summe + punkte, 0);
export const tagesstand = (art) => standVon(art, 'tag');
export const laeuftEndlos = (art) => Boolean(standVon(art, 'endlos'));

// Ist das gemischte Spiel des Tages heute noch offen? Der Feed lädt nur dazu ein, eins am Tag reicht.
export const istTagesspielOffen = () => SPIELE.mix.kann() && !tagesstand('mix')?.fertig;

function starte(art, modus) {
  const spiel = SPIELE[art];
  const runden = [];
  for (let nr = 0; nr < (modus === 'tag' ? spiel.runden ?? SPIEL.runden : 1); nr++) {
    const runde = spiel.baueRunde(nr, runden, modus === 'tag');
    if (runde) runden.push(runde);
  }
  const stand = { name: `spiel-${art}-${modus}`, tag: heute(), nr: 0, runden, pause: (modus === 'tag' && spiel.pause?.waehle()) || null, bestwert: rekordVon(art)[modus] ?? 0, fertig: false };
  staende.set(stand.name, stand);
  return stand;
}

let offen = false;

export function oeffneSpiel(art, modus) {
  if (offen || !SPIELE[art].kann()) return;
  offen = true;
  const spiel = SPIELE[art];
  const endlos = modus === 'endlos';
  let stand = standVon(art, modus) ?? starte(art, modus);

  const vorher = document.activeElement;
  const mitte = baue('div', { class: 'spiel-mitte' });
  const punkte = baue('strong', { class: 'spiel-punkte', role: 'status' });
  const rolle = baue('div', { class: 'spiel-rolle', tabindex: '-1' });
  const fuss = baue('footer', { class: 'spiel-fuss' });
  const huelle = baue('div', { class: 'spiel', role: 'dialog', 'aria-modal': 'true', 'aria-label': spiel.name },
    baue('header', { class: 'spiel-kopf' }, baue('button', { type: 'button', class: 'nur-symbol', 'aria-label': 'Spiel schließen', klick: () => schliesse() }, symbol('zu')), mitte, punkte), rolle, fuss);
  const dahinter = [...document.querySelectorAll('#bereiche, .leiste')];
  dahinter.forEach((element) => (element.inert = true));
  const beiTaste = ({ key }) => key === 'Escape' && !document.querySelector('.blatt') && schliesse();
  document.addEventListener('keydown', beiTaste);

  function schliesse() {
    if (!offen) return;
    offen = false;
    document.removeEventListener('keydown', beiTaste);
    dahinter.forEach((element) => (element.inert = false));
    huelle.classList.add('geht');
    setTimeout(() => huelle.remove(), 350);
    vorher?.focus?.({ preventScroll: true });
    document.dispatchEvent(new Event('spielzu'));
  }

  function gehe() {
    speichere('einstellungen', [stand]).catch((fehler) => console.error(fehler));
    zeichne();
  }

  function loese(antwort) {
    const runde = stand.runden[stand.nr];
    runde.antwort = antwort;
    Object.assign(runde, spiel.bewerte(runde));
    // Endlos zählt der Rekord sofort, auch wenn du das Spiel zwischendurch weglegst und nie beendest.
    if (endlos) meldeRekord(art, modus, serie());
    gehe();
  }

  function beendePause() {
    stand.pause = null;
    gehe();
  }

  // Eine Runde, die nicht aufgeht, fällt heraus. Das Spiel geht mit der nächsten weiter.
  function lassAus() {
    stand.runden.splice(stand.nr, 1);
    if (endlos && stand.nr >= stand.runden.length) haengeAn();
    if (stand.runden.length === 0) return schliesse();
    if (stand.nr >= stand.runden.length) {
      stand.nr = stand.runden.length - 1;
      stand.fertig = true;
    }
    gehe();
  }

  function weiter() {
    if (endlos && herzen() > 0) haengeAn();
    if (stand.nr + 1 < stand.runden.length) stand.nr++;
    else {
      stand.fertig = true;
      const wert = endlos ? serie() : punkteVon(stand);
      meldeRekord(art, modus, wert);
      stand.rekord = stand.bestwert > 0 && wert > stand.bestwert; // Das erste Spiel zählt noch nicht als Rekord.
    }
    gehe();
  }

  function haengeAn() {
    const naechste = spiel.baueRunde(stand.runden.length, stand.runden, false);
    if (naechste) stand.runden.push(naechste);
    else stand.geschafft = true;
  }

  const serie = () => stand.runden.filter(({ richtig }) => richtig).length;
  // Ein Ausrutscher beendet noch nichts. Erst wenn alle Herzen weg sind, ist Schluss.
  const herzen = () => Math.max(0, SPIEL.herzen - stand.runden.filter(({ antwort, richtig }) => antwort !== undefined && !richtig).length);

  function baueHerzen(geradeVerloren) {
    const uebrig = herzen();
    return baue('span', { class: 'herzen', role: 'img', 'aria-label': `Noch ${uebrig} von ${SPIEL.herzen} Herzen` }, ...Array.from({ length: SPIEL.herzen }, (_, i) => {
      const herz = symbol('herz');
      if (i < uebrig) herz.classList.add('voll');
      else if (i === uebrig && geradeVerloren) herz.classList.add('bricht');
      return herz;
    }));
  }

  // Im Endlos-Modus steht dabei, was gilt und was eine Antwort gekostet hat.
  function mitHerzhinweis(seite, runde, geloest) {
    if (!endlos || stand.fertig) return seite;
    const uebrig = herzen();
    const text = !geloest ? stand.nr === 0 && `Du hast ${WORTE[SPIEL.herzen]} Herzen. Liegst du klar daneben, ist eins weg. Aufhören kannst du jederzeit, dein Stand bleibt.`
      : !runde.richtig && (uebrig > 0 ? `Das kostet ein Herz. Du hast noch ${WORTE[uebrig]}.` : 'Das war dein letztes Herz.');
    return text ? { ...seite, inhalt: [baue('p', { class: 'herzhinweis' }, text), ...seite.inhalt] } : seite;
  }

  function zeichne() {
    const runde = stand.runden[stand.nr];
    const geloest = runde.antwort !== undefined;
    faerbe(huelle, !stand.fertig && spiel.themaVon ? spiel.themaVon(runde) : spiel.thema);
    const letzte = !endlos && stand.nr === stand.runden.length - 1;
    mitte.replaceChildren(...(endlos
      ? [!stand.fertig && baueHerzen(geloest && !runde.richtig), baue('span', { class: 'serie' }, serie() > 0 && !stand.fertig ? `${serie()} geschafft` : 'Endlos'), rekordVon(art).endlos > 0 && baue('span', { class: 'leise' }, `Rekord ${rekordVon(art).endlos}`)].filter(Boolean)
      : [baue('div', { class: 'rundenanzeige', role: 'img', 'aria-label': `Runde ${stand.nr + 1} von ${stand.runden.length}` }, ...stand.runden.map((eine, i) => {
        const strich = baue('i', { class: i === stand.nr && !stand.fertig ? 'jetzt' : '' }, baue('b'));
        strich.firstChild.style.width = `${(eine.punkte ?? 0) / 10}%`;
        return strich;
      }))]));
    punkte.textContent = endlos ? '' : zahl(punkteVon(stand));

    const pause = stand.pause && !stand.fertig && !geloest && stand.nr === spiel.pause?.nach && versuche(() => spiel.pause.seite(stand.pause));
    const baueSeite = () => (stand.fertig ? zeigeErgebnis()
      : geloest ? { knopf: hauptknopf((endlos ? herzen() === 0 : letzte) ? 'Zum Ergebnis' : 'Weiter', weiter), ...spiel.aufloesung(runde, stand.runden) }
      : spiel.frage(runde, loese, stand.nr));
    const { inhalt, knopf, nachher } = (pause ? { inhalt: pause, knopf: hauptknopf('Weiter', beendePause) } : versuche(() => mitHerzhinweis(baueSeite(), runde, geloest))) ?? {
      inhalt: [baue('h1', { class: 'spielfrage' }, 'Hier klemmt etwas'), baue('p', {}, stand.fertig ? 'Das Ergebnis lässt sich gerade nicht zeigen.' : 'Diese Runde lässt sich nicht öffnen. Sie zählt nicht mit.')],
      knopf: stand.fertig ? hauptknopf('Fertig', schliesse) : hauptknopf('Weiter', geloest ? weiter : lassAus),
    };
    huelle.classList.toggle('geloest', geloest && !stand.fertig);
    rolle.replaceChildren(baue('div', { class: 'spiel-spalte' }, ...inhalt.filter(Boolean)));
    fuss.replaceChildren(...[knopf].flat().filter(Boolean));
    fuss.hidden = !knopf;
    rolle.scrollTop = 0;
    if (huelle.isConnected) nachher?.();
  }

  function zeigeErgebnis() {
    const summe = punkteVon(stand);
    const hoechstens = 1000 * stand.runden.length;
    const liste = stand.runden.filter(({ antwort }) => antwort !== undefined).flatMap((runde) => spiel.lernliste(runde));
    const offene = liste.filter(({ sass }) => !sass);
    const sichere = liste.filter(({ sass }) => sass);
    const abschnitt = (titel, eintraege) => eintraege.length > 0 && baue('section', { class: 'lernliste' }, baue('h2', {}, titel), ...eintraege.map(({ element }) => element));
    return {
      inhalt: [
        baue('div', { class: 'endstand' },
          stand.rekord && baue('p', { class: 'rekord' }, 'Neuer Rekord'),
          baue('strong', {}, endlos ? String(serie()) : zahl(summe)),
          baue('span', {}, endlos ? (serie() === 1 ? 'Runde geschafft' : 'Runden geschafft') : `von ${zahl(hoechstens)} Punkten`)),
        !endlos && baue('ul', { class: 'rundenwerte' }, ...stand.runden.map(({ punkte: wert }, i) => {
          const saeule = baue('i');
          saeule.style.height = `${Math.max(3, wert / 10)}%`;
          return baue('li', { 'aria-label': `Runde ${i + 1}: ${zahl(wert)} Punkte` }, baue('span', {}, saeule), stand.runden.length <= 6 && baue('b', {}, zahl(wert)));
        })),
        baue('p', { class: 'urteil' }, stand.geschafft ? 'Unglaublich, du hast alles durchgespielt.' : endlos ? `${serie() === 0 ? 'Das war eine harte Nuss.' : serie() >= 10 ? 'Starker Lauf.' : 'Schöner Lauf.'} Hier siehst du nochmal, was dabei war.` : URTEILE.find(([ab]) => summe >= ab * hoechstens)[1]),
        abschnitt('Gut zu wissen', offene), abschnitt('Das saß', sichere)],
      knopf: [
        SPIELE[art].kann() && baue('button', { type: 'button', class: 'spielknopf leer-knopf', klick: () => (endlos ? nochmal() : wechsleZuEndlos()) }, endlos ? 'Nochmal' : 'Endlos weiter'),
        hauptknopf('Fertig', schliesse)],
    };
  }

  function nochmal() {
    stand = starte(art, 'endlos');
    gehe();
  }

  function wechsleZuEndlos() {
    schliesse();
    oeffneSpiel(art, 'endlos');
  }

  zeichne();
  document.body.append(huelle);
  rolle.focus({ preventScroll: true });
}

// Ein Fehler in einer Runde darf nie die ganze App sperren.
function versuche(baueSeite) {
  try {
    return baueSeite();
  } catch (fehler) {
    console.error(fehler);
    return null;
  }
}

export const hauptknopf = (text, klick) => baue('button', { type: 'button', class: 'spielknopf', klick }, text);
