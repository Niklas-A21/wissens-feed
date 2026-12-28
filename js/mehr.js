// Bereich „Mehr“: Interessen, Einstellungen, Import und Backup.
import { sichereBackup } from './backup.js';
import { baue, melde } from './dom.js';
import { kopiere, oeffneImport } from './einlesen.js';
import { einstellungen, setze } from './einstellungen.js';
import { alleKarten } from './karten.js';
import { berechneProfil, profilText } from './profil.js';
import { faerbe } from './themen.js';
import { offeneWuensche, vergissWunsch, wunschText } from './wuensche.js';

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
    abschnitt('Deine Interessen',
      baueThemen(karten),
      baue('button', { type: 'button', class: 'gross', klick: () => kopiere(profilText(karten)) }, 'Profil für Claude kopieren'),
      baue('p', { class: 'leise' }, 'Füge den Text in einen Chat mit Claude ein. Die Antwort kopierst du und fügst sie unten bei „Karten oder Backup einlesen“ ein.')),
    baueWuensche(karten),
    abschnitt('Karten',
      baue('p', {}, karten.length === 1 ? '1 Karte auf diesem Gerät' : `${karten.length} Karten auf diesem Gerät`),
      ladeprobleme.length > 0 && baue('ul', { class: 'probleme' }, ...ladeprobleme.map((text) => baue('li', {}, text))),
      baue('button', { type: 'button', class: 'gross', klick: () => oeffneImport({ danach: zeichne }) }, 'Karten oder Backup einlesen')),
    abschnitt('Einstellungen',
      baueWahl('Karten pro Runde', { 5: '5', 8: '8', 12: '12' }, String(einstellungen.rundengroesse), (wert) => setze({ rundengroesse: Number(wert) })),
      baueWahl('Tempo beim Vorlesen', { 0.85: 'Ruhig', 1: 'Normal', 1.2: 'Zügig' }, String(einstellungen.vorlesetempo), (wert) => setze({ vorlesetempo: Number(wert) })),
      baueWahl('Fakten im Feed', { an: 'An', aus: 'Aus' }, einstellungen.fakten ? 'an' : 'aus', (wert) => setze({ fakten: wert === 'an' })),
      baueWahl('„Weißt du noch?“ im Feed', { an: 'An', aus: 'Aus' }, einstellungen.wiederholungen ? 'an' : 'aus', (wert) => setze({ wiederholungen: wert === 'an' }))),
    abschnitt('Backup',
      baue('p', { class: 'leise' }, einstellungen.backupAm
        ? `Zuletzt gesichert am ${new Date(einstellungen.backupAm).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}.`
        : 'Notizen, Sterne und Markierungen liegen nur auf diesem Gerät. Löschst du die App vom Homescreen, sind sie ohne Backup weg.'),
      baue('button', { type: 'button', class: 'gross', klick: startBackup }, 'Backup sichern')));
}

function baueWuensche(karten) {
  const wuensche = offeneWuensche(karten);
  return baue('section', {}, baue('h2', {}, 'Deine Kartenwünsche'),
    baue('ul', { class: 'wunschliste' }, ...wuensche.map(({ id, titel }) => baue('li', {}, titel,
      baue('button', { type: 'button', class: 'textknopf', klick: async () => { await vergissWunsch(id); zeichne(); } }, 'Entfernen')))),
    wuensche.length > 0 && baue('button', { type: 'button', class: 'gross', klick: () => kopiere(`Bitte schreib mir Karten für meinen Wissens-Feed zu diesen Wünschen. Trag bei jeder Karte das angegebene Feld "wish" ein:\n${wunschText(karten)}`) }, 'Wünsche für Claude kopieren'),
    baue('p', { class: 'leise' }, wuensche.length > 0 ? 'Füge die Liste in den Chat mit Claude ein. Die fertige Karte erkennst du am Hinweis „Hat dich interessiert“.'
      : 'Tippe in den Spielen oder bei einem gemerkten Fakt auf „Dazu will ich mehr“, dann sammelt sich das hier.'));
}

function baueThemen(karten) {
  const profil = [...berechneProfil(karten)].sort(([, a], [, b]) => b.anteil - a.anteil);
  return baue('ul', { class: 'themenliste' }, ...profil.map(([thema, { anteil }]) => {
    const balken = baue('span', { class: 'balken' }, baue('span'));
    balken.firstChild.style.width = `${anteil}%`;
    const zeile = baue('li', {}, baue('span', {}, thema), baue('span', { class: 'leise' }, anteil > 0 ? `${anteil} %` : ''), balken);
    faerbe(zeile, thema);
    return zeile;
  }));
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
