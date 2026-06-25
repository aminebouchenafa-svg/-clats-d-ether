// ════════════════════════════════════════════════════════════════════════
//  ÉCLATS D'ÉTHER — Définition des cartes, tribus et invocations
//  Un deck de 54 fragments : 40 Résonances + 14 Invocations.
// ════════════════════════════════════════════════════════════════════════

// Les quatre tribus ancestrales qui se disputent les courants d'Éther.
const TRIBES = {
  opal: {
    id: 'opal',
    name: "Vent-d'Opal",
    element: 'Ciel · Plume',
    trait: 'Rapides, élégants',
    emblem: 'feather',
  },
  fer: {
    id: 'fer',
    name: 'Roc-de-Fer',
    element: 'Terre · Pierre',
    trait: 'Robustes, impénétrables',
    emblem: 'crystal',
  },
  flamme: {
    id: 'flamme',
    name: 'Flammes-Bleues',
    element: 'Feu · Esprit',
    trait: 'Imprévisibles, destructeurs',
    emblem: 'flame',
  },
  fond: {
    id: 'fond',
    name: 'Profondeurs',
    element: 'Eau · Racine',
    trait: 'Mystérieux, équilibrés',
    emblem: 'root',
  },
};

const TRIBE_ORDER = ['opal', 'fer', 'flamme', 'fond'];

// Les artefacts d'invocation — puissants mais lourds (20 points chacun).
const INVOCATIONS = {
  brise: {
    id: 'brise',
    name: 'Brise',
    count: 4,
    glyph: 'brise',
    effect: 'reverse', // change la direction du vent
    score: 20,
    desc: 'Change la direction du vent. Le sens de la joute s’inverse.',
  },
  convergence: {
    id: 'convergence',
    name: 'Convergence',
    count: 6,
    glyph: 'convergence',
    effect: 'wild', // unit deux tribus : pose n'importe quelle carte
    score: 20,
    desc: 'Unit deux tribus. Choisissez le courant qui résonnera.',
  },
  eclipse: {
    id: 'eclipse',
    name: 'Éclipse',
    count: 4,
    glyph: 'eclipse',
    effect: 'skip', // stoppe le flux : le joueur suivant passe
    score: 20,
    desc: 'Stoppe le flux de magie. Le joueur suivant passe son tour.',
  },
};

let _uid = 0;
function makeId() { return 'c' + (++_uid); }

// Construit le deck complet de 54 cartes.
function buildDeck() {
  const cards = [];

  // 40 Cartes de Résonance : niveaux 1 → 10 pour chaque tribu.
  for (const tribe of TRIBE_ORDER) {
    for (let level = 1; level <= 10; level++) {
      cards.push({
        id: makeId(),
        kind: 'resonance',
        tribe,
        level,
        score: level,            // valeur faciale
        label: String(level),
      });
    }
  }

  // 14 Cartes d'Invocation.
  for (const inv of Object.values(INVOCATIONS)) {
    for (let i = 0; i < inv.count; i++) {
      cards.push({
        id: makeId(),
        kind: 'invocation',
        inv: inv.id,
        score: inv.score,
        label: inv.name,
      });
    }
  }

  return cards;
}

// Mélange de Fisher–Yates.
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Une carte est-elle jouable sur le courant actuel ?
//   - Une Invocation (artefact) peut être posée à tout moment.
//   - Une Résonance se pose si sa tribu OU son niveau correspond au courant.
function isPlayable(card, activeTribe, activeLevel) {
  if (card.kind === 'invocation') return true;
  if (activeTribe && card.tribe === activeTribe) return true;
  if (activeLevel != null && card.level === activeLevel) return true;
  return false;
}

if (typeof module !== 'undefined') {
  module.exports = { TRIBES, TRIBE_ORDER, INVOCATIONS, buildDeck, shuffle, isPlayable };
}
