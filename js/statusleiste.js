// Färbt den Streifen mit Uhrzeit und Akku passend zu dem, was darunter zu sehen ist.
// Der Browser liest die Farbe aus dem <meta name="theme-color"> in index.html.

export function faerbeStatusleiste() {
  const bereich = document.querySelector('.bereich:not([hidden])');
  // Flächen mit eigener Farbe tragen data-statusfarbe, sonst gilt das Papier der Seite.
  const flaeche = bereich?.querySelector('[data-statusfarbe]') ?? document.body;
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(flaeche).backgroundColor;
}

// Wechselt das iPhone zwischen Hell und Dunkel, ändert sich auch die Papierfarbe.
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', faerbeStatusleiste);
