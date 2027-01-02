// Alles, was man ohne Programmierkenntnisse anpassen können soll.

// Farben und Bilder pro Thema.
//   farbe:  Hauptfarbe. Weiße Schrift muss darauf gut lesbar sein.
//   tief:   dunkle Töne für den Bildhintergrund, pro Karte wird einer ausgewählt.
//   akzent, hell: Farben der Formen im Bild.
//   motive: passende Bilder aus js/motive.js, falls die Karte selbst keins nennt.
export const THEMEN = {
  Psychologie: { farbe: '#5b3fd6', tief: ['#2a1a78', '#571a5e'], akzent: '#ff8a5c', hell: '#d3c8ff', motive: ['schichten', 'auge', 'umlauf'] },
  Sprache: { farbe: '#0f7a66', tief: ['#06423b', '#0b3b5a'], akzent: '#ffd15c', hell: '#b4ead9', motive: ['sprechblasen', 'worte'] },
  Gesellschaft: { farbe: '#c2410c', tief: ['#661d0c', '#66143a'], akzent: '#ffc247', hell: '#ffd9c2', motive: ['menge', 'auge', 'sprechblasen'] },
  Philosophie: { farbe: '#1f2f6b', tief: ['#0d1640', '#33184f'], akzent: '#f4c653', hell: '#c0ccff', motive: ['treppe', 'schichten', 'umlauf'] },
  Wissenschaft: { farbe: '#1c69b8', tief: ['#0a305c', '#221c6b'], akzent: '#ff7a63', hell: '#bfe3ff', motive: ['umlauf', 'formen'] },
  Geschichte: { farbe: '#7a4a2b', tief: ['#3a2011', '#39401d'], akzent: '#f2b750', hell: '#f3dfc6', motive: ['bogen', 'treppe'] },
  Natur: { farbe: '#4d7a1e', tief: ['#20380d', '#0f3b33'], akzent: '#ffc94d', hell: '#dcecb8', motive: ['blaetter', 'umlauf'] },
  Alltag: { farbe: '#a32a68', tief: ['#520f34', '#3a1550'], akzent: '#ffb14e', hell: '#ffd0e2', motive: ['formen', 'schichten'] },
};

// Für Themen, die oben noch nicht stehen.
export const STANDARDTHEMA = { farbe: '#4a4f57', tief: ['#22262c', '#1f3038'], akzent: '#f2a65e', hell: '#dbe0e8', motive: ['formen', 'schichten', 'umlauf'] };

// Nach wie vielen Tagen taucht eine Karte frühestens wieder auf?
// Weiterwischen heißt vor allem „gerade nicht“, siehe VORBEI. Aussortieren kann allein „Weniger davon“.
export const WIEDER_NACH_TAGEN = {
  mehr: 1, // „Mehr davon“ gedrückt
  gewischt: 1, // nur weitergewischt
  spaeter: 4, // für später aufgehoben
  umgedreht: 2, // Klappentext angesehen, sonst nichts
  weniger: 90, // „Weniger davon“ gedrückt
};

// Vorbeiwischen zählt nur ein bisschen, höchstens einmal am Tag. Nach so vielen Malen ist das Höchste erreicht:
// Die Karte wird dann um 30 % seltener ausgewählt, das ganze Thema um höchstens 15 %. Umdrehen setzt die Karte zurück.
export const VORBEI = { voll: 3, karte: 0.3, thema: 0.15 };

// „Worauf hast du Lust?“: Die Kacheln. Karten nennen ihre Stimmung im Feld „mood“, farben ist ein Thema von oben.
export const STIMMUNGEN = {
  staunen: { name: 'Zum Staunen', farben: 'Wissenschaft', motiv: 'planet' },
  nachdenken: { name: 'Zum Nachdenken', farben: 'Philosophie', motiv: 'lampe' },
  schmunzeln: { name: 'Zum Schmunzeln', farben: 'Alltag', motiv: 'sprechblasen' },
  nuetzlich: { name: 'Nützliches', farben: 'Natur', motiv: 'kompass' },
};
export const KURZ_BIS = 6; // Minuten für den Originalartikel
export const LANG_AB = 14;

// Nach so vielen Karten in Folge, die du nicht umgedreht hast, fragt der Feed noch einmal, worauf du Lust hast.
export const NICHTS_DABEI_NACH = 5;

// Jede wievielte Runde enthält eine Überraschung aus einem Thema, das du selten anklickst?
export const UEBERRASCHUNG_JEDE = 3;

// Beim Öffnen beginnt immer eine frische Runde. Lag die App nur im Hintergrund, erst nach so vielen Minuten.
export const FRISCH_NACH_MINUTEN = 10;

// Wann der Feed an Wünsche erinnert, die noch nicht bei Claude waren: ab so vielen oder nach so vielen Tagen.
// Danach ist erst einmal wieder Ruhe.
export const WUNSCHERINNERUNG = { abAnzahl: 4, nachTagen: 5, pauseTage: 3 };

// Wohin deine Wünsche gehen, wenn du die automatische Übertragung einrichtest, siehe uebertragung.js.
// Ein eigenes, privates Repository: Dieses hier ist öffentlich.
export const WUNSCHABLAGE = { name: 'wissens-feed-wuensche', repository: 'Niklas-A21/wissens-feed-wuensche', datei: 'wuensche.json' };

// Auf so viele Karten kommt in einer Runde ein Wort.
export const KARTEN_PRO_WORT = 5;

// So viele Fakten kommen pro Runde. Danach ist Schluss, damit das Wischen kein Selbstzweck wird.
export const FAKTEN_PRO_RUNDE = 5;
// Ein Fakt, der dir gefallen hat, schaut nach so vielen Tagen wieder vorbei. Danach je nachdem, was du antippst.
export const FAKT_WIEDER_NACH_TAGEN = { zuerst: 21, interessant: 45, mehr: 45, gewusst: 120, weiter: 3650 };

// Die Spiele
export const SPIEL = {
  runden: 5, // so viele Runden hat jedes Tagesspiel
  herzen: 3, // so oft kannst du im Endlos-Modus danebenliegen, dann ist Schluss
  ordnen: 4, // so viele Karten liegen beim Tagesspiel „Der Reihe nach“ in einer Runde
  wiederNachTagen: [2, 5, 14, 40, 90], // was daneben lag, beginnt wieder vorne
};

// Gelesenes auffrischen: Abstände in Tagen, bis etwas wiederkommt (Leitner-Prinzip).
export const WIEDERHOLUNG_NACH_TAGEN = [1, 3, 7, 21, 60];
// Auf so viele Karten kommt in einer Runde ein Begriff, ein behaltenes Wort oder eine Notiz.
export const KARTEN_PRO_AUFFRISCHUNG = 5;

// Nach so vielen Tagen erinnert die App leise an ein Backup.
export const BACKUP_NACH_TAGEN = 21;

// So viel zählt es fürs Interessenprofil, was du mit einer Karte machst. Vorbeiwischen steht oben bei VORBEI.
export const PUNKTE = {
  umgedreht: 1,
  originalGeoeffnet: 2,
  spaeter: 2,
  erklaerungGelesen: 3,
  notiz: 3,
  markierung: 3,
  originalGelesen: 4,
  mehr: 4,
  weniger: -4,
  // Sterne: 2,5 ist neutral, jeder Stern darüber oder darunter zählt so viel.
  stern: 2,
  faktInteressant: 1,
};
