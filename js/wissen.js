// Bereich „Mein Wissen“: Gelesenes, Rückblick mit Grafiken und „Weißt du noch?“.
import { baueBibliothek } from './bibliothek.js';
import { baue } from './dom.js';
import { baueFragenkarte } from './fragenkarte.js';
import { passeSchriftAn } from './karte.js';
import { alleKarten } from './karten.js';
import { baueRueckblick } from './rueckblick.js';
import { kannSpielen } from './zeitpunkte.js';
import { baueSpielknopf } from './zeitspiel.js';
import { alleWiederholungen, dranSeiend, inhaltVon } from './wiederholungen.js';

const bereich = document.querySelector('#bereich-wissen');
const ANSICHTEN = { gelesen: 'Gelesen', rueckblick: 'Rückblick', fragen: 'Spielen' };
let ansicht = 'gelesen';
let zuletzt = null;

const reiter = baue('div', { class: 'reiter', role: 'group', 'aria-label': 'Was möchtest du sehen?' });
const inhalt = baue('div', {});
const bibliothek = baueBibliothek();
const buehne = baue('div', { class: 'buehne' });

export function starteWissen() {
  bereich.append(reiter, inhalt);
  for (const ereignis of ['bereichswechsel', 'sprachwechsel', 'kartenstand', 'leseansichtzu', 'spielzu']) document.addEventListener(ereignis, () => zeichne());
}

async function zeichne(thema) {
  if (bereich.hidden) return;
  const karten = await alleKarten();
  reiter.replaceChildren(...Object.entries(ANSICHTEN).map(([name, text]) =>
    baue('button', { type: 'button', 'aria-pressed': name === ansicht, klick: () => wechsle(name) }, text)));
  if (ansicht === 'gelesen') {
    if (!bibliothek.element.isConnected) inhalt.replaceChildren(bibliothek.element);
    bibliothek.zeige(karten, thema);
  } else if (ansicht === 'rueckblick') {
    inhalt.replaceChildren(...baueRueckblick(karten, (name) => wechsle('gelesen', name)));
  } else {
    inhalt.replaceChildren(...[kannSpielen() && baueSpielknopf(), buehne].filter(Boolean));
    zieheFrage(karten);
  }
}

function wechsle(name, thema) {
  ansicht = name;
  bereich.scrollTop = 0;
  zeichne(thema);
}

// Zieht eine Frage: zuerst, was gerade dran wäre, sonst irgendeine.
function zieheFrage(karten) {
  const nachId = new Map(karten.map((karte) => [karte.id, karte]));
  const brauchbar = (fragen) => fragen.filter((frage) => inhaltVon(frage, nachId.get(frage.karte)));
  const alle = brauchbar(alleWiederholungen());
  if (alle.length === 0) {
    buehne.replaceChildren(baue('p', { class: 'leer' }, 'Sobald du einen Artikel gelesen hast, kannst du hier in den spannendsten Gedanken daraus stöbern.'));
    return;
  }
  const ohneLetzte = (fragen) => fragen.filter((frage) => frage.id !== zuletzt);
  const topf = [ohneLetzte(brauchbar(dranSeiend())), ohneLetzte(alle), alle].find((fragen) => fragen.length > 0);
  const frage = topf[Math.floor(Math.random() * topf.length)];
  zuletzt = frage.id;

  const naechste = () => zieheFrage(karten);
  const karte = baueFragenkarte(frage, nachId.get(frage.karte), () => setTimeout(naechste, 500));
  karte.classList.add('aktiv');
  buehne.replaceChildren(karte, baue('button', { type: 'button', class: 'textknopf', klick: naechste }, 'Andere Frage'));
  passeSchriftAn(karte);
}
