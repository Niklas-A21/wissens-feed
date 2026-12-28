// Eine Liste mit dem Finger sortieren: ziehen, oder antippen und dann den neuen Platz antippen.
// Mit der Tastatur verschieben die Pfeiltasten.
import { bewegt } from './spielteile.js';

export function macheSortierbar(liste) {
  let zug = null; // { stein, y, zieht, mitten, schritt, von, ziel }
  let gewaehlt = null;
  let geradeGezogen = false;
  const steine = () => [...liste.children];

  const waehle = (stein) => {
    gewaehlt = stein;
    steine().forEach((einer) => einer.classList.toggle('gewaehlt', einer === stein));
    liste.classList.toggle('wartet', Boolean(stein));
  };

  // Setzt den Stein an seinen neuen Platz. Alle gleiten von da, wo sie gerade zu sehen sind.
  function setzeAn(stein, ziel) {
    const alle = steine();
    const vorher = new Map(alle.map((einer) => [einer, einer.getBoundingClientRect().top]));
    liste.classList.remove('zieht');
    alle.forEach((einer) => (einer.style.transform = ''));
    stein.classList.remove('gezogen');
    liste.insertBefore(stein, alle.filter((einer) => einer !== stein)[ziel] ?? null);
    if (!bewegt()) return;
    for (const einer of alle) {
      const weg = vorher.get(einer) - einer.getBoundingClientRect().top;
      if (weg) einer.animate([{ transform: `translateY(${weg}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    }
  }

  liste.addEventListener('pointerdown', (ereignis) => {
    const stein = ereignis.target.closest('.stein');
    if (!stein || zug || ereignis.button > 0) return;
    geradeGezogen = false;
    const alle = steine();
    zug = {
      stein, zeiger: ereignis.pointerId, y: ereignis.clientY, zieht: false,
      mitten: alle.map((einer) => einer.offsetTop + einer.offsetHeight / 2),
      schritt: alle[1].offsetTop - alle[0].offsetTop,
      von: alle.indexOf(stein), ziel: alle.indexOf(stein),
    };
  });
  liste.addEventListener('pointermove', (ereignis) => {
    if (!zug || ereignis.pointerId !== zug.zeiger) return;
    const weg = ereignis.clientY - zug.y;
    if (!zug.zieht) {
      if (Math.abs(weg) < 6) return;
      zug.zieht = true;
      waehle(null);
      zug.stein.setPointerCapture(zug.zeiger);
      zug.stein.classList.add('gezogen');
      liste.classList.add('zieht');
    }
    const { stein, mitten, von, schritt } = zug;
    const mitte = mitten[von] + weg;
    zug.ziel = mitten.filter((andere, i) => i !== von && andere < mitte).length;
    stein.style.transform = `translateY(${weg}px) scale(1.03)`;
    steine().forEach((einer, i) => {
      if (einer === stein) return;
      const rutscht = i > von && i <= zug.ziel ? -schritt : i < von && i >= zug.ziel ? schritt : 0;
      einer.style.transform = rutscht ? `translateY(${rutscht}px)` : '';
    });
  });
  const lasseLos = (ereignis) => {
    if (!zug || ereignis.pointerId !== zug.zeiger) return;
    const { stein, zieht, von, ziel } = zug;
    zug = null;
    if (!zieht) return;
    geradeGezogen = true;
    setTimeout(() => (geradeGezogen = false), 60); // Manche Browser schicken nach dem Ziehen noch einen Klick.
    setzeAn(stein, ereignis.type === 'pointerup' ? ziel : von);
  };
  liste.addEventListener('pointerup', lasseLos);
  liste.addEventListener('pointercancel', lasseLos);

  liste.addEventListener('click', ({ target }) => {
    const stein = target.closest('.stein');
    if (!stein || geradeGezogen) return;
    if (!gewaehlt) return waehle(stein);
    if (gewaehlt !== stein) setzeAn(gewaehlt, steine().indexOf(stein));
    waehle(null);
  });
  liste.addEventListener('keydown', (ereignis) => {
    const richtung = { ArrowUp: -1, ArrowDown: 1 }[ereignis.key];
    const stein = ereignis.target.closest('.stein');
    if (!richtung || !stein) return;
    ereignis.preventDefault();
    const ziel = steine().indexOf(stein) + richtung;
    if (ziel < 0 || ziel >= steine().length) return;
    waehle(null);
    setzeAn(stein, ziel);
    stein.focus({ preventScroll: true });
  });
}
