// ════════════════════════════════════════════════════════════════════════
//  ÉCLATS D'ÉTHER — Moteur de jeu (la joute rituelle)
//  Gère l'état de la manche, les règles, l'IA des tribus adverses et le
//  rituel de scoring.
// ════════════════════════════════════════════════════════════════════════

const HAND_SIZE = 7;          // fragments distribués à chacun
const DEFAULT_TARGET = 200;   // l'Éther se déchaîne quand un clan atteint ce seuil

function createGame(opts = {}) {
  const names = opts.names || ['Vous', 'Sélène', 'Korrin', 'Vael'];
  const players = names.map((name, i) => ({
    id: i,
    name,
    isHuman: i === 0,
    tribe: TRIBE_ORDER[i % TRIBE_ORDER.length], // emblème de clan
    hand: [],
    score: 0,        // score cumulé de la partie
    roundScore: 0,   // score de la dernière manche
  }));

  return {
    players,
    target: opts.target || DEFAULT_TARGET,
    round: 0,
    drawPile: [],
    discardPile: [],
    activeTribe: null,
    activeLevel: null,
    current: 0,
    direction: 1,        // 1 = sens horaire, -1 = anti-horaire
    phase: 'idle',       // idle | play | choose-tribe | round-over | game-over
    drewThisTurn: false, // le joueur courant a-t-il déjà pioché ?
    pendingCard: null,   // carte en attente (Convergence) le temps de choisir une tribu
    lastWinner: null,
    grandRituel: false,
    log: [],
  };
}

function topCard(g) {
  return g.discardPile[g.discardPile.length - 1] || null;
}

function logMsg(g, msg) {
  g.log.unshift({ t: Date.now(), msg });
  if (g.log.length > 40) g.log.pop();
}

// Démarre une nouvelle manche : mélange, distribue, retourne le premier courant.
function startRound(g) {
  g.round += 1;
  for (const p of g.players) { p.hand = []; p.roundScore = 0; }

  let deck = shuffle(buildDeck());
  for (let n = 0; n < HAND_SIZE; n++) {
    for (const p of g.players) p.hand.push(deck.pop());
  }

  // Premier courant : on cherche une Résonance pour ouvrir proprement la joute.
  let first;
  do {
    first = deck.pop();
    if (first && first.kind === 'invocation') { deck.unshift(first); }
  } while (first && first.kind === 'invocation');

  g.drawPile = deck;
  g.discardPile = [first];
  g.activeTribe = first.tribe;
  g.activeLevel = first.level;
  g.current = g.round === 1 ? 0 : (g.lastWinner ?? 0);
  g.direction = 1;
  g.phase = 'play';
  g.drewThisTurn = false;
  g.pendingCard = null;
  g.grandRituel = false;
  g.log = [];
  logMsg(g, `Le courant s’ouvre sur ${TRIBES[first.tribe].name} · Résonance ${first.level}.`);
  return g;
}

// Réalimente la pioche à partir de la défausse (en gardant le courant visible).
function refillDraw(g) {
  if (g.drawPile.length > 0) return;
  const top = g.discardPile.pop();
  g.drawPile = shuffle(g.discardPile);
  g.discardPile = top ? [top] : [];
  logMsg(g, 'Les fragments épuisés refluent : la pioche se reconstitue.');
}

function nextIndex(g, from = g.current, step = 1) {
  const n = g.players.length;
  return ((from + g.direction * step) % n + n) % n;
}

function advance(g, step = 1) {
  g.current = nextIndex(g, g.current, step);
  g.drewThisTurn = false;
}

// Vérifie si la carte (index dans la main du joueur courant) est jouable.
function canPlay(g, card) {
  return isPlayable(card, g.activeTribe, g.activeLevel);
}

function handHasPlayable(g, player) {
  return player.hand.some((c) => canPlay(g, c));
}

// Applique l'effet d'une carte et fait avancer la joute.
//   chosenTribe : tribu choisie pour une Convergence (sinon null).
// Renvoie un descriptif d'évènement pour l'animation/affichage.
function playCard(g, playerIdx, cardId, chosenTribe = null) {
  if (g.phase !== 'play') return { ok: false };
  const player = g.players[playerIdx];
  if (playerIdx !== g.current) return { ok: false };

  const idx = player.hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return { ok: false };
  const card = player.hand[idx];
  if (!canPlay(g, card)) return { ok: false };

  // Convergence sans tribu choisie → on attend le choix du joueur.
  if (card.kind === 'invocation' && INVOCATIONS[card.inv].effect === 'wild' && !chosenTribe) {
    g.phase = 'choose-tribe';
    g.pendingCard = cardId;
    return { ok: true, awaitTribe: true };
  }

  // On pose la carte.
  player.hand.splice(idx, 1);
  g.discardPile.push(card);
  g.pendingCard = null;

  const event = { ok: true, card, player: playerIdx, effect: null };

  if (card.kind === 'resonance') {
    g.activeTribe = card.tribe;
    g.activeLevel = card.level;
    logMsg(g, `${player.name} pose ${TRIBES[card.tribe].name} · ${card.level}.`);
  } else {
    const inv = INVOCATIONS[card.inv];
    event.effect = inv.effect;
    if (inv.effect === 'wild') {
      g.activeTribe = chosenTribe;
      g.activeLevel = null;
      logMsg(g, `${player.name} invoque la Convergence → ${TRIBES[chosenTribe].name}.`);
    } else if (inv.effect === 'reverse') {
      logMsg(g, `${player.name} invoque la Brise : le vent s’inverse.`);
    } else if (inv.effect === 'skip') {
      logMsg(g, `${player.name} invoque l’Éclipse : le flux se fige.`);
    }
  }

  // Le joueur a-t-il purifié son île ? (main vide → fin de manche)
  if (player.hand.length === 0) {
    return endRound(g, playerIdx, card, event);
  }

  // Avertissement « dernier fragment ».
  if (player.hand.length === 1) {
    logMsg(g, `${player.name} n’a plus qu’un seul fragment !`);
    event.lastCard = true;
  }

  // Effets sur la suite des tours.
  if (card.kind === 'invocation') {
    const inv = INVOCATIONS[card.inv];
    if (inv.effect === 'reverse') {
      g.direction *= -1;
      // À deux joueurs, une Brise revient à rejouer ; sinon on inverse le sens.
      if (g.players.length === 2) { advance(g, 0); g.drewThisTurn = false; return event; }
    } else if (inv.effect === 'skip') {
      advance(g, 2); // saute le joueur suivant
      return event;
    }
  }

  advance(g, 1);
  return event;
}

// Le joueur courant pioche un fragment.
function drawCard(g, playerIdx) {
  if (g.phase !== 'play' || playerIdx !== g.current) return { ok: false };
  refillDraw(g);
  if (g.drawPile.length === 0) return { ok: false, empty: true };
  const card = g.drawPile.pop();
  g.players[playerIdx].hand.push(card);
  g.drewThisTurn = true;
  logMsg(g, `${g.players[playerIdx].name} puise un fragment dans l’Éther.`);
  return { ok: true, card, playable: canPlay(g, card) };
}

// Le joueur courant passe son tour (après avoir pioché).
function passTurn(g, playerIdx) {
  if (g.phase !== 'play' || playerIdx !== g.current) return { ok: false };
  logMsg(g, `${g.players[playerIdx].name} laisse passer le courant.`);
  advance(g, 1);
  return { ok: true };
}

// Choix de tribu après une Convergence.
function chooseTribe(g, tribe) {
  if (g.phase !== 'choose-tribe' || !g.pendingCard) return { ok: false };
  g.phase = 'play';
  return playCard(g, g.current, g.pendingCard, tribe);
}

// Fin de manche : on scelle le rituel et on compte les fragments restants.
function endRound(g, winnerIdx, lastCard, event) {
  g.phase = 'round-over';
  g.lastWinner = winnerIdx;
  const winner = g.players[winnerIdx];

  // Le Grand Rituel : terminer sur une Éclipse double le score des autres.
  const grand = lastCard && lastCard.kind === 'invocation' &&
                INVOCATIONS[lastCard.inv].effect === 'skip';
  g.grandRituel = grand;

  for (const p of g.players) {
    if (p.id === winnerIdx) { p.roundScore = 0; continue; }
    let pts = p.hand.reduce((s, c) => s + c.score, 0);
    if (grand) pts *= 2;
    p.roundScore = pts;
    p.score += pts;
  }

  logMsg(g, `${winner.name} purifie son île et remporte la manche !`);
  if (grand) logMsg(g, '✦ GRAND RITUEL : l’Éclipse scelle le rituel — scores doublés !');

  // La partie s'achève-t-elle ? (un clan dépasse le seuil)
  const maxScore = Math.max(...g.players.map((p) => p.score));
  if (maxScore >= g.target) {
    g.phase = 'game-over';
    const champion = g.players.reduce((a, b) => (b.score < a.score ? b : a));
    g.champion = champion.id;
    logMsg(g, `L’Éther se stabilise. ${champion.name} domine la joute !`);
  }

  return Object.assign(event || { ok: true }, {
    roundOver: true,
    winner: winnerIdx,
    grandRituel: grand,
    gameOver: g.phase === 'game-over',
  });
}

// ── Intelligence des tribus adverses ───────────────────────────────────
// Décide du coup d'un joueur IA. Renvoie une action :
//   { type:'play', cardId, chosenTribe? } | { type:'draw' } | { type:'pass' }
function aiDecide(g, playerIdx) {
  const p = g.players[playerIdx];
  const playable = p.hand.filter((c) => canPlay(g, c));

  if (playable.length === 0) {
    // Pas de coup : si l'on a déjà pioché ce tour, on passe.
    return g.drewThisTurn ? { type: 'pass' } : { type: 'draw' };
  }

  const resonances = playable.filter((c) => c.kind === 'resonance');
  const invocations = playable.filter((c) => c.kind === 'invocation');

  // Coup gagnant : si une carte vide la main, la jouer (priorité à l'Éclipse
  // pour déclencher le Grand Rituel).
  if (p.hand.length === 1) {
    const only = p.hand[0];
    const chosen = only.kind === 'invocation' && INVOCATIONS[only.inv].effect === 'wild'
      ? dominantTribe(p) : null;
    return { type: 'play', cardId: only.id, chosenTribe: chosen };
  }
  const finisher = playable.find((c) => p.hand.length === 1);
  if (finisher) return { type: 'play', cardId: finisher.id };

  // L'adversaire suivant est-il proche de la victoire ?
  const nxt = g.players[nextIndex(g, playerIdx, 1)];
  const threatNext = nxt.hand.length <= 2;

  // Si menace : tenter l'Éclipse pour le faire passer, ou la Brise.
  if (threatNext) {
    const eclipse = invocations.find((c) => INVOCATIONS[c.inv].effect === 'skip');
    if (eclipse) return { type: 'play', cardId: eclipse.id };
    const brise = invocations.find((c) => INVOCATIONS[c.inv].effect === 'reverse');
    if (brise && g.players.length > 2) return { type: 'play', cardId: brise.id };
  }

  // Sinon : se débarrasser de la Résonance la plus lourde possible.
  if (resonances.length) {
    resonances.sort((a, b) => b.level - a.level);
    return { type: 'play', cardId: resonances[0].id };
  }

  // Plus que des invocations jouables : Convergence vers sa tribu dominante.
  const conv = invocations.find((c) => INVOCATIONS[c.inv].effect === 'wild');
  if (conv) return { type: 'play', cardId: conv.id, chosenTribe: dominantTribe(p) };
  return { type: 'play', cardId: invocations[0].id };
}

// Tribu la plus représentée dans une main (pour orienter une Convergence).
function dominantTribe(player) {
  const counts = {};
  for (const c of player.hand) {
    if (c.kind === 'resonance') counts[c.tribe] = (counts[c.tribe] || 0) + 1;
  }
  let best = TRIBE_ORDER[0], bestN = -1;
  for (const t of TRIBE_ORDER) {
    if ((counts[t] || 0) > bestN) { bestN = counts[t] || 0; best = t; }
  }
  return best;
}

if (typeof module !== 'undefined') {
  module.exports = {
    createGame, startRound, playCard, drawCard, passTurn, chooseTribe,
    aiDecide, canPlay, handHasPlayable, topCard, nextIndex, HAND_SIZE,
  };
}
