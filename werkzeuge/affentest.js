// Tippt eine Weile wild durch die ganze App und meldet Fehler und Sackgassen.
// Testserver starten, App öffnen und in der Konsole eingeben:
//   (await import('/werkzeuge/affentest.js')).teste(20)
// Nur auf dem Testserver benutzen, denn es schreibt Notizen, Sterne und Wünsche.
const warte = (ms) => new Promise((fertig) => setTimeout(fertig, ms));
const eins = (liste) => liste[Math.floor(Math.random() * liste.length)];
const TABU = /löschen|sichern|einspielen|backup|verbinden|trennen|schicken|weiterschicken|importieren|datei/i; // Öffnet Fenster des Geräts oder verlässt die App.

// Was ein Finger gerade treffen könnte: sichtbar, im Bild und nicht von etwas anderem verdeckt.
function treffbar(element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  const [x, y] = [left + width / 2, top + height / 2];
  if (width < 2 || x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
  const oben = document.elementFromPoint(x, y);
  return Boolean(oben) && (element.contains(oben) || oben.contains(element));
}

const beschreibe = (element) => `${element.className || element.tagName} „${(element.getAttribute('aria-label') ?? element.textContent).trim().slice(0, 40)}“`;

export async function teste(sekunden = 20) {
  const fehler = new Map();
  const weg = [];
  const notiere = (text) => fehler.set(text, fehler.get(text) ?? weg.slice(-6).join(' → '));
  const beiFehler = ({ message, reason }) => notiere(`Skriptfehler: ${message ?? reason?.stack ?? reason}`);
  const konsole = console.error;
  console.error = (...teile) => { notiere(`Konsole: ${teile.map((teil) => teil?.stack ?? teil).join(' ').slice(0, 300)}`); konsole(...teile); };
  addEventListener('error', beiFehler);
  addEventListener('unhandledrejection', beiFehler);
  const bremse = (ereignis) => ereignis.target.closest('a[target]') && ereignis.preventDefault();
  addEventListener('click', bremse, true);

  const gesehen = new Map();
  const ende = Date.now() + sekunden * 1000;
  let leer = 0;
  while (Date.now() < ende) {
    const knoepfe = [...document.querySelectorAll('button:not(:disabled), a[href], select, input, textarea')].filter((element) => !element.closest('[inert]') && !TABU.test(element.textContent) && treffbar(element));
    // Ein Blatt, das gerade hereinfährt, braucht einen Moment. Erst nach zwei Sekunden ist es eine Sackgasse.
    if (knoepfe.length === 0) {
      if (++leer > 20) {
        notiere('Sackgasse: nichts zum Antippen');
        break;
      }
      await warte(100);
      continue;
    }
    leer = 0;
    if (Math.random() < 0.3) document.querySelector('#feed').scrollBy({ top: innerHeight * eins([1, 1, 1, -1]), behavior: 'instant' });
    // Selten Getipptes zuerst, sonst bleibt der Test an den großen Knöpfen hängen.
    const ziel = knoepfe.map((element) => [(gesehen.get(beschreibe(element)) ?? 0) + Math.random() * 2, element]).sort(([a], [b]) => a - b)[0][1];
    const name = beschreibe(ziel);
    gesehen.set(name, (gesehen.get(name) ?? 0) + 1);
    weg.push(name);
    if (ziel.matches('select')) {
      ziel.value = eins([...ziel.options]).value;
      ziel.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (ziel.matches('textarea, input:not([type=range], [type=checkbox], [type=file])')) {
      ziel.value = eins(['', 'Test', '<b>fett</b>', 'ß „Zitat“ 🦆', 'x'.repeat(500)]);
      ziel.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (!ziel.matches('[type=file]')) ziel.click();
    await warte(45);
    if (document.documentElement.scrollWidth > innerWidth + 1) notiere(`Seite breiter als der Bildschirm nach ${name}`);
    // Steht irgendwo ein Platzhalter aus dem Code statt Text?
    const text = [...document.querySelectorAll('.blatt, .lese, .spiel, .bereich:not([hidden])')].map((teil) => teil.innerText).join(' ');
    const muell = /\b(undefined|NaN|null|false|\[object|Invalid Date)\b.{0,30}/.exec(text);
    if (muell) notiere(`Seltsamer Text: „${muell[0]}“`);
  }
  console.error = konsole;
  removeEventListener('error', beiFehler);
  removeEventListener('unhandledrejection', beiFehler);
  removeEventListener('click', bremse, true);
  return { tipps: weg.length, verschiedene: gesehen.size, fehler: [...fehler] };
}
