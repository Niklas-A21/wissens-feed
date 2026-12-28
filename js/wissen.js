// Bereich „Mein Wissen“: eine Frage nach der anderen, ganz ohne Zähler.
import { baue } from './dom.js';
import { baueFragenkarte } from './fragenkarte.js';
import { passeSchriftAn } from './karte.js';
import { alleKarten } from './karten.js';
import { alleWiederholungen, dranSeiend, inhaltVon } from './wiederholungen.js';

const bereich = document.querySelector('#bereich-wissen');
const buehne = baue('div', { class: 'buehne' });
let zuletzt = null;

export function starteWissen() {
  bereich.append(buehne);
  document.addEventListener('bereichswechsel', ziehe);
  document.addEventListener('sprachwechsel', ziehe);
}

// Zieht eine Frage: zuerst, was gerade dran wäre, sonst irgendeine.
async function ziehe() {
  if (bereich.hidden) return;
  const nachId = new Map((await alleKarten()).map((karte) => [karte.id, karte]));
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

  const karte = baueFragenkarte(frage, nachId.get(frage.karte), () => setTimeout(ziehe, 500));
  karte.classList.add('aktiv');
  buehne.replaceChildren(karte, baue('button', { type: 'button', class: 'textknopf', klick: ziehe }, 'Andere Frage'));
  passeSchriftAn(karte);
}
