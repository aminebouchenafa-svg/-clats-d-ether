// ════════════════════════════════════════════════════════════════════════
//  ÉCLATS D'ÉTHER — Interface & interactions
// ════════════════════════════════════════════════════════════════════════

const UI = (() => {
  let g = null;
  let busy = false;          // verrou pendant les tours d'IA / animations
  const el = (id) => document.getElementById(id);

  // ── Rendu d'une carte ──────────────────────────────────────────────
  function cardFace(card, { playable = false } = {}) {
    if (card.kind === 'resonance') {
      const t = TRIBES[card.tribe];
      return `
        <div class="card face tribe-${card.tribe}${playable ? ' playable' : ''}" data-id="${card.id}">
          <div class="card-corner tl"><span class="lvl">${card.level}</span></div>
          <div class="card-corner br"><span class="lvl">${card.level}</span></div>
          <div class="card-art">${artSVG(t.emblem)}</div>
          <div class="card-name">${t.name}</div>
        </div>`;
    }
    const inv = INVOCATIONS[card.inv];
    return `
      <div class="card face invocation inv-${inv.id}${playable ? ' playable' : ''}" data-id="${card.id}">
        <div class="card-corner tl"><span class="glyph-mark">✦</span></div>
        <div class="card-corner br"><span class="glyph-mark">✦</span></div>
        <div class="card-art">${artSVG(inv.glyph)}</div>
        <div class="card-name">${inv.name}</div>
      </div>`;
  }

  function cardBack() {
    return `<div class="card back"><div class="back-sigil">✦</div></div>`;
  }

  // ── Adversaires ────────────────────────────────────────────────────
  function renderOpponents() {
    const wrap = el('opponents');
    const others = g.players.filter((p) => !p.isHuman);
    wrap.innerHTML = others.map((p) => {
      const active = p.id === g.current && g.phase === 'play';
      const t = TRIBES[p.tribe];
      const mini = Array.from({ length: Math.min(p.hand.length, 8) })
        .map(() => `<span class="mini-card"></span>`).join('');
      return `
        <div class="opponent tribe-${p.tribe}${active ? ' is-turn' : ''}">
          <div class="opp-emblem">${artSVG(t.emblem)}</div>
          <div class="opp-info">
            <div class="opp-name">${p.name}</div>
            <div class="opp-meta">${t.name} · ${p.score} pts</div>
            <div class="opp-cards">${mini}<span class="opp-count">${p.hand.length}</span></div>
          </div>
        </div>`;
    }).join('');
  }

  // ── Zone centrale : courant, pioche, sens ──────────────────────────
  function renderTable() {
    const top = topCard(g);
    el('discard').innerHTML = top ? cardFace(top) : '';
    el('draw').innerHTML = g.drawPile.length
      ? `${cardBack()}<span class="pile-count">${g.drawPile.length}</span>`
      : `<div class="pile-empty">∅</div>`;

    const t = g.activeTribe ? TRIBES[g.activeTribe] : null;
    el('active-tribe').innerHTML = t
      ? `<span class="dot tribe-${g.activeTribe}"></span>${t.name}` +
        (g.activeLevel != null ? ` · Résonance ${g.activeLevel}` : ' · libre')
      : '';
    el('direction').textContent = g.direction === 1 ? '↻ horaire' : '↺ anti-horaire';
    el('round-info').textContent = `Manche ${g.round} · objectif ${g.target} pts`;
  }

  // ── Main du joueur ─────────────────────────────────────────────────
  function renderHand() {
    const me = g.players[0];
    const myTurn = g.current === 0 && g.phase === 'play' && !busy;
    const hand = el('hand');
    // Tri : par tribu puis niveau, invocations à la fin.
    const order = { opal: 0, fer: 1, flamme: 2, fond: 3 };
    const sorted = me.hand.slice().sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'resonance' ? -1 : 1;
      if (a.kind === 'resonance') {
        return order[a.tribe] - order[b.tribe] || a.level - b.level;
      }
      return a.inv.localeCompare(b.inv);
    });
    hand.innerHTML = sorted.map((c) =>
      cardFace(c, { playable: myTurn && canPlay(g, c) })).join('');

    // Liaison des clics.
    if (myTurn) {
      hand.querySelectorAll('.card.playable').forEach((node) => {
        node.addEventListener('click', () => onPlay(node.dataset.id));
      });
    }
    el('hand-count').textContent = `${me.hand.length} fragment${me.hand.length > 1 ? 's' : ''}`;
  }

  // ── Bandeau d'actions du joueur ────────────────────────────────────
  function renderControls() {
    const me = g.players[0];
    const myTurn = g.current === 0 && g.phase === 'play' && !busy;
    const hasMove = handHasPlayable(g, me);
    const drawBtn = el('btn-draw');
    const passBtn = el('btn-pass');

    drawBtn.disabled = !(myTurn && !g.drewThisTurn);
    drawBtn.style.display = myTurn ? '' : 'none';
    passBtn.style.display = (myTurn && g.drewThisTurn) ? '' : 'none';

    const hint = el('hint');
    if (g.phase !== 'play') { hint.textContent = ''; }
    else if (!myTurn) { hint.textContent = `${g.players[g.current].name} agit…`; }
    else if (!hasMove && !g.drewThisTurn) { hint.textContent = 'Aucun fragment ne résonne — puisez dans l’Éther.'; }
    else if (g.drewThisTurn && !hasMove) { hint.textContent = 'Toujours rien — laissez passer le courant.'; }
    else { hint.textContent = 'Choisissez un fragment qui résonne avec le courant.'; }
  }

  function renderLog() {
    el('log').innerHTML = g.log.slice(0, 8)
      .map((l) => `<li>${l.msg}</li>`).join('');
  }

  function render() {
    renderOpponents();
    renderTable();
    renderHand();
    renderControls();
    renderLog();
  }

  // ── Actions du joueur humain ───────────────────────────────────────
  function onPlay(cardId) {
    if (busy || g.current !== 0 || g.phase !== 'play') return;
    const me = g.players[0];
    const card = me.hand.find((c) => c.id === cardId);
    if (!card || !canPlay(g, card)) return;

    if (card.kind === 'invocation' && INVOCATIONS[card.inv].effect === 'wild') {
      openTribeChooser(cardId);
      return;
    }
    const res = playCard(g, 0, cardId);
    afterMove(res);
  }

  function onDraw() {
    if (busy || g.current !== 0 || g.phase !== 'play') return;
    const res = drawCard(g, 0);
    render();
    if (res.ok && res.playable) {
      flash('Le fragment puisé résonne — vous pouvez le poser.');
    }
  }

  function onPass() {
    if (busy || g.current !== 0 || g.phase !== 'play') return;
    passTurn(g, 0);
    afterMove({ ok: true });
  }

  // Après n'importe quel coup : gérer fin de manche puis enchaîner l'IA.
  function afterMove(res) {
    render();
    if (res && res.roundOver) { showRoundOver(); return; }
    runAITurns();
  }

  // ── Boucle des tours d'IA ──────────────────────────────────────────
  function runAITurns() {
    if (g.phase !== 'play') return;
    if (g.current === 0) { render(); return; }
    busy = true;
    render();
    stepAI();
  }

  function stepAI() {
    if (g.phase !== 'play' || g.current === 0) { busy = false; render(); return; }
    const idx = g.current;
    setTimeout(() => {
      const action = aiDecide(g, idx);
      let res;
      if (action.type === 'draw') {
        drawCard(g, idx);
        render();
        // Rejoue immédiatement si le fragment pioché est jouable.
        setTimeout(stepAI, 420);
        return;
      } else if (action.type === 'pass') {
        res = passTurn(g, idx);
      } else {
        res = playCard(g, idx, action.cardId, action.chosenTribe);
      }
      render();
      if (res && res.roundOver) { busy = false; showRoundOver(); return; }
      setTimeout(stepAI, 650);
    }, 600);
  }

  // ── Sélecteur de tribu (Convergence) ───────────────────────────────
  function openTribeChooser(cardId) {
    const modal = el('modal-tribe');
    el('tribe-options').innerHTML = TRIBE_ORDER.map((id) => {
      const t = TRIBES[id];
      return `<button class="tribe-pick tribe-${id}" data-tribe="${id}">
        <span class="pick-emblem">${artSVG(t.emblem)}</span>
        <span class="pick-name">${t.name}</span>
        <span class="pick-el">${t.element}</span>
      </button>`;
    }).join('');
    modal.querySelectorAll('.tribe-pick').forEach((b) => {
      b.addEventListener('click', () => {
        closeModal('modal-tribe');
        // On enregistre la carte en attente puis on résout le choix.
        playCard(g, 0, cardId); // bascule en phase choose-tribe
        const res = chooseTribe(g, b.dataset.tribe);
        afterMove(res);
      });
    });
    openModal('modal-tribe');
  }

  // ── Fin de manche / de partie ──────────────────────────────────────
  function showRoundOver() {
    const winner = g.players[g.lastWinner];
    const body = el('round-body');
    const rows = g.players.map((p) => `
      <tr class="${p.id === g.lastWinner ? 'is-winner' : ''}">
        <td><span class="dot tribe-${p.tribe}"></span>${p.name}</td>
        <td class="num">${p.roundScore}</td>
        <td class="num total">${p.score}</td>
      </tr>`).join('');

    const winTitle = winner.isHuman ? 'Vous purifiez votre île' : `${winner.name} purifie son île`;
    el('round-title').textContent = g.phase === 'game-over' ? 'L’Éther se stabilise' : winTitle;
    body.innerHTML = `
      ${g.grandRituel ? `<p class="grand-rituel">✦ GRAND RITUEL ✦<br><small>L’Éclipse scelle le rituel : scores doublés.</small></p>` : ''}
      <table class="score-table">
        <thead><tr><th>Clan</th><th class="num">Manche</th><th class="num">Total</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;

    const btn = el('btn-next-round');
    if (g.phase === 'game-over') {
      const champ = g.players[g.champion];
      el('round-title').textContent = champ.isHuman
        ? 'Vous dominez la joute !' : `${champ.name} domine la joute !`;
      btn.textContent = 'Nouvelle partie';
      btn.onclick = () => { closeModal('modal-round'); newGame(); };
    } else {
      btn.textContent = 'Manche suivante';
      btn.onclick = () => {
        closeModal('modal-round');
        startRound(g);
        busy = false;
        render();
        if (g.current !== 0) runAITurns();
      };
    }
    openModal('modal-round');
  }

  // ── Helpers de modale & messages ───────────────────────────────────
  function openModal(id) { el(id).classList.add('open'); }
  function closeModal(id) { el(id).classList.remove('open'); }

  let flashTimer = null;
  function flash(msg) {
    const f = el('flash');
    f.textContent = msg;
    f.classList.add('show');
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => f.classList.remove('show'), 2600);
  }

  // ── Démarrage ──────────────────────────────────────────────────────
  function newGame() {
    g = createGame();
    startRound(g);
    busy = false;
    render();
    if (g.current !== 0) runAITurns();
  }

  function init() {
    el('btn-draw').addEventListener('click', onDraw);
    el('btn-pass').addEventListener('click', onPass);
    el('btn-new').addEventListener('click', () => {
      if (confirm('Abandonner la joute en cours et recommencer ?')) newGame();
    });
    el('btn-rules').addEventListener('click', () => openModal('modal-rules'));
    document.querySelectorAll('[data-close]').forEach((b) =>
      b.addEventListener('click', () => closeModal(b.dataset.close)));
    newGame();
  }

  return { init, flash };
})();
