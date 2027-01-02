// Service Worker: hält alle Dateien der App auf dem Gerät bereit.
// VERSION und DATEIEN schreibt "node werkzeuge/version.mjs". Bitte nicht von Hand ändern.
const VERSION = 'c064b9d5ff';
const DATEIEN = [
  './',
  'manifest.webmanifest',
  'css/bereiche.css',
  'css/geruest.css',
  'css/grundlagen.css',
  'css/karte.css',
  'css/lesen.css',
  'css/spiel.css',
  'css/staffeln.css',
  'css/statistik.css',
  'css/zwischendurch.css',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'js/app.js',
  'js/auffrischung.js',
  'js/aussprache.js',
  'js/backup.js',
  'js/begriffe.js',
  'js/begriffsuche.js',
  'js/bewegung.js',
  'js/bibliothek.js',
  'js/blatt.js',
  'js/dom.js',
  'js/eigenes.js',
  'js/einlesen.js',
  'js/einstellungen.js',
  'js/eintrag.js',
  'js/fakten.js',
  'js/faktenstapel.js',
  'js/feed.js',
  'js/fragenkarte.js',
  'js/gelesenes.js',
  'js/gemerkt.js',
  'js/karte.js',
  'js/karten.js',
  'js/kartenliste.js',
  'js/kartenpruefung.js',
  'js/konfiguration.js',
  'js/kurzgeschichte.js',
  'js/leseansicht.js',
  'js/leseort.js',
  'js/lexikon.js',
  'js/lust.js',
  'js/markierungen.js',
  'js/mehr.js',
  'js/motive.js',
  'js/navigation.js',
  'js/notiz.js',
  'js/nutzerdaten.js',
  'js/offline.js',
  'js/original.js',
  'js/passende.js',
  'js/profil.js',
  'js/raetsel.js',
  'js/raetselkarte.js',
  'js/rueckkehr.js',
  'js/runde.js',
  'js/sammlung.js',
  'js/schonda.js',
  'js/sorte.js',
  'js/sortieren.js',
  'js/speicher.js',
  'js/spiel-echt.js',
  'js/spiel-jahr.js',
  'js/spiel-mix.js',
  'js/spiel-ordnen.js',
  'js/spiel-wer.js',
  'js/spiel-zahl.js',
  'js/spiel.js',
  'js/spielen.js',
  'js/spielplan.js',
  'js/spielteile.js',
  'js/sprache.js',
  'js/staffelansicht.js',
  'js/staffeln.js',
  'js/staffelteile.js',
  'js/stat-blasen.js',
  'js/stat-form.js',
  'js/stat-himmel.js',
  'js/stat-leseuhr.js',
  'js/stat-ringe.js',
  'js/stat-sanduhr.js',
  'js/statistik.js',
  'js/statusleiste.js',
  'js/sterne.js',
  'js/teilen.js',
  'js/themen.js',
  'js/uebertragung.js',
  'js/verbinden.js',
  'js/video.js',
  'js/vorlesen.js',
  'js/vorschau.js',
  'js/wiederholungen.js',
  'js/wissen.js',
  'js/woerter.js',
  'js/wortseite.js',
  'js/wuensche.js',
  'js/wunschfeld.js',
  'js/zahlenskala.js',
  'js/zeile.js',
  'js/zeit.js',
  'js/zeitmessung.js',
  'js/zeitpunkte.js',
];

const SPEICHER = `wissens-feed-${VERSION}`;

self.addEventListener('install', (ereignis) => {
  // "reload" umgeht den Zwischenspeicher des Browsers, damit wirklich die neue Version ankommt.
  ereignis.waitUntil(
    caches.open(SPEICHER)
      .then((speicher) => speicher.addAll(DATEIEN.map((datei) => new Request(datei, { cache: 'reload' }))))
      .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (ereignis) => {
  ereignis.waitUntil(
    caches.keys()
      .then((namen) => Promise.all(namen.filter((name) => name.startsWith('wissens-feed-') && name !== SPEICHER).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (ereignis) => {
  const { request } = ereignis;
  const adresse = new URL(request.url);
  // Karten (inhalte/) kommen immer frisch aus dem Netz, gespeichert sind sie in der Datenbank.
  if (request.method !== 'GET' || adresse.origin !== location.origin || adresse.pathname.includes('/inhalte/')) return;
  ereignis.respondWith(
    caches.open(SPEICHER)
      .then((speicher) => speicher.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true }))
      .then((treffer) => treffer ?? fetch(request)));
});
