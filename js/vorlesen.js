// Liest die Erklärung mit der Stimme des Geräts vor, damit du nicht auf den Bildschirm schauen musst.
import { zumVorlesen } from './aussprache.js';
import { baue, melde, symbol } from './dom.js';
import { einstellungen } from './einstellungen.js';

const sprecher = window.speechSynthesis;
sprecher?.getVoices(); // Manche Browser laden die Liste der Stimmen erst nach der ersten Nachfrage.

// Am Laptop schicken manche Stimmen den Text ins Internet. Die benutzt die App nie.
// Gibt null zurück, wenn es nur solche gibt, und {} für die normale Stimme des Geräts.
function waehleStimme(sprache) {
  const passende = sprecher.getVoices().filter(({ lang }) => lang.toLowerCase().startsWith(sprache));
  const eigene = passende.filter((stimme) => stimme.localService);
  if (passende.length > 0 && eigene.length === 0) return null;
  const gewaehlt = eigene.find(({ voiceURI }) => voiceURI === einstellungen.stimmen[sprache]);
  const gute = gewaehlt ?? eigene.find(({ name }) => /premium|enhanced|erweitert/i.test(name));
  const stimme = gute ?? (eigene.length < passende.length ? eigene[0] : null);
  return stimme ? { voice: stimme, lang: stimme.lang } : {};
}

const SPRACHEN = { de: 'de-DE', en: 'en-GB' };
const PROBEN = { de: 'Schön, dass du da bist. Im 4. Jahrhundert v. Chr. beobachtete Aristoteles, dass kranke Hunde Gras fressen.', en: 'Good to have you here. Aristotle noticed that sick dogs eat grass.' };

// Die Stimmen, die auf diesem Gerät liegen. Eine Auswahl lohnt sich erst ab zwei.
export const stimmenFuer = (sprache) => (sprecher?.getVoices() ?? []).filter(({ lang, localService }) => localService && lang.toLowerCase().startsWith(sprache));

export function spieleProbe(sprache) {
  const probe = new SpeechSynthesisUtterance(zumVorlesen(PROBEN[sprache], sprache));
  Object.assign(probe, { lang: SPRACHEN[sprache], rate: einstellungen.vorlesetempo, ...waehleStimme(sprache) });
  sprecher.cancel();
  sprecher.speak(probe);
}

// Spricht ein einzelnes Wort, etwas langsamer als normal. null, wenn das Gerät keine Stimme hat.
export function baueAussprache(wort, sprache = 'de') {
  if (!sprecher || !window.SpeechSynthesisUtterance) return null;
  let aeusserung; // Ohne Verweis räumt der Browser sie manchmal zu früh weg.
  return baue('button', { type: 'button', class: 'nur-symbol', 'aria-label': `„${wort}“ anhören`, klick: () => {
    const stimme = waehleStimme(sprache);
    if (!stimme) return melde('Auf diesem Gerät fehlt dafür eine Stimme.');
    sprecher.cancel();
    aeusserung = new SpeechSynthesisUtterance(zumVorlesen(wort, sprache));
    Object.assign(aeusserung, { lang: SPRACHEN[sprache], rate: 0.85, ...stimme });
    sprecher.speak(aeusserung);
  } }, symbol('hoeren'));
}

// rolle: das scrollende Element mit dem Text. beimEnde() wird aufgerufen, wenn alles vorgelesen ist.
// Gibt null zurück, wenn das Gerät nicht vorlesen kann.
export function baueVorleser(rolle, beimEnde) {
  if (!sprecher || !window.SpeechSynthesisUtterance) return null;
  const knopf = baue('button', { type: 'button', class: 'kopf-knopf', klick: () => (lauf ? stoppe() : starte()) });
  let lauf = null; // Das laufende Vorlesen: { aeusserung, wach }
  let aktuell = null; // Der Absatz, der gerade oder zuletzt dran war

  const zeige = () => {
    knopf.replaceChildren(symbol(lauf ? 'pause' : 'hoeren'));
    knopf.setAttribute('aria-label', lauf ? 'Vorlesen anhalten' : 'Vorlesen');
  };
  const teile = () => [...rolle.querySelectorAll('h1, .bisher > *, .lese-text :is(h2, h3, p, li), .kuerze > :is(h2, .kuerze-text), .erzaehlen > :not(button)')];
  const istZuSehen = (element) => {
    const rahmen = rolle.getBoundingClientRect();
    const { top, bottom } = element.getBoundingClientRect();
    return bottom > rahmen.top + 10 && top < rahmen.bottom - 10;
  };

  // Weiter geht es, wo du aufgehört hast, oder dort, wohin du inzwischen gescrollt bist.
  function starte() {
    const alle = teile();
    const von = aktuell?.isConnected && istZuSehen(aktuell) ? aktuell : alle.find(istZuSehen) ?? alle[0];
    lauf = {};
    zeige();
    haltWach(lauf);
    if (sprecher.speaking || sprecher.pending) sprecher.cancel();
    sprich(lauf, alle, alle.indexOf(von));
  }

  function sprich(dieser, alle, nr) {
    if (lauf !== dieser) return;
    const element = alle[nr];
    if (!element) {
      stoppe();
      aktuell = null;
      beimEnde();
      return;
    }
    const sprache = element.closest('[lang]').lang;
    const stimme = waehleStimme(sprache);
    if (!stimme) {
      stoppe();
      melde('Auf diesem Gerät fehlt dafür eine Stimme.');
      return;
    }
    // Mitscrollen nur, solange du nicht selbst woanders hingescrollt bist.
    const folgt = !aktuell?.isConnected || istZuSehen(aktuell);
    aktuell?.classList.remove('spricht');
    aktuell = element;
    element.classList.add('spricht');
    if (folgt && nr > 0) element.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

    const aeusserung = new SpeechSynthesisUtterance(zumVorlesen(element.textContent, sprache));
    Object.assign(aeusserung, { lang: SPRACHEN[sprache], rate: einstellungen.vorlesetempo, ...stimme });
    aeusserung.onend = () => sprich(dieser, alle, nr + 1);
    aeusserung.onerror = () => lauf === dieser && stoppe();
    dieser.aeusserung = aeusserung; // Ohne Verweis räumt der Browser sie manchmal zu früh weg.
    sprecher.speak(aeusserung);
  }

  function stoppe() {
    if (!lauf) return;
    lauf.vorbei = true;
    lauf.wach?.release().catch(() => {});
    lauf = null;
    sprecher.cancel();
    aktuell?.classList.remove('spricht');
    zeige();
  }

  zeige();
  return { knopf, stoppe };
}

// Geht der Bildschirm aus, verstummt das iPhone. Deshalb bleibt er beim Vorlesen an.
async function haltWach(lauf) {
  try {
    lauf.wach = await navigator.wakeLock?.request('screen');
    if (lauf.vorbei) await lauf.wach?.release();
  } catch { /* Zum Beispiel im Stromsparmodus. Dann eben nicht. */ }
}
