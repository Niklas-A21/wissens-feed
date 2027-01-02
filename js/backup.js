// Backup: alles als eine JSON-Datei sichern und wieder einlesen.
import { einstellungen, setze } from './einstellungen.js';
import { pruefeDatei } from './kartenpruefung.js';
import { BACKUP_NACH_TAGEN } from './konfiguration.js';
import { alleMarkierungen } from './markierungen.js';
import { alleNutzerdaten } from './nutzerdaten.js';
import { liesAlle, speichere } from './speicher.js';

export const BACKUP_FORMAT = 'wissensfeed-backup';
const INHALT = ['karten', 'fakten', 'zeitpunkte', 'raetsel', 'woerter', 'staffeln'];
const PERSOENLICH = ['nutzerdaten', 'faktendaten', 'markierungen', 'wiederholungen', 'zeitdaten', 'wuensche', 'wortdaten', 'zeiten', 'staffeldaten'];

// Diese Einstellungen ziehen mit um. Der Schlüssel für die Wünsche bleibt absichtlich draußen, ein Backup liegt oft ungeschützt herum.
const EINSTELLUNGEN = ['kartenProRunde', 'wiederholungen', 'fakten', 'woerter', 'raetsel', 'vorlesetempo', 'stimmen', 'sortierung', 'leseorte'];

// Gibt false zurück, wenn du das Teilen abbrichst.
export async function sichereBackup() {
  const daten = {};
  for (const lager of [...INHALT, ...PERSOENLICH]) daten[lager] = await liesAlle(lager);
  const inhalt = JSON.stringify({ format: BACKUP_FORMAT, version: 1, erstellt: new Date().toISOString(), einstellungen: Object.fromEntries(EINSTELLUNGEN.map((name) => [name, einstellungen[name]])), daten });
  const datei = new File([inhalt], `kurio-backup-${new Date().toLocaleDateString('sv')}.json`, { type: 'application/json' });

  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [datei] })) {
    try {
      await navigator.share({ files: [datei] });
    } catch (fehler) {
      if (fehler.name === 'AbortError') return false;
      throw fehler;
    }
  } else {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(datei);
    link.download = datei.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  }
  await setze({ backupAm: Date.now() });
  return true;
}

// Führt ein Backup mit den vorhandenen Daten zusammen. Es wird nie etwas gelöscht:
// Fehlendes kommt dazu, und gibt es einen Eintrag doppelt, gewinnt der neuere.
export async function spieleBackupEin(backup) {
  if (backup.version !== 1 || typeof backup.daten !== 'object' || backup.daten === null) throw new Error('Dieses Backup kennt die App nicht.');

  const geprueft = pruefeDatei({ format: 'wissensfeed', version: 1, cards: backup.daten.karten ?? [], facts: backup.daten.fakten ?? [], times: backup.daten.zeitpunkte ?? [], ...raetselAus(backup.daten.raetsel), words: backup.daten.woerter ?? [], series: backup.daten.staffeln ?? [] });
  const neuere = new Set(); // Eigene Einträge, bei denen das Backup den neueren Stand hat
  for (const lager of PERSOENLICH) {
    const vorhanden = new Map((await liesAlle(lager)).map((eintrag) => [eintrag.id, eintrag]));
    const gueltig = (backup.daten[lager] ?? []).filter((eintrag) => typeof eintrag?.id === 'string');
    const uebernommen = gueltig.filter((eintrag) => (eintrag.geaendert ?? 0) > (vorhanden.get(eintrag.id)?.geaendert ?? -1));
    for (const { id, eigen } of uebernommen) if (eigen) neuere.add(id);
    await speichere(lager, uebernommen);
  }

  for (const lager of INHALT) {
    const vorhanden = new Set((await liesAlle(lager)).map(({ id }) => id));
    await speichere(lager, geprueft[lager].filter(({ id }) => !vorhanden.has(id) || neuere.has(id)));
  }
  await uebernimmEinstellungen(backup.einstellungen);
}

// Nur beim Umzug in eine frische App: Wer hier schon einmal gesichert hat, behält seine Einstellungen.
function uebernimmEinstellungen(gesicherte) {
  if (einstellungen.backupAm) return;
  const passende = EINSTELLUNGEN.filter((name) => gesicherte?.[name] != null && typeof gesicherte[name] === typeof einstellungen[name] && Array.isArray(gesicherte[name]) === Array.isArray(einstellungen[name]));
  return setze(Object.fromEntries(passende.map((name) => [name, gesicherte[name]])));
}

const raetselAus = (raetsel = []) => ({ claims: raetsel.filter(({ sorte }) => sorte === 'behauptung'), estimates: raetsel.filter(({ sorte }) => sorte === 'zahl') });

// Erinnert nur, wenn es Notizen, Sterne oder Markierungen gibt, deren Verlust wehtäte.
export function backupWaereGut() {
  const zeiten = [...alleMarkierungen().map((stelle) => stelle.am), ...alleNutzerdaten().filter((daten) => daten.notiz || daten.sterne).map((daten) => daten.geaendert)];
  if (zeiten.length === 0) return false;
  const seit = einstellungen.backupAm ?? Math.min(...zeiten);
  return Date.now() - seit > BACKUP_NACH_TAGEN * 24 * 60 * 60 * 1000 && Math.max(...zeiten) > (einstellungen.backupAm ?? 0);
}
