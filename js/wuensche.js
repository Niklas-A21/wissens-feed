// Kartenwünsche: Was dich neugierig macht oder was du selbst einträgst, kann eine eigene Karte werden.
// Die App schreibt selbst keine Karten. Sie merkt sich den Wunsch, und du gibst die Liste an Claude weiter.
import { oeffneBlatt } from './blatt.js';
import { baue, melde, symbol } from './dom.js';
import { einstellungen } from './einstellungen.js';
import { alleKarten } from './karten.js';
import { WUNSCHERINNERUNG } from './konfiguration.js';
import { passendeKarten } from './passende.js';
import { baueSammlung } from './sammlung.js';
import { baueSchonda } from './schonda.js';
import { videoVon } from './video.js';

const lager = baueSammlung('wuensche'); // Felder: titel, genauer (was daran interessiert), seit, link, geschicktAm, kannte (Karten, die es beim Wünschen schon gab). Die id gehört zum Fakt oder Zeitpunkt oder beginnt mit "wunsch-".

// Jede Änderung sagt Bescheid, damit sie übertragen werden kann, siehe uebertragung.js.
const sagBescheid = (vorgang) => {
  document.dispatchEvent(new Event('wunschgeaendert'));
  return vorgang;
};
const sammlung = { ...lager, aendere: (...werte) => sagBescheid(lager.aendere(...werte)), entferne: (id) => sagBescheid(lager.entferne(id)) };

export const ladeWuensche = sammlung.lade;
export const istGewuenscht = (id) => Boolean(sammlung.hole(id));
export const vergissWunsch = sammlung.entferne;

// Was es beim Wünschen schon gab, erfüllt den Wunsch nicht: Dann willst du etwas Neues dazu.
const erfuellt = (wunsch, karte) => karte.wish === wunsch.id && !wunsch.kannte?.includes(karte.id);

// Wünsche, zu denen noch keine neue Karte gekommen ist, der älteste zuerst.
export function offeneWuensche(karten) {
  return sammlung.alle().filter((wunsch) => !karten.some((karte) => erfuellt(wunsch, karte))).sort((a, b) => a.seit - b.seit);
}

// Ein nackter Videolink sagt beim Lesen nichts, deshalb steht dort „YouTube-Video“.
export const nameVon = ({ titel, link }) => (link && titel === link && videoVon(link) ? 'YouTube-Video' : titel);

// Derselbe Link muss nicht zweimal auf der Liste stehen.
export const stehtSchonDa = (link, karten) => Boolean(videoVon(link)) && offeneWuensche(karten).some((wunsch) => videoVon(wunsch.link) === videoVon(link));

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

// Zu einem Fakt oder Zeitpunkt mehr wissen wollen.
export async function wuenscheMehr({ id, title }) {
  await sammlung.aendere(id, { titel: title, seit: Date.now() });
  const kannte = (await alleKarten()).filter(({ wish }) => wish === id).map((karte) => karte.id);
  if (kannte.length > 0 && istGewuenscht(id)) await sammlung.aendere(id, { kannte });
}

// Ein eigener Wunsch: ein Thema, ein Wort, eine Person oder nur ein Link.
export const merkeWunsch = (titel, link = '') => sammlung.aendere(`wunsch-${Date.now()}`, { titel, link, seit: Date.now() });

// Wünsche, zu denen die Karte schon da ist: [{ id, karte }]
export function erfuellteWuensche(karten) {
  return sammlung.alle().flatMap((wunsch) => karten.filter((karte) => erfuellt(wunsch, karte)).map((karte) => ({ id: wunsch.id, karte })));
}

// Alle Karten, die zu einem deiner Wünsche passen, auch wenn sie nicht eigens dafür geschrieben wurden.
export const kartenZuWuenschen = (karten) => new Set(sammlung.alle().flatMap((wunsch) => passendeKarten(wunsch, karten)));

// Zum Ändern eines Wunschs: worum es geht und was daran besonders interessiert. Gespeichert wird beim Tippen.
// fertig() läuft nach „Fertig“ und nach „Wunsch entfernen“.
export function baueWunschfelder(id, fertig) {
  const start = { ...sammlung.hole(id) };
  const titel = baue('input', { class: 'notizfeld', type: 'text', maxlength: '300', autocomplete: 'off', 'aria-label': 'Worum geht es?' });
  const genauer = baue('textarea', { class: 'notizfeld', rows: '3', maxlength: '600', 'aria-label': 'Was genau interessiert dich?', placeholder: 'Zum Beispiel: vor allem sein Hauptwerk. Dürfen auch zwei Karten sein.' });
  titel.value = start.titel;
  genauer.value = start.genauer ?? '';
  const sichere = () => {
    const neu = { titel: titel.value.trim() || start.titel, genauer: genauer.value.trim() };
    const anders = neu.titel !== start.titel || neu.genauer !== (start.genauer ?? '');
    // Was Claude noch in der alten Fassung kennt, wird beim nächsten Mal wieder mitgeschickt.
    versuche(sammlung.aendere(id, { ...neu, geschicktAm: anders ? null : start.geschicktAm }));
  };
  for (const feld of [titel, genauer]) feld.addEventListener('input', sichere);
  const entferne = () => versuche(vergissWunsch(id)).then(fertig);
  return baue('div', { class: 'wunschfelder' },
    baue('label', {}, 'Worum geht es?', titel), baue('label', {}, 'Was genau interessiert dich? (freiwillig)', genauer),
    baue('button', { type: 'button', class: 'gross voll', klick: fertig }, 'Fertig'),
    baue('button', { type: 'button', class: 'textknopf', klick: entferne }, 'Wunsch entfernen'));
}

const versuche = (vorgang) => vorgang.catch((fehler) => {
  console.error(fehler);
  melde('Das konnte leider nicht gespeichert werden.');
});

// „Dazu will ich mehr“. Ein Tipp genügt, danach kannst du noch sagen, was genau dich interessiert.
export function baueWunschknopf({ id, title }) {
  const wort = baue('span', {});
  const knopf = baue('button', { type: 'button', class: 'wunschknopf', klick: () => tippe() }, symbol('herz'), wort);
  const mehr = baue('button', { type: 'button', class: 'textknopf', klick: () => oeffne() });
  const schonda = baueSchonda();
  const zeige = () => {
    const gewuenscht = istGewuenscht(id);
    knopf.setAttribute('aria-pressed', gewuenscht);
    wort.textContent = gewuenscht ? 'Karte gewünscht' : 'Dazu will ich mehr';
    mehr.hidden = !gewuenscht;
    mehr.textContent = sammlung.hole(id)?.genauer ? 'Ändern' : 'Was genau?';
    return schonda.zeige(gewuenscht ? { id, titel: title } : null);
  };
  const oeffne = () => {
    const schliesse = oeffneBlatt({ titel: 'Dazu will ich mehr', inhalt: [baueWunschfelder(id, () => schliesse())], beimSchliessen: zeige });
  };
  async function tippe() {
    // Was du dazugeschrieben hast, soll nicht durch einen Tipp aufs Herz verschwinden.
    if (sammlung.hole(id)?.genauer) return oeffne();
    const neu = !istGewuenscht(id);
    versuche(neu ? wuenscheMehr({ id, title }) : sammlung.entferne(id));
    const vorhandene = await zeige();
    if (!neu || !istGewuenscht(id)) return;
    // Die Meldung würde sonst die Karten verdecken, die es schon gibt.
    if (vorhandene.length === 0) melde('Gemerkt. Deine Wünsche stehen unter „Mein Wissen“.');
  }
  zeige();
  return baue('div', { class: 'wunschzeile' }, knopf, mehr, schonda.kasten);
}

// Dieselbe Liste als Daten, für die automatische Übertragung.
export const wunschListe = (karten, wuensche) => wuensche.map(({ id, titel, link, genauer, seit, kannte }) => ({
  wish: id, titel, genauer: genauer || undefined, link: link || undefined, seit: new Date(seit).toLocaleDateString('sv'), kannte,
  vorhanden: passendeKarten({ id, titel, link }, karten).map((karte) => karte.title),
}));

export const wunschText = (karten, wuensche = offeneWuensche(karten)) => wuensche.map(({ id, titel, link, genauer }) => {
  const vorhandene = passendeKarten({ id, titel, link }, karten).map((karte) => `„${karte.title}“`);
  return `- ${titel}${link && !titel.includes(link) ? ` ${link}` : ''}${genauer ? `. Genauer: ${genauer.replace(/\s+/g, ' ')}` : ''}${vorhandene.length > 0 ? `. Habe ich schon: ${vorhandene.join(' und ')}` : ''} ("wish":"${id}")`;
}).join('\n');
