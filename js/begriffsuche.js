// Findet Begriffe im Text. Ohne Oberfläche, damit auch werkzeuge/pruefe.mjs damit arbeiten kann.

// In den Dateien steht ein Begriff allein ("FOMO") oder mit Erklärung ({ "term": "FOMO", "text": "…" }).
// Steht er im Text anders da, nennt "wort" die Stelle, zum Beispiel "Angst, etwas zu verpassen".
export const alsBegriff = (eintrag) => (typeof eintrag === 'string' ? { term: eintrag, text: '' } : eintrag);

// Wo steht der Begriff im Text? Endungen wie in „Filterblasen“ zählen mit, Teile anderer Wörter nicht.
export function findeBegriff(klartext, { term, wort: stelle }) {
  const wort = (stelle ?? term.replace(/\s*\(.*\)/, '')).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const treffer = new RegExp(`(?<![\\p{L}\\d])${wort}\\p{L}{0,3}(?!\\p{L})`, 'iu').exec(klartext);
  return treffer && { start: treffer.index, ende: treffer.index + treffer[0].length };
}
