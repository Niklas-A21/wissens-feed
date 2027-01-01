// Etwas an Freunde weiterschicken, über das Teilen-Menü des iPhones. Die App selbst verschickt nichts.
import { baue, melde, symbol } from './dom.js';
import { istMitgenommen, nimmMit } from './wiederholungen.js';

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

// Wer etwas weitererzählt, behält es am besten. Mitgenommenes steht bei „Gemerkt“ und kommt nach ein paar Tagen wieder.
export function baueMitnehmknopf({ id }) {
  const text = baue('span', {});
  const knopf = baue('button', { type: 'button', class: 'teilknopf', lang: 'de', klick: () => {
    const an = !istMitgenommen(id);
    nimmMit(id, an).catch((fehler) => {
      console.error(fehler);
      melde('Das konnte leider nicht gespeichert werden.');
    });
    zeige();
    melde(an ? 'Liegt bei „Gemerkt“ und kommt bald mal wieder.' : 'Nicht mehr vorgemerkt.');
  } }, symbol('herz'), text);
  const zeige = () => {
    knopf.setAttribute('aria-pressed', istMitgenommen(id));
    text.textContent = istMitgenommen(id) ? 'Mitgenommen' : 'Nehm ich mit';
  };
  zeige();
  return knopf;
}

export const baueTeilknopf = (tell, source) => baue('button', { type: 'button', class: 'teilknopf', lang: 'de', klick: () => teile(tell, source?.url) }, symbol('teilen'), 'Weiterschicken');

// „Zum Weitererzählen“: der eine Satz für ein Gespräch. Der Link beim Weiterschicken führt zum Original.
export const baueErzaehlbox = ({ tell, sprache = 'de' }, karte, ueberschrift = 'h3') => baue('aside', { class: 'erzaehlen', lang: sprache },
  baue(ueberschrift, {}, sprache === 'en' ? 'Worth telling' : 'Zum Weitererzählen'), baue('p', {}, tell),
  baue('div', { class: 'teilknoepfe' }, baueMitnehmknopf(karte), baueTeilknopf(tell, karte.source)));
