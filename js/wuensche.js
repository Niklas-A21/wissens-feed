// Kartenwünsche: Was dich in den Spielen oder bei den Fakten neugierig macht, kann eine eigene Karte werden.
// Die App schreibt selbst keine Karten. Sie merkt sich den Wunsch, und du gibst die Liste an Claude weiter.
import { baue, melde, symbol } from './dom.js';
import { baueSammlung } from './sammlung.js';

const sammlung = baueSammlung('wuensche'); // Felder: titel, seit. Die id gehört zum Fakt oder Zeitpunkt.

export const ladeWuensche = sammlung.lade;
export const istGewuenscht = (id) => Boolean(sammlung.hole(id));
export const vergissWunsch = sammlung.entferne;

// Wünsche, zu denen es noch keine Karte gibt, der älteste zuerst.
export function offeneWuensche(karten) {
  const erfuellt = new Set(karten.map(({ wish }) => wish));
  return sammlung.alle().filter(({ id }) => !erfuellt.has(id)).sort((a, b) => a.seit - b.seit);
}

export function baueWunschknopf({ id, title }) {
  const wort = baue('span', {});
  const knopf = baue('button', { type: 'button', class: 'wunschknopf' }, symbol('herz'), wort);
  const zeige = () => {
    knopf.setAttribute('aria-pressed', istGewuenscht(id));
    wort.textContent = istGewuenscht(id) ? 'Karte gewünscht' : 'Dazu will ich mehr';
  };
  zeige();
  knopf.addEventListener('click', () => {
    const neu = !istGewuenscht(id);
    const vorgang = neu ? sammlung.aendere(id, { titel: title, seit: Date.now() }) : sammlung.entferne(id);
    vorgang.catch((fehler) => {
      console.error(fehler);
      melde('Das konnte leider nicht gespeichert werden.');
    });
    zeige();
    if (neu) melde('Gemerkt. Deine Wünsche stehen unter „Mehr“.');
  });
  return knopf;
}

export const wunschText = (karten) => offeneWuensche(karten).map(({ id, titel }) => `- ${titel} ("wish":"${id}")`).join('\n');
