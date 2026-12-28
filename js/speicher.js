// Speicher auf dem Gerät (IndexedDB). Nur dieses Modul spricht direkt mit der Datenbank.
//
// Die Datenbank hat mehrere "Lager". Karten und persönliche Daten liegen getrennt,
// damit ein Karten-Update niemals Notizen oder Markierungen überschreibt.

const NAME = 'wissens-feed';
const VERSION = 1; // Erhöhen, wenn neue Lager dazukommen.

const LAGER = {
  karten: 'id', // Inhalt der Karten, kommt aus den JSON-Dateien
  nutzerdaten: 'id', // pro Karte: gesehen, gelesen, gemerkt, Bewertung, Notiz
  markierungen: 'id', // Lieblingsstellen
  wiederholungen: 'id', // „Weißt du noch?“-Karten
  einstellungen: 'name',
};

let verbindung = null;

function oeffne() {
  verbindung ??= new Promise((fertig, fehler) => {
    const anfrage = indexedDB.open(NAME, VERSION);
    // Läuft nur beim allerersten Start oder nach einer höheren VERSION.
    anfrage.onupgradeneeded = () => {
      for (const [lager, schluessel] of Object.entries(LAGER)) {
        if (!anfrage.result.objectStoreNames.contains(lager)) {
          anfrage.result.createObjectStore(lager, { keyPath: schluessel });
        }
      }
    };
    anfrage.onsuccess = () => {
      const db = anfrage.result;
      // iOS trennt die Verbindung manchmal im Hintergrund. Dann beim nächsten Zugriff neu öffnen.
      db.onclose = () => (verbindung = null);
      db.onversionchange = () => {
        db.close();
        verbindung = null;
      };
      fertig(db);
    };
    anfrage.onerror = () => {
      verbindung = null;
      fehler(anfrage.error);
    };
  });
  return verbindung;
}

// Führt eine Aktion aus und wartet, bis wirklich alles gespeichert ist.
async function mitLager(lager, modus, aktion) {
  const db = await oeffne();
  return new Promise((fertig, fehler) => {
    const vorgang = db.transaction(lager, modus);
    const anfrage = aktion(vorgang.objectStore(lager));
    vorgang.oncomplete = () => fertig(anfrage?.result);
    vorgang.onabort = () => fehler(vorgang.error);
  });
}

export const lies = (lager, schluessel) => mitLager(lager, 'readonly', (l) => l.get(schluessel));
export const liesAlle = (lager) => mitLager(lager, 'readonly', (l) => l.getAll());
export const loesche = (lager, schluessel) => mitLager(lager, 'readwrite', (l) => l.delete(schluessel));

// Speichert alle Einträge gemeinsam: entweder klappt alles oder nichts ändert sich.
export const speichere = (lager, eintraege) =>
  mitLager(lager, 'readwrite', (l) => {
    for (const eintrag of eintraege) l.put(eintrag);
  });

// Liest einen Eintrag, ändert ihn und speichert ihn in einem einzigen Vorgang.
// So gehen keine Daten verloren, wenn zwei Änderungen fast gleichzeitig kommen.
export const aendere = (lager, schluessel, aenderung) =>
  mitLager(lager, 'readwrite', (l) => {
    const anfrage = l.get(schluessel);
    anfrage.onsuccess = () => l.put(aenderung(anfrage.result));
  });

// Bittet das iPhone, die Daten nicht von selbst zu löschen, wenn der Speicher knapp wird.
export async function bitteUmDauerhaftenSpeicher() {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
