// Kleine Helfer zum Bauen der Oberfläche.

// Beispiel: baue('p', { class: 'leise' }, 'Hallo')
// Texte werden immer als reiner Text eingefügt, nie als HTML.
export function baue(name, eigenschaften = {}, ...kinder) {
  const element = document.createElement(name);
  for (const [schluessel, wert] of Object.entries(eigenschaften)) {
    if (schluessel === 'klick') element.addEventListener('click', wert);
    else element.setAttribute(schluessel, wert);
  }
  element.append(...kinder.filter((kind) => kind != null && kind !== false && kind !== ''));
  return element;
}

const SYMBOLE = {
  teilen: 'M12 15V4M8 7.5 12 3.5l4 4M6 11.5v8h12v-8',
  drehen: 'M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5',
  mehr: 'M12 5v14M5 12h14',
  weniger: 'M5 12h14',
  spaeter: 'M7 4h10a1.5 1.5 0 0 1 1.5 1.5V20L12 15.5 5.5 20V5.5A1.5 1.5 0 0 1 7 4z',
  haken: 'M5 12.5l4.5 4.5L19 7.5',
  herz: 'M12 20C5 15 3.5 11.5 3.5 9a4.3 4.3 0 0 1 8.5-1.2A4.3 4.3 0 0 1 20.5 9c0 2.5-1.5 6-8.5 11z',
  zu: 'M6 6l12 12M18 6 6 18',
  zurueck: 'M14.5 5.5 8 12l6.5 6.5',
  notiz: 'M14.5 5.5l4 4M4 20l1-4.5L16 4.5a1.4 1.4 0 0 1 2 0l1.5 1.5a1.4 1.4 0 0 1 0 2L8.5 19z',
  hoeren: 'M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11',
  pause: 'M8.5 6v12M15.5 6v12',
  lupe: 'M10.5 17a6.5 6.5 0 1 1 0-13 6.5 6.5 0 0 1 0 13zM15.4 15.4 20 20',
  abspielen: 'M8 5v14l11-7z',
  extern: 'M8 16 18 6M10 6h8v8',
  griff: 'M6 9.5h12M6 14.5h12',
  artikel: 'M6 3.5h12v17H6zM9 8h6M9 12h6M9 16h3.5',
  stapel: 'M8.5 8h11v12.5h-11zM4.5 16V4h11',
  staffel: 'M4 5h16v11H4zM8 20h8M10.5 8v5l4-2.5z',
  buch: 'M12 6.5C10 5 7 4.5 3.5 5v13.5C7 18 10 18.5 12 20c2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20',
  raten: 'M8.5 9a3.5 3.5 0 1 1 5.2 3.1c-1.1.6-1.7 1.3-1.7 2.7M12 19v.1',
};

export function symbol(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'symbol');
  const pfad = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  pfad.setAttribute('d', SYMBOLE[name]);
  svg.append(pfad);
  return svg;
}

// „Ein **wichtiges** Wort“ wird zu Text mit Fettschrift, zum Einsetzen mit baue(…, ...mitFett(text)).
export const mitFett = (roh) => roh.split(/\*\*(.+?)\*\*/).map((text, i) => (i % 2 ? baue('strong', {}, text) : text)).filter(Boolean);

// Kurze Meldung am unteren Rand, verschwindet von selbst.
let uhr;
export function melde(text) {
  const meldung = document.querySelector('#meldung');
  meldung.textContent = text;
  meldung.classList.add('sichtbar');
  clearTimeout(uhr);
  uhr = setTimeout(() => meldung.classList.remove('sichtbar'), 2200);
}
