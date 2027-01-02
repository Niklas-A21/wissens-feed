// Meldet den Service Worker (sw.js) an. Er sorgt dafür, dass die App ohne Internet startet.

export function starteOfflineBetrieb() {
  // Auf dem Laptop beim Entwickeln stört der Zwischenspeicher, außer man hängt ?offline an.
  const entwicklung = ['localhost', '127.0.0.1'].includes(location.hostname) && !location.search.includes('offline');
  if (!('serviceWorker' in navigator) || entwicklung) return;

  const gestartet = Date.now();
  const hatteSchonEinen = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Kommt gleich nach dem Öffnen eine neue Version, laden wir sie sofort.
    // Später nicht mehr, sonst würde die App mitten im Lesen neu starten.
    const nochNichtsOffen = !document.querySelector('.lese, .blatt, .spiel');
    if (hatteSchonEinen && nochNichtsOffen && Date.now() - gestartet < 6000) location.reload();
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch((fehler) => console.error(fehler));
}
