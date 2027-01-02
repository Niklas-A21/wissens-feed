// Meldet den Service Worker (sw.js) an. Er sorgt dafür, dass die App ohne Internet startet.
import { beiRueckkehr } from './rueckkehr.js';

export function starteOfflineBetrieb() {
  // Auf dem Laptop beim Entwickeln stört der Zwischenspeicher, außer man hängt ?offline an.
  const entwicklung = ['localhost', '127.0.0.1'].includes(location.hostname) && !location.search.includes('offline');
  if (!('serviceWorker' in navigator) || entwicklung) return;

  let gestartet = Date.now(); // oder zuletzt nach längerer Pause wiedergekommen
  const hatteSchonEinen = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Kommt gleich nach dem Öffnen eine neue Version, laden wir sie sofort.
    // Später nicht mehr, sonst würde die App mitten im Lesen neu starten.
    const nochNichtsOffen = !document.querySelector('.lese, .blatt, .spiel');
    if (hatteSchonEinen && nochNichtsOffen && Date.now() - gestartet < 6000) location.reload();
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((anmeldung) => beiRueckkehr(() => {
    gestartet = Date.now();
    anmeldung.update().catch(() => {}); // Ohne Internet eben beim nächsten Mal.
  })).catch((fehler) => console.error(fehler));
}
