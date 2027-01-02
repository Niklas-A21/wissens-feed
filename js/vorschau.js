// Das Vorschaubild eines YouTube-Videos. Es kommt direkt von YouTube, sobald eine Videokarte oder ein
// Videowunsch zu sehen ist, ohne Cookies und ohne zu verraten, von welcher Seite die Anfrage kommt.
// Lädt nichts (kein Internet, Video gelöscht), bleibt das Kästchen unsichtbar und die Zeichnung zu sehen.
import { baue, symbol } from './dom.js';
import { videoVon } from './video.js';

// Das große Bild gibt es nicht zu jedem Video, das zweite immer.
const GROESSEN = ['maxresdefault', 'hqdefault'];
const PLATZHALTER = 120; // So breit ist das graue Ersatzbild von YouTube.

export function baueVorschau(link, { klein = false, abspielen = false } = {}) {
  const video = videoVon(link);
  if (!video) return null;
  const groessen = klein ? GROESSEN.slice(1) : [...GROESSEN];
  const bild = baue('img', { alt: '', decoding: 'async', referrerpolicy: 'no-referrer' });
  const rahmen = baue('span', { class: klein ? 'vorschau klein-vorschau' : 'vorschau' }, bild, abspielen && symbol('abspielen'));
  const naechstes = () => {
    const groesse = groessen.shift();
    if (groesse) bild.src = `https://i.ytimg.com/vi/${video}/${groesse}.jpg`;
  };
  bild.addEventListener('load', () => (bild.naturalWidth > PLATZHALTER ? rahmen.classList.add('da') : naechstes()));
  bild.addEventListener('error', naechstes);
  naechstes();
  return rahmen;
}
