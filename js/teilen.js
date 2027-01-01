// Etwas an Freunde weiterschicken, über das Teilen-Menü des iPhones. Die App selbst verschickt nichts.
import { baue, melde, symbol } from './dom.js';

async function teile(text, url) {
  const ganz = [text, url].filter(Boolean).join('\n\n');
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.share) return await navigator.share({ text: ganz });
    await navigator.clipboard.writeText(ganz);
    melde('Kopiert.');
  } catch (fehler) {
    if (fehler.name !== 'AbortError') melde('Das hat leider nicht geklappt.');
  }
}

// „Zum Weitererzählen“: der eine Satz für ein Gespräch, mit Knopf zum Weiterschicken. Der Link führt zum Original.
export const baueErzaehlbox = ({ tell, sprache = 'de' }, { source }, ueberschrift = 'h3') => baue('aside', { class: 'erzaehlen', lang: sprache },
  baue(ueberschrift, {}, sprache === 'en' ? 'Worth telling' : 'Zum Weitererzählen'), baue('p', {}, tell),
  baue('button', { type: 'button', class: 'teilknopf', lang: 'de', klick: () => teile(tell, source?.url) }, symbol('teilen'), 'Weiterschicken'));
