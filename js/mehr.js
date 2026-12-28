// Bereich „Mehr“: Interessen, Einstellungen, Import und Backup.
import { BACKUP_FORMAT, sichereBackup, spieleBackupEin } from './backup.js';
import { oeffneBlatt } from './blatt.js';
import { baue, melde } from './dom.js';
import { einstellungen, setze } from './einstellungen.js';
import { alleKarten, uebernimmDatei } from './karten.js';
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
      baue('button', { type: 'button', class: 'gross', klick: oeffneImport }, 'Karten oder Backup einlesen')),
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
      : 'Tippe im Spiel „Wann war das?“ oder bei einem gemerkten Fakt auf „Dazu will ich mehr“, dann sammelt sich das hier.'));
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

async function kopiere(text) {
  try {
    await navigator.clipboard.writeText(text);
    melde('Kopiert. Jetzt in den Chat mit Claude einfügen.');
  } catch {
    // Manche Browser verbieten das Kopieren. Dann zeigen wir den Text zum Selberkopieren.
    const feld = baue('textarea', { class: 'notizfeld', rows: '10', readonly: '' });
    feld.value = text;
    oeffneBlatt({ titel: 'Dein Profil', text: 'Halte den Text gedrückt, um ihn zu kopieren.', inhalt: [feld] });
  }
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

function oeffneImport() {
  const feld = baue('textarea', { class: 'notizfeld', rows: '6', 'aria-label': 'Karten als Text', placeholder: 'Text aus dem Chat mit Claude hier einfügen …', autocapitalize: 'off', spellcheck: 'false' });
  const ergebnis = baue('ul', { class: 'probleme', role: 'status' });
  const zeige = (zeilen) => ergebnis.replaceChildren(...zeilen.map((text) => baue('li', {}, text)));
  const lies = async (text) => {
    try {
      const { meldung, fehler } = await importiere(text);
      melde(meldung);
      if (fehler.length === 0) schliesse();
      else zeige(fehler);
      zeichne();
    } catch (fehler) {
      zeige([fehler.message]);
    }
  };
  const datei = baue('input', { type: 'file', accept: '.json,application/json', class: 'nur-vorlesen', id: 'importdatei' });
  datei.addEventListener('change', async () => datei.files[0] && lies(await datei.files[0].text()));
  const schliesse = oeffneBlatt({
    titel: 'Einlesen',
    text: 'Karten von Claude oder ein Backup. Vorhandene Notizen bleiben erhalten.',
    inhalt: [datei, baue('label', { class: 'gross', for: 'importdatei' }, 'Datei auswählen'), feld,
      baue('button', { type: 'button', class: 'gross voll', klick: () => lies(feld.value) }, 'Text einlesen'), ergebnis],
  });
}

// Erkennt selbst, ob es Karten oder ein Backup sind.
async function importiere(text) {
  let daten;
  try {
    // Kopiert man aus einem Chat, stehen um das JSON oft noch ```-Zeichen.
    daten = JSON.parse(text.trim().replace(/^```\w*\s*|\s*```$/g, ''));
  } catch {
    throw new Error('Das ist kein vollständiges JSON. Kopiere am besten den ganzen Block noch einmal.');
  }
  if (daten?.format === BACKUP_FORMAT) {
    await spieleBackupEin(daten);
    // Neu starten, damit alle Bereiche die eingelesenen Daten kennen.
    setTimeout(() => location.reload(), 1200);
    return { meldung: 'Backup eingelesen', fehler: [] };
  }
  const { karten, fakten, zeitpunkte, fehler } = await uebernimmDatei(daten);
  const teile = [
    karten.length > 0 && (karten.length === 1 ? '1 Karte' : `${karten.length} Karten`),
    fakten.length > 0 && (fakten.length === 1 ? '1 Fakt' : `${fakten.length} Fakten`),
    zeitpunkte.length > 0 && `${zeitpunkte.length} fürs Zeitspiel`,
  ].filter(Boolean);
  return { meldung: teile.length > 0 ? `${teile.join(' und ')} übernommen` : 'Nichts übernommen', fehler };
}
