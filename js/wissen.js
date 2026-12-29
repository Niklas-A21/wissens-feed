// Bereich „Mein Wissen“: alles Gelesene, alles Gemerkte, dein Lexikon und der Rückblick mit Grafiken.
import { baueBibliothek } from './bibliothek.js';
import { baue } from './dom.js';
import { baueGemerktes } from './gemerkt.js';
import { alleKarten } from './karten.js';
import { baueLexikon } from './lexikon.js';
import { baueRueckblick } from './rueckblick.js';

const bereich = document.querySelector('#bereich-wissen');
const ANSICHTEN = { gelesen: 'Gelesen', gemerkt: 'Gemerkt', lexikon: 'Lexikon', rueckblick: 'Rückblick' };
let ansicht = 'gelesen';

const reiter = baue('div', { class: 'reiter', role: 'group', 'aria-label': 'Was möchtest du sehen?' });
const inhalt = baue('div', {});
const seiten = { gelesen: baueBibliothek(), gemerkt: baueGemerktes(), lexikon: baueLexikon() };

export function starteWissen() {
  bereich.append(reiter, inhalt);
  for (const ereignis of ['bereichswechsel', 'sprachwechsel', 'kartenstand', 'leseansichtzu', 'wortstand']) document.addEventListener(ereignis, () => zeichne());
}

async function zeichne(thema) {
  if (bereich.hidden) return;
  const karten = await alleKarten();
  reiter.replaceChildren(...Object.entries(ANSICHTEN).map(([name, text]) =>
    baue('button', { type: 'button', 'aria-pressed': name === ansicht, klick: () => wechsle(name) }, text)));
  if (ansicht === 'rueckblick') {
    inhalt.replaceChildren(...baueRueckblick(karten, (name) => wechsle('gelesen', name)));
    return;
  }
  const seite = seiten[ansicht];
  if (!seite.element.isConnected) inhalt.replaceChildren(seite.element);
  seite.zeige(karten, thema);
}

function wechsle(name, thema) {
  ansicht = name;
  bereich.scrollTop = 0;
  zeichne(thema);
}
