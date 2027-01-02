// Alles, was die Adresse eines Videos verrät. Hier wird nirgends nachgefragt, das Vorschaubild holt vorschau.js.

const KENNUNG = /^[\w-]{11}$/;

// Die Kennung eines YouTube-Videos, '' bei allem anderen. Teilen-Links, Shorts und die Handyseite zählen auch.
export function videoVon(link) {
  if (!link || !URL.canParse(link)) return '';
  const { hostname, pathname, searchParams } = new URL(link);
  const seite = hostname.replace(/^(www|m|music)\./, '');
  const [erster, zweiter] = pathname.split('/').filter(Boolean);
  const kennung = seite === 'youtu.be' ? erster
    : seite !== 'youtube.com' ? ''
    : erster === 'watch' ? searchParams.get('v') : ['shorts', 'live', 'embed'].includes(erster) ? zweiter : '';
  return KENNUNG.test(kennung ?? '') ? kennung : '';
}

// Dasselbe Video hat immer dieselbe Adresse. Eine Startzeit im Link bleibt erhalten, Playlist und Zählkram nicht.
export function glatterVideolink(link) {
  const video = videoVon(link);
  if (!video) return link;
  const ab = new URL(link).searchParams.get('t');
  return `https://www.youtube.com/watch?v=${video}${/^[\dhms]+$/.test(ab ?? '') ? `&t=${ab}` : ''}`;
}

export const linkAb = (link, sekunden) => `https://www.youtube.com/watch?v=${videoVon(link)}&t=${sekunden}s`;

// 247 wird 4:07, 3727 wird 1:02:07
export function zeitmarke(sekunden) {
  const [stunden, minuten, rest] = [Math.floor(sekunden / 3600), Math.floor(sekunden / 60) % 60, sekunden % 60];
  return [...(stunden ? [stunden, String(minuten).padStart(2, '0')] : [minuten]), String(rest).padStart(2, '0')].join(':');
}

export const dauerText = (minuten) => (minuten < 90 ? `${minuten} Min` : `${Math.floor(minuten / 60)} Std${minuten % 60 ? ` ${minuten % 60} Min` : ''}`);
