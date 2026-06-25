// ════════════════════════════════════════════════════════════════════════
//  ÉCLATS D'ÉTHER — Illustrations (SVG)
//  Chaque emblème évoque un fragment de paysage de tribu, tracé en
//  filaments d'or et d'argent sur fond irisé.
// ════════════════════════════════════════════════════════════════════════

// Emblèmes des tribus -----------------------------------------------------

const EMBLEMS = {
  // Plume — Vent-d'Opal
  feather: `
    <g class="emblem-stroke">
      <path d="M50 8 C58 26 60 50 52 86 M50 8 C42 26 40 50 48 86" />
      <path d="M50 14 L36 30 M50 24 L33 42 M50 36 L33 55 M50 48 L37 66 M50 60 L42 76" />
      <path d="M50 14 L64 30 M50 24 L67 42 M50 36 L67 55 M50 48 L63 66 M50 60 L58 76" />
      <path d="M48 86 q2 6 4 0" />
    </g>`,

  // Cristal — Roc-de-Fer
  crystal: `
    <g class="emblem-stroke">
      <path d="M50 8 L72 34 L62 84 L38 84 L28 34 Z" />
      <path d="M50 8 L50 84 M28 34 L72 34 M50 8 L38 84 M50 8 L62 84 M28 34 L50 50 L72 34" />
      <path d="M38 84 L50 50 L62 84" />
    </g>`,

  // Flamme — Flammes-Bleues
  flame: `
    <g class="emblem-stroke">
      <path d="M50 86 C24 70 30 42 46 30 C44 44 56 46 54 56 C66 50 66 32 56 14
               C82 34 78 74 50 86 Z" />
      <path d="M50 86 C40 78 40 64 50 54 C50 64 60 70 50 86 Z" />
    </g>`,

  // Racine — Profondeurs
  root: `
    <g class="emblem-stroke">
      <path d="M50 6 L50 40" />
      <path d="M50 40 C50 56 34 60 26 78 M40 52 L24 62 M34 64 L20 76" />
      <path d="M50 40 C50 56 66 60 74 78 M60 52 L76 62 M66 64 L80 76" />
      <path d="M50 40 C50 64 50 72 50 88 M50 70 L40 82 M50 70 L60 82" />
      <circle cx="50" cy="40" r="4" />
    </g>`,
};

// Glyphes des invocations -------------------------------------------------

const GLYPHS = {
  // Brise — tourbillon de vent qui change de direction
  brise: `
    <g class="emblem-stroke">
      <path d="M20 38 C44 26 66 26 80 38 C70 48 58 48 50 42" />
      <path d="M18 54 C44 42 70 42 84 56 C72 66 58 66 50 58" />
      <path d="M22 70 C44 60 64 60 78 70 C70 78 60 78 52 72" />
      <path d="M80 38 l4 -6 m-4 6 l7 1" />
      <path d="M84 56 l4 -6 m-4 6 l7 1" />
    </g>`,

  // Convergence — deux arcs qui s'unissent en une étoile
  convergence: `
    <g class="emblem-stroke">
      <path d="M14 22 C40 34 40 66 14 78" />
      <path d="M86 22 C60 34 60 66 86 78" />
      <g class="emblem-star">
        <path d="M50 30 L54 46 L70 50 L54 54 L50 70 L46 54 L30 50 L46 46 Z" />
      </g>
    </g>`,

  // Éclipse — disque obscur cerné d'une couronne de lumière
  eclipse: `
    <g class="emblem-stroke">
      <circle cx="50" cy="50" r="22" class="emblem-disc" />
      <g class="emblem-corona">
        <path d="M50 16 v-8 M50 84 v8 M16 50 h-8 M84 50 h8
                 M26 26 l-6 -6 M74 26 l6 -6 M26 74 l-6 6 M74 74 l6 6" />
      </g>
      <path d="M50 28 a22 22 0 0 1 0 44 a16 16 0 0 0 0 -44 Z" class="emblem-crescent" />
    </g>`,
};

// Petit ornement d'angle (feuille d'or) pour les coins de carte.
const CORNER_FLOURISH = `<path d="M2 14 C2 6 6 2 14 2 M6 14 C6 9 9 6 14 6" class="flourish-stroke"/>`;

// Renvoie le markup SVG complet d'un emblème (tribu ou invocation).
function artSVG(kind, opts = {}) {
  const inner = EMBLEMS[kind] || GLYPHS[kind] || '';
  const cls = opts.class ? ` ${opts.class}` : '';
  return `<svg class="art${cls}" viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;
}

if (typeof module !== 'undefined') {
  module.exports = { EMBLEMS, GLYPHS, CORNER_FLOURISH, artSVG };
}
