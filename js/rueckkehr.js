// Auf dem iPhone bleibt die App oft tagelang im Hintergrund offen. Kommst du nach einer Weile zurück,
// soll sich das anfühlen wie neu geöffnet. Wer dann etwas auffrischen will, meldet sich hier an.
import { FRISCH_NACH_MINUTEN } from './konfiguration.js';

const aufgaben = [];
let wegSeit = null;

export const beiRueckkehr = (aufgabe) => aufgaben.push(aufgabe);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    wegSeit = Date.now();
    return;
  }
  const lange = wegSeit && Date.now() - wegSeit > FRISCH_NACH_MINUTEN * 60 * 1000;
  wegSeit = null;
  if (lange) aufgaben.forEach((aufgabe) => aufgabe());
});
