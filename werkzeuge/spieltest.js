// Spielt alle Spiele von selbst durch, wie mit dem Finger, und meldet jeden Fehler.
// Vor jedem Hochladen von Spieländerungen: Testserver starten, App öffnen und in der Konsole eingeben:
//   (await import('/werkzeuge/spieltest.js')).teste()
// Nur auf dem Testserver benutzen, denn es verändert Punkte und Rekorde.
import { oeffneSpiel, SPIELE, tagesstand } from '../js/spiel.js';

const warte = (ms) => new Promise((fertig) => setTimeout(fertig, ms));
const huelle = () => document.querySelector('.spiel:not(.geht)');
const gesperrt = () => document.querySelector('#bereiche').inert;

// Macht den nächsten Zug und gibt zurück, was gedrückt wurde.
function zug(seite) {
  const knoepfe = [...seite.querySelectorAll('.spiel-fuss button:not(:disabled), .option:not(:disabled)')];
  const regler = seite.querySelector('.regler');
  if (regler) {
    regler.value = Math.round(Math.random() * 1000);
    regler.dispatchEvent(new Event('input'));
  }
  const geloest = seite.classList.contains('geloest');
  const wahl = geloest || seite.querySelector('.endstand') ? knoepfe.at(-1) : knoepfe[Math.floor(Math.random() * knoepfe.length)];
  wahl?.click();
  return wahl?.textContent ?? 'kein Knopf';
}

async function spieleDurch(art, modus) {
  const arten = new Set();
  let herzen = 0;
  oeffneSpiel(art, modus);
  for (let i = 0; i < 400; i++) {
    const seite = huelle();
    if (!seite) return [`${i} Züge`, ...arten];
    if (seite.textContent.includes('Hier klemmt etwas')) throw new Error(`Runde geht nicht auf: ${seite.querySelector('.mix-art')?.textContent ?? art}`);
    const name = seite.querySelector('.mix-art')?.textContent;
    if (name) arten.add(name);
    const fertig = seite.querySelector('.endstand');
    // Endlos darf erst Schluss sein, wenn alle Herzen weg sind.
    if (fertig && herzen > 0) throw new Error(`Schluss trotz ${herzen} Herzen`);
    herzen = seite.querySelectorAll('.herzen .voll').length;
    const gedrueckt = zug(seite);
    if (gedrueckt === 'kein Knopf') throw new Error('Es geht nicht weiter');
    if (fertig && huelle()) throw new Error('„Fertig“ schließt das Spiel nicht');
    await warte(5);
  }
  throw new Error('Nimmt kein Ende');
}

export async function teste(mal = 3) {
  const fehler = [];
  const melde = ({ message, reason }) => fehler.push(`Skriptfehler: ${message ?? reason}`);
  addEventListener('error', melde);
  addEventListener('unhandledrejection', melde);
  const ergebnis = {};
  for (const art of Object.keys(SPIELE).filter((eine) => SPIELE[eine].kann())) {
    for (const modus of ['tag', ...Array(mal).fill('endlos')]) {
      try {
        ergebnis[`${art} ${modus}`] = await spieleDurch(art, modus);
        // Ein fertiges Tagesspiel noch einmal öffnen und schließen, danach muss alles wieder bedienbar sein.
        if (modus === 'tag') {
          if (!tagesstand(art)?.fertig) throw new Error('Das fertige Spiel ist nicht gespeichert');
          await spieleDurch(art, 'tag');
        }
        if (gesperrt()) throw new Error('Die App bleibt gesperrt');
      } catch (grund) {
        fehler.push(`${art} ${modus}: ${grund.message}`);
        huelle()?.querySelector('.spiel-kopf button').click();
      }
      await warte(20);
    }
  }
  removeEventListener('error', melde);
  removeEventListener('unhandledrejection', melde);
  return { fehler, ergebnis };
}
