// Alles, was man ohne Programmierkenntnisse anpassen können soll.

// Thema → Farbe. Weiße Schrift muss darauf gut lesbar sein, also keine hellen Töne.
export const THEMENFARBEN = {
  Psychologie: '#5b3fd6',
  Sprache: '#0f7a66',
  Gesellschaft: '#c2410c',
  Philosophie: '#1f2f6b',
  Wissenschaft: '#1c69b8',
  Geschichte: '#7a4a2b',
};

// Für Themen, die oben noch nicht stehen.
export const STANDARDFARBE = '#4a4f57';

// So viele Karten hat eine Runde. Danach kommt „Fertig für jetzt“.
export const RUNDENGROESSE = 8;

// Nach wie vielen Tagen taucht eine Karte frühestens wieder auf?
export const WIEDER_NACH_TAGEN = {
  mehr: 1, // „Mehr davon“ gedrückt
  gewischt: 2, // nur weitergewischt
  umgedreht: 5, // Klappentext angesehen, sonst nichts
  weniger: 90, // „Weniger davon“ gedrückt
};

// Ohne Reaktion verdoppelt sich der Abstand jedes Mal, aber höchstens bis hierhin.
export const HOECHSTENS_TAGE = 30;
