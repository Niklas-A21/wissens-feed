// Speicher auf dem Gerät (IndexedDB). Nur dieses Modul spricht direkt mit der Datenbank.
//
// Die Datenbank hat mehrere "Lager". Karten und persönliche Daten liegen getrennt,
// damit ein Karten-Update niemals Notizen oder Markierungen überschreibt.

const NAME = 'wissens-feed';
const VERSION = 6; // Erhöhen, wenn neue Lager dazukommen.

const LAGER = {
  karten: 'id', // Inhalt der Karten, kommt aus den JSON-Dateien
  nutzerdaten: 'id', // pro Karte: gesehen, gelesen, aufgehoben, Bewertung, Notiz
  fakten: 'id', // Inhalt der Fakten, kommt aus den JSON-Dateien
  faktendaten: 'id', // pro Fakt: interessant, eher nicht oder schon gewusst
  woerter: 'id', // Wörter und Redewendungen, kommen aus den JSON-Dateien
  wortdaten: 'id', // pro Wort: behalten oder schon gekannt
  zeitpunkte: 'id', // Ereignisse und Persönlichkeiten für die Spiele
  raetsel: 'id', // Behauptungen und Zahlen für die Spiele
  zeitdaten: 'id', // Spiele: wann etwas wiederkommt, dazu die Rekorde
  wuensche: 'id', // wozu du dir eine eigene Karte wünschst
  markierungen: 'id', // Lieblingsstellen
  wiederholungen: 'id', // „Weißt du noch?“-Karten
  zeiten: 'id', // pro Tag: wie lange du gelesen, entdeckt und gespielt hast
  staffeln: 'id', // Titel und Abschluss der Staffeln, die Folgen sind normale Karten
  staffeldaten: 'id', // pro Staffel: angefangen, gerade nicht, gesehen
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

// Bittet das iPhone, die Daten nicht von selbst zu löschen, wenn der Speicher knapp wird.
export async function bitteUmDauerhaftenSpeicher() {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
