// Bereich „Mehr“: im Moment der Stand der Karten, später Import, Backup und Einstellungen.

export function zeigeKartenstand(karten, probleme) {
  const anzahl = karten.length === 1 ? '1 Karte' : `${karten.length} Karten`;
  document.querySelector('#kartenstand').textContent = `${anzahl} auf diesem Gerät`;

  const zeilen = probleme.map((text) => {
    const zeile = document.createElement('li');
    zeile.textContent = text;
    return zeile;
  });
  document.querySelector('#kartenprobleme').replaceChildren(...zeilen);
}
