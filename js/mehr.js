// Bereich „Mehr“: Interessen, Einstellungen, Import und Backup.
import { sichereBackup } from './backup.js';
import { baue, melde, symbol } from './dom.js';
import { kopiere, oeffneImport } from './einlesen.js';
import { einstellungen, setze } from './einstellungen.js';
import { alleKarten } from './karten.js';
import { THEMEN } from './konfiguration.js';
import { berechneProfil, profilText } from './profil.js';
import { baueForm } from './stat-form.js';
import { baueUebersicht } from './statistik.js';
import { istVerbunden, problemDerAblage } from './uebertragung.js';
import { oeffneVerbinden } from './verbinden.js';
import { spieleProbe, stimmenFuer } from './vorlesen.js';
import { oeffneWissen } from './wissen.js';

const bereich = document.querySelector('#bereich-mehr');
let ladeprobleme = [];

export function starteMehr() {
  document.addEventListener('bereichswechsel', zeichne);
}

export function zeigeLadeprobleme(probleme) {
  ladeprobleme = probleme;
  zeichne();
}

async function zeichne() {
  if (bereich.hidden) return;
  const karten = await alleKarten().catch(() => []);
  const abschnitt = (titel, ...inhalt) => baue('section', {}, baue('h2', {}, titel), ...inhalt);

  bereich.replaceChildren(
    baue('h1', { id: 'titel-mehr' }, 'Mehr'),
    abschnitt('Deine Statistik',
      baueUebersicht(karten),
      baue('button', { type: 'button', class: 'gross voll', klick: () => oeffneWissen('statistik') }, 'Alles ansehen')),
    abschnitt('Deine Interessen',
      baueInteressen(karten),
      baue('button', { type: 'button', class: 'gross', klick: () => kopiere(profilText(karten)) }, 'Profil für Claude kopieren'),
      baue('p', { class: 'leise' }, 'Füge den Text in einen Chat mit Claude ein. Die Antwort kopierst du und fügst sie unten bei „Karten oder Backup einlesen“ ein.')),
    abschnitt('Karten',
      baue('p', {}, karten.length === 1 ? '1 Karte auf diesem Gerät' : `${karten.length} Karten auf diesem Gerät`),
      ladeprobleme.length > 0 && baue('ul', { class: 'probleme' }, ...ladeprobleme.map((text) => baue('li', {}, text))),
      baue('button', { type: 'button', class: 'gross', klick: () => oeffneImport({ danach: zeichne }) }, 'Karten oder Backup einlesen')),
    abschnitt('Wünsche an Claude',
      baue('p', { class: 'leise' }, problemDerAblage() || (istVerbunden() ? 'Deine Wünsche gehen von selbst an Claude.' : 'Statt sie jedes Mal zu kopieren, kann die App deine Wünsche von selbst schicken.')),
      baue('button', { type: 'button', class: 'gross', klick: () => oeffneVerbinden(zeichne) }, problemDerAblage() ? 'Neu verbinden' : istVerbunden() ? 'Ansehen oder abschalten' : 'Einrichten')),
    abschnitt('Einstellungen',
      baueWahl('Karten pro Runde', { 8: '8', 14: '14', 20: '20' }, String(einstellungen.kartenProRunde), (wert) => setze({ kartenProRunde: Number(wert) })),
      baueWahl('Tempo beim Vorlesen', { 0.85: 'Ruhig', 1: 'Normal', 1.2: 'Zügig' }, String(einstellungen.vorlesetempo), (wert) => setze({ vorlesetempo: Number(wert) })),
      baueStimmwahl('Deutsche Stimme', 'de'), baueStimmwahl('Englische Stimme', 'en'),
      baueWahl('Fakten im Feed', { an: 'An', aus: 'Aus' }, einstellungen.fakten ? 'an' : 'aus', (wert) => setze({ fakten: wert === 'an' })),
      baueWahl('Wörter im Feed', { an: 'An', aus: 'Aus' }, einstellungen.woerter ? 'an' : 'aus', (wert) => setze({ woerter: wert === 'an' })),
      baueWahl('„Echt oder erfunden?“ im Feed', { an: 'An', aus: 'Aus' }, einstellungen.raetsel ? 'an' : 'aus', (wert) => setze({ raetsel: wert === 'an' })),
      baueWahl('Gelesenes auffrischen', { an: 'An', aus: 'Aus' }, einstellungen.wiederholungen ? 'an' : 'aus', (wert) => setze({ wiederholungen: wert === 'an' }))),
    abschnitt('Backup',
      baue('p', { class: 'leise' }, einstellungen.backupAm
        ? `Zuletzt gesichert am ${new Date(einstellungen.backupAm).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}.`
        : 'Notizen, Sterne und Markierungen liegen nur auf diesem Gerät. Löschst du die App vom Homescreen, sind sie ohne Backup weg.'),
      baue('button', { type: 'button', class: 'gross', klick: startBackup }, 'Backup sichern')));
}

// Wohin dich der Feed gerade zieht. Die Reihenfolge der Themen bleibt immer gleich, damit du die Form wiedererkennst.
function baueInteressen(karten) {
  const profil = berechneProfil(karten);
  const themen = [...new Set([...Object.keys(THEMEN), ...profil.keys()])].map((thema) => [thema, profil.get(thema)?.anteil ?? 0]);
  return baue('div', {}, baueForm(themen),
    baue('p', { class: 'leise' }, themen.some(([, anteil]) => anteil > 0) ? 'Je weiter die Form reicht, desto mehr zieht dich das Thema an. Sterne, Umdrehen und „Mehr davon“ verändern sie.' : 'Noch ist die Form rund. Sterne, Umdrehen und „Mehr davon“ verändern sie.'));
}

// Nur wenn das Gerät mehrere Stimmen anbietet. Nach dem Auswählen hörst du gleich eine Probe.
function baueStimmwahl(titel, sprache) {
  const stimmen = stimmenFuer(sprache);
  if (stimmen.length < 2) return null;
  const wahl = baue('select', { 'aria-label': titel }, ...[{ voiceURI: '', name: 'Standard' }, ...stimmen].map(({ voiceURI, name }) => baue('option', { value: voiceURI }, name)));
  wahl.value = stimmen.some(({ voiceURI }) => voiceURI === einstellungen.stimmen[sprache]) ? einstellungen.stimmen[sprache] : '';
  wahl.addEventListener('change', () => {
    setze({ stimmen: { ...einstellungen.stimmen, [sprache]: wahl.value } });
    spieleProbe(sprache);
  });
  return baue('div', { class: 'einstellung' }, baue('span', {}, titel),
    baue('div', { class: 'stimmwahl' }, wahl, baue('button', { type: 'button', class: 'nur-symbol', 'aria-label': `${titel} anhören`, klick: () => spieleProbe(sprache) }, symbol('hoeren'))));
}

function baueWahl(titel, moeglichkeiten, aktuell, waehle) {
  const knoepfe = Object.entries(moeglichkeiten).map(([wert, text]) => baue('button', { type: 'button', 'aria-pressed': wert === aktuell, klick: (ereignis) => {
    waehle(wert);
    knoepfe.forEach((knopf) => knopf.setAttribute('aria-pressed', knopf === ereignis.currentTarget));
  } }, text));
  return baue('div', { class: 'einstellung', role: 'group', 'aria-label': titel }, baue('span', {}, titel), baue('div', { class: 'reiter' }, ...knoepfe));
}

export async function startBackup() {
  try {
    if (await sichereBackup()) melde('Backup erstellt');
  } catch (fehler) {
    console.error(fehler);
    melde('Das Backup hat leider nicht geklappt.');
  }
  zeichne();
}
