// Kartenwünsche: Was dich neugierig macht oder was du selbst einträgst, kann eine eigene Karte werden.
// Die App schreibt selbst keine Karten. Sie merkt sich den Wunsch, und du gibst die Liste an Claude weiter.
import { baue, melde, symbol } from './dom.js';
import { einstellungen } from './einstellungen.js';
import { WUNSCHERINNERUNG } from './konfiguration.js';
import { baueSammlung } from './sammlung.js';

const sammlung = baueSammlung('wuensche'); // Felder: titel, seit, link, geschicktAm. Die id gehört zum Fakt oder Zeitpunkt oder beginnt mit "wunsch-".

export const ladeWuensche = sammlung.lade;
export const istGewuenscht = (id) => Boolean(sammlung.hole(id));
export const vergissWunsch = sammlung.entferne;

// Wünsche, zu denen es noch keine Karte gibt, der älteste zuerst.
export function offeneWuensche(karten) {
  const erfuellt = new Set(karten.map(({ wish }) => wish));
  return sammlung.alle().filter(({ id }) => !erfuellt.has(id)).sort((a, b) => a.seit - b.seit);
}

// Wünsche, die Claude noch nicht kennt.
export const neueWuensche = (karten) => offeneWuensche(karten).filter(({ geschicktAm }) => !geschicktAm);

export async function merkeGeschickt(wuensche) {
  for (const { id } of wuensche) await sammlung.aendere(id, { geschicktAm: Date.now() });
}

// Hat sich genug angesammelt, um freundlich daran zu erinnern?
export function erinnerungFaellig(karten, jetzt = Date.now()) {
  const vorTagen = (tage) => jetzt - tage * 24 * 60 * 60 * 1000;
  if (einstellungen.wunschErinnertAm > vorTagen(WUNSCHERINNERUNG.pauseTage)) return false;
  const neue = neueWuensche(karten);
  return neue.length >= WUNSCHERINNERUNG.abAnzahl || neue[0]?.seit < vorTagen(WUNSCHERINNERUNG.nachTagen);
}

// Ein eigener Wunsch: ein Thema, ein Wort, eine Person oder nur ein Link.
export const merkeWunsch = (titel, link = '') => sammlung.aendere(`wunsch-${Date.now()}`, { titel, link, seit: Date.now() });

// Wünsche, zu denen die Karte schon da ist: [{ id, karte }]
export function erfuellteWuensche(karten) {
  return karten.filter(({ wish }) => wish && istGewuenscht(wish)).map((karte) => ({ id: karte.wish, karte }));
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
    if (neu) melde('Gemerkt. Deine Wünsche stehen unter „Mein Wissen“.');
  });
  return knopf;
}

export const wunschText = (karten, wuensche = offeneWuensche(karten)) => wuensche.map(({ id, titel, link }) => `- ${titel}${link && link !== titel ? ` ${link}` : ''} ("wish":"${id}")`).join('\n');
