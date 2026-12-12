// DOM rendering for every screen. Pure string builders; main.js binds data-action clicks.
import { HEROES, CARDS, RELICS, POTIONS, NODE_META } from './data.js';
import { cardDef, cardText, nodeById, reachableNodes, scoreRun, MAP_ROWS } from './state.js';
import { intentText, canPlay } from './combat.js';
import { enemyArt, heroArt, backdrop } from './art.js';

export function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function cardHtml(card, opts = {}) {
  const def = cardDef(card);
  const cls = ['card', def.type.toLowerCase(), def.rarity === 'rare' ? 'rare' : '',
    opts.selected ? 'selected' : '', opts.unplayable ? 'unplayable' : '', opts.picked ? 'picked' : ''].join(' ');
  const style = opts.style ? ` style="${opts.style}"` : '';
  const action = opts.action ? ` data-action="${opts.action}" data-uid="${card.uid}"` : '';
  return `<button class="${cls}"${style}${action} title="${esc(def.name)}">
    <span class="cost">${def.cost}</span>
    <span class="cname">${esc(def.name)}</span>
    <span class="ctype">${def.type} · ${def.rarity}</span>
    <span class="cart">${def.icon}</span>
    <span class="ctext">${esc(cardText(card))}</span>
    ${def.exhaust ? '<span class="exhaust-tag">EXHAUST</span>' : ''}
    ${opts.key ? `<span class="ckey">KEY ${opts.key}</span>` : ''}
  </button>`;
}

export function topBar(run, ui) {
  const hpPct = Math.max(0, Math.min(100, (run.hp / run.maxHp) * 100));
  const relics = run.relics.map(id =>
    `<span class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].icon}</span>`).join('');
  const potions = run.potions.map((id, i) => id
    ? `<button class="potion" data-action="potion" data-slot="${i}" title="${esc(POTIONS[id].name)} — ${esc(POTIONS[id].text)}">${POTIONS[id].icon}</button>`
    : '<span class="potion empty">·</span>').join('');
  return `<div class="topbar">
    <span class="brand">✦ ASHEN LANTERNS</span>
    <span class="stat"><span class="lbl">${esc(run.hero.name.split(',')[0].toUpperCase())}</span>
      <span class="hpbar"><div style="width:${hpPct}%"></div><span>${run.hp} / ${run.maxHp} HP</span></span></span>
    <span class="stat">◉ ${run.gold} <span class="lbl">GOLD</span></span>
    <span class="stat">⛵ ${run.floor} <span class="lbl">/ ${MAP_ROWS} ISLANDS</span></span>
    <span class="stat">🂠 ${run.deck.length} <span class="lbl">DECK</span></span>
    <span class="relics">${relics}</span>
    <span class="potions">${potions}</span>
    <button class="icon-btn" data-action="view-deck">Deck [D]</button>
    <button class="icon-btn" data-action="view-map">Map [M]</button>
    <button class="icon-btn" data-action="mute">${ui.muted ? '🔇 Sound' : '🔊 Sound'}</button>
  </div>`;
}

export function titleScreen(ui) {
  const heroes = HEROES.map(h => `
    <button class="hero-card ${ui.heroId === h.id ? 'picked' : ''}" data-action="pick-hero" data-hero="${h.id}">
      ${heroArt(h, 102)}
      <h3>${esc(h.name)}</h3>
      <p>${esc(h.blurb)}</p>
      <div class="hero-meta">♥ ${h.hp} HP · ⚡ ${h.energy} Energy · ◉ ${h.gold}</div>
      <div class="hero-meta">${RELICS[h.relic].icon} ${esc(RELICS[h.relic].name)}</div>
    </button>`).join('');
  return `${backdrop('title')}<div class="screen"><div class="title-wrap">
    <div class="game-sub">A roguelike deckbuilder</div>
    <h1 class="game-title">ASHEN<br>LANTERNS</h1>
    <p class="title-blurb">Cross a volcanic archipelago by lantern-light. Build a deck of embers, tides and storms,
      read every enemy's intent, and reach the Sunken Bell before your flame goes out. Death is permanent — the map is not.</p>
    <div class="hero-row">${heroes}</div>
    <div class="title-controls">
      <input class="seed-input" id="seed-input" value="${esc(ui.seedText)}" maxlength="24" aria-label="Run seed">
      <button class="ghost-btn" data-action="random-seed">🎲 Random seed</button>
      <button class="ghost-btn" data-action="ascension">Ascension ${ui.ascension}${ui.ascension ? ' — harder, prouder' : ''}</button>
      <button class="big-btn" data-action="start-run">✦ Light the lantern — Start run</button>
    </div>
    <p class="howto"><b>Click</b> a card, then an enemy · keys <b>1–9</b> play cards · <b>E</b> end turn · <b>D</b> deck · <b>M</b> map<br>
      ${ui.best ? `Best score so far: <b>${ui.best}</b> · ` : ''}38 cards · 12 relics · branching map · elites, shops, shrines and one very loud bell</p>
  </div></div>`;
}

function mapNodePos(node) {
  const x = 8 + node.col * 21;
  const y = 95.5 - (node.row / (MAP_ROWS - 1)) * 90;
  return { x, y };
}

export function mapBoard(run, interactive) {
  const reach = interactive ? reachableNodes(run).map(n => n.id) : [];
  let lines = '';
  for (const row of run.map) for (const node of row) {
    const a = mapNodePos(node);
    for (const nextId of node.next) {
      const b = mapNodePos(nodeById(run, nextId));
      const hot = node.id === run.currentNodeId && reach.includes(nextId);
      lines += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%"
        stroke="${hot ? '#ffd98a' : 'rgba(255,226,174,0.34)'}" stroke-width="${hot ? 3.5 : 2}" stroke-dasharray="7 6"/>`;
    }
  }
  let nodes = '';
  for (const row of run.map) for (const node of row) {
    const p = mapNodePos(node);
    const meta = NODE_META[node.type];
    const cls = ['map-node', node.type === 'boss' ? 'boss-node' : '',
      run.visited.includes(node.id) ? 'visited' : '',
      node.id === run.currentNodeId ? 'current' : '',
      reach.includes(node.id) ? 'reachable' : ''].join(' ');
    nodes += `<button class="${cls}" style="left:${p.x}%;top:${p.y}%;border-color:${meta.color};color:${meta.color}"
        ${reach.includes(node.id) ? `data-action="enter-node" data-node="${node.id}"` : 'disabled'}
        title="${meta.label}">${meta.icon}</button>
      ${node.type === 'boss' || reach.includes(node.id) ? `<span class="node-label" style="left:${p.x}%;top:${p.y}%">${meta.label}</span>` : ''}`;
  }
  return `<div class="map-board">
    <svg class="map-svg">${lines}</svg>${nodes}
  </div>`;
}

export function mapScreen(run, ui) {
  const legend = Object.entries(NODE_META).filter(([k]) => k !== 'start')
    .map(([, m]) => `<span style="color:${m.color}">${m.icon} <span style="color:#e6d9bc">${m.label}</span></span>`).join('');
  return `${backdrop('map')}<div class="screen">${topBar(run, ui)}
    <div class="map-wrap">${mapBoard(run, true)}
      <aside class="map-side">
        <h2>The Ashen Archipelago</h2>
        <p>${run.currentNodeId
          ? 'The lanterns ahead are lit. Choose your next island — every route ends at the Sunken Bell.'
          : 'Your boat waits on the black sand. Pick a first island to begin the crossing.'}</p>
        <p><b style="color:#ffd98a">Seed:</b> ${esc(run.seedText)}${run.ascension ? ` · Ascension ${run.ascension}` : ''}<br>
           <b style="color:#ffd98a">Deck:</b> ${run.deck.length} cards · <b style="color:#ffd98a">Relics:</b> ${run.relics.length}</p>
        <div class="legend">${legend}</div>
        <p>Elites guard relics. Shrines and wrecks gamble. Rest to heal or upgrade a card.
           Shops sell cards, relics, potions — and will burn a card out of your deck for coin.</p>
        <button class="ghost-btn" data-action="view-deck">Inspect deck [D]</button>
      </aside>
    </div></div>`;
}

function chipsFor(enemy) {
  const chips = [];
  if (enemy.block > 0) chips.push(`<span class="chip block">⛨ ${enemy.block} Block</span>`);
  if (enemy.burn > 0) chips.push(`<span class="chip burn">♨ ${enemy.burn} Burn</span>`);
  if (enemy.soaked > 0) chips.push(`<span class="chip soaked">≈ ${enemy.soaked} Soaked</span>`);
  if (enemy.weak > 0) chips.push(`<span class="chip weak">▼ ${enemy.weak} Weak</span>`);
  if (enemy.strength > 0) chips.push(`<span class="chip buff">▲ +${enemy.strength} Str</span>`);
  return chips.join('') || '<span class="chip" style="opacity:.45">no status</span>';
}

function playerChips(run, combat) {
  const chips = [];
  if (combat.playerBlock > 0) chips.push(`<span class="chip block">⛨ ${combat.playerBlock} Block</span>`);
  if (combat.playerStrength > 0) chips.push(`<span class="chip buff">▲ +${combat.playerStrength} Str</span>`);
  if (combat.playerWeak > 0) chips.push(`<span class="chip weak">▼ ${combat.playerWeak} Weak</span>`);
  if (combat.playerSoaked > 0) chips.push(`<span class="chip soaked">≈ ${combat.playerSoaked} Soaked</span>`);
  for (const [power, v] of Object.entries(combat.powers)) {
    chips.push(`<span class="chip buff">✦ ${power.replace(/_/g, ' ')} ${v}</span>`);
  }
  return chips.join('') || '<span class="chip" style="opacity:.45">no status</span>';
}

export function combatScreen(run, ui) {
  const combat = run.combat;
  const selected = combat.hand.find(c => c.uid === ui.selectedUid);
  const needsTarget = selected && cardDef(selected).target === 'enemy';
  const enemies = combat.enemies.map(e => {
    const pct = Math.max(0, (e.hp / e.maxHp) * 100);
    const intent = e.intent;
    const intentCls = intent.kind === 'buff' ? 'buff' : intent.kind === 'block' ? 'block' : intent.kind === 'debuff' ? 'debuff' : '';
    return `<div class="combatant" data-enemy-wrap="${e.uid}">
      ${e.hp > 0 ? `<div class="intent ${intentCls}">${intentText(e)} <small>${esc(intent.label)}</small></div>` : '<div class="intent">✝ extinguished</div>'}
      <div class="enemy-art ${e.hp <= 0 ? 'dead' : needsTarget ? 'targetable' : ''}" data-action="target-enemy" data-enemy="${e.uid}">
        ${enemyArt(e.shape, e.hue, e.boss ? 208 : e.elite ? 194 : 172)}
      </div>
      <div class="name">${e.elite ? '♜ ' : e.boss ? '♛ ' : ''}${esc(e.name)}</div>
      <div class="hpbar enemy-hp"><div style="width:${pct}%"></div><span>${Math.max(0, e.hp)} / ${e.maxHp}</span></div>
      <div class="chips">${chipsFor(e)}</div>
    </div>`;
  }).join('');
  const hand = combat.hand.map((card, i) => {
    const n = combat.hand.length;
    const rot = n > 1 ? (i - (n - 1) / 2) * 4.2 : 0;
    const lift = n > 1 ? Math.abs(i - (n - 1) / 2) * 7 : 0;
    return cardHtml(card, {
      action: 'play-card', key: i + 1, selected: ui.selectedUid === card.uid,
      unplayable: !canPlay(run, combat, card),
      style: `transform: rotate(${rot}deg) translateY(${lift}px); z-index:${i + 1}`,
    });
  }).join('');
  const log = run.log.slice(-5).map(l => `<div>· ${esc(l)}</div>`).join('');
  const kindLabel = combat.kind === 'boss' ? '♛ THE SUNKEN BELL' : combat.kind === 'elite' ? '♜ ELITE' : '⚔ COMBAT';
  return `${backdrop(combat.kind === 'boss' ? 'boss' : 'combat')}<div class="screen" id="combat-screen">${topBar(run, ui)}
    <div class="battlefield">
      <div class="combat-log">${log}</div>
      <div class="turn-banner"><b>${kindLabel} — TURN ${combat.turn}</b>
        <span>Read the intents. Spend energy wisely. Burn ticks after they act.</span></div>
      <div class="hero-side">
        <div class="hero-art" data-hero-art>${heroArt(run.hero, 176)}</div>
        <div class="name" style="font-weight:900;text-shadow:0 2px 7px #000">${esc(run.hero.name)}</div>
        <div class="chips">${playerChips(run, combat)}</div>
      </div>
      <div class="enemy-side">${enemies}</div>
      <div class="float-layer" data-float-layer></div>
    </div>
    ${needsTarget ? `<div class="target-hint">Choose a target for ${esc(cardDef(selected).name)} — or press Esc</div>` : ''}
    <div class="hand-zone">
      <div class="energy-orb"><b>${combat.energy}</b><span>ENERGY</span></div>
      <div class="pile draw"><b>${combat.drawPile.length}</b><span>DRAW PILE</span></div>
      <div class="hand">${hand || '<div style="color:#ffe2ae;font-weight:800;padding-bottom:70px">Hand empty — end your turn.</div>'}</div>
      <div class="pile discard"><b>${combat.discardPile.length}</b><span>DISCARD</span></div>
      <button class="end-turn" data-action="end-turn">END TURN<small>KEY E · ${combat.exhaustPile.length} EXHAUSTED</small></button>
    </div>
  </div>`;
}

export function rewardScreen(run, ui) {
  const r = run.reward;
  const loot = [];
  if (r.gold) loot.push(`<span class="loot">◉ +${r.gold} Gold</span>`);
  if (r.relic) loot.push(`<span class="loot">${RELICS[r.relic].icon} ${esc(RELICS[r.relic].name)} — ${esc(RELICS[r.relic].text)}</span>`);
  if (r.potion) loot.push(`<span class="loot">${POTIONS[r.potion].icon} ${esc(POTIONS[r.potion].name)}</span>`);
  if (r.healed) loot.push(`<span class="loot">✚ Healed ${r.healed} HP</span>`);
  const cards = (r.cards || []).map(card => cardHtml(card, { action: 'take-card' })).join('');
  return `${backdrop('reward')}<div class="screen">${topBar(run, ui)}
    <div class="panel-wrap"><div class="panel">
      <h2>${esc(r.title)}</h2>
      <p class="sub">${esc(r.sub)}</p>
      <div class="loot-line">${loot.join('') || '<span class="loot">The lanterns burn a little steadier.</span>'}</div>
      ${cards ? `<p class="sub" style="margin-top:12px"><b style="color:#ffd98a">Choose a card for your deck</b> — or skip to keep it lean.</p>
        <div class="reward-row">${cards}</div>` : ''}
      <div style="display:flex;gap:12px;justify-content:center;margin-top:10px">
        ${cards ? '<button class="ghost-btn" data-action="skip-card">Skip card</button>' : ''}
        <button class="big-btn" data-action="reward-continue">${cards ? 'Take nothing, sail on' : 'Sail on →'}</button>
      </div>
    </div></div></div>`;
}

export function shopScreen(run, ui) {
  const shop = run.shop;
  const cardItems = shop.cards.map((item, i) => `
    <div class="shop-item ${item.sold ? 'sold' : ''}">${cardHtml(item.card)}
      <button class="price-btn" data-action="buy-card" data-index="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>
        ${item.sold ? 'SOLD' : `◉ ${item.price}`}</button></div>`).join('');
  const relicItem = shop.relic ? `
    <div class="shop-item ${shop.relic.sold ? 'sold' : ''}">
      <div class="shop-tile"><span class="big-icon">${RELICS[shop.relic.id].icon}</span>
        <b>${esc(RELICS[shop.relic.id].name)}</b><span>${esc(RELICS[shop.relic.id].text)}</span></div>
      <button class="price-btn" data-action="buy-relic" ${shop.relic.sold || run.gold < shop.relic.price ? 'disabled' : ''}>
        ${shop.relic.sold ? 'SOLD' : `◉ ${shop.relic.price}`}</button></div>` : '';
  const potionItem = shop.potion ? `
    <div class="shop-item ${shop.potion.sold ? 'sold' : ''}">
      <div class="shop-tile"><span class="big-icon">${POTIONS[shop.potion.id].icon}</span>
        <b>${esc(POTIONS[shop.potion.id].name)}</b><span>${esc(POTIONS[shop.potion.id].text)}</span></div>
      <button class="price-btn" data-action="buy-potion" ${shop.potion.sold || run.gold < shop.potion.price ? 'disabled' : ''}>
        ${shop.potion.sold ? 'SOLD' : `◉ ${shop.potion.price}`}</button></div>` : '';
  return `${backdrop('shop')}<div class="screen">${topBar(run, ui)}
    <div class="panel-wrap"><div class="panel">
      <h2>◉ The Lantern Market</h2>
      <p class="sub">“No refunds, keeper. The tide takes what it takes.” You carry <b style="color:#ffd98a">◉ ${run.gold}</b>.</p>
      <div class="shop-grid">${cardItems}${relicItem}${potionItem}</div>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        <button class="ghost-btn" data-action="shop-remove" ${run.gold < shop.removePrice || shop.removed ? 'disabled' : ''}>
          🔥 Burn a card from my deck — ◉ ${shop.removePrice}${shop.removed ? ' (done)' : ''}</button>
        <button class="big-btn" data-action="leave-shop">Leave market →</button>
      </div>
    </div></div></div>`;
}

export function restScreen(run, ui) {
  const healAmt = Math.floor(run.maxHp * 0.3);
  return `${backdrop('rest')}<div class="screen">${topBar(run, ui)}
    <div class="panel-wrap"><div class="panel">
      <h2>☾ A Quiet Cove</h2>
      <p class="sub">Warm sand, cold stars, and a fire that asks nothing of you. The bell is silent tonight.</p>
      <div class="choice-list">
        <button class="choice" data-action="rest-heal"><b>✚ Rest by the fire</b>
          <span>Heal ${healAmt} HP (30% of max). You are at ${run.hp} / ${run.maxHp}.</span></button>
        <button class="choice" data-action="rest-upgrade"><b>✦ Tend the lantern</b>
          <span>Upgrade a card in your deck — stronger numbers, sometimes cheaper.</span></button>
      </div>
    </div></div></div>`;
}

export function eventScreen(run, ui) {
  const ev = run.event;
  if (ui.eventResult) {
    return `${backdrop('event')}<div class="screen">${topBar(run, ui)}
      <div class="panel-wrap"><div class="panel">
        <h2>${ev.icon} ${esc(ev.title)}</h2>
        <p class="sub">${esc(ui.eventResult)}</p>
        <button class="big-btn" data-action="event-continue">Sail on →</button>
      </div></div></div>`;
  }
  const choices = ev.choices.map((c, i) => `
    <button class="choice" data-action="event-choice" data-index="${i}"><b>${esc(c.label)}</b>
      <span>${esc(c.hint)}</span></button>`).join('');
  return `${backdrop('event')}<div class="screen">${topBar(run, ui)}
    <div class="panel-wrap"><div class="panel">
      <h2>${ev.icon} ${esc(ev.title)}</h2>
      <p class="sub">${esc(ev.body)}</p>
      <div class="choice-list">${choices}</div>
    </div></div></div>`;
}

export function endScreen(run, ui) {
  const score = scoreRun(run);
  return `${backdrop(run.won ? 'reward' : 'boss')}<div class="screen">
    <div class="title-wrap">
      <div class="game-sub">${run.won ? 'The bell rings clear' : 'The flame goes out'}</div>
      <h1 class="game-title" style="font-size:64px">${run.won ? 'DAWN OVER<br>THE ARCHIPELAGO' : 'ASHEN<br>LANTERNS'}</h1>
      <p class="title-blurb">${run.won
        ? `${esc(run.hero.name)} hangs the last lantern on the Sunken Bell, and every island answers with light. The crossing is complete.`
        : `${esc(run.hero.name)} fell on island ${run.floor} of ${MAP_ROWS}. Somewhere in the fog, another lantern is already being lit.`}</p>
      <div class="stats-grid">
        <div class="stat-box"><b>${score}</b><span>Score</span></div>
        <div class="stat-box"><b>${run.floor}/${MAP_ROWS}</b><span>Islands</span></div>
        <div class="stat-box"><b>${run.kills}</b><span>Enemies extinguished</span></div>
        <div class="stat-box"><b>${run.elitesSlain}</b><span>Elites slain</span></div>
        <div class="stat-box"><b>${run.deck.length}</b><span>Cards in deck</span></div>
        <div class="stat-box"><b>${run.relics.length}</b><span>Relics</span></div>
        <div class="stat-box"><b>${run.cardsPlayed}</b><span>Cards played</span></div>
        <div class="stat-box"><b>${run.turnsTaken}</b><span>Turns taken</span></div>
      </div>
      <p class="howto">Seed <b>${esc(run.seedText)}</b>${run.ascension ? ` · Ascension ${run.ascension}` : ''}${ui.best ? ` · Best score <b>${ui.best}</b>` : ''}</p>
      <div class="title-controls">
        <button class="big-btn" data-action="play-again">✦ Light another lantern</button>
        <button class="ghost-btn" data-action="back-title">Change keeper</button>
      </div>
    </div></div>`;
}

export function overlayHtml(run, ui) {
  if (!ui.overlay) return '';
  if (ui.overlay === 'map') {
    return `<div class="overlay"><div class="panel" style="height:88vh;display:flex;flex-direction:column">
      <h2>The Ashen Archipelago</h2>
      <p class="sub">Island ${run.floor} of ${MAP_ROWS} · seed ${esc(run.seedText)}</p>
      <div style="flex:1;position:relative;min-height:0">${mapBoard(run, false)}</div>
      <button class="big-btn" data-action="close-overlay">Close [Esc]</button>
    </div></div>`;
  }
  const picking = ui.overlay === 'upgrade' || ui.overlay === 'remove';
  const title = ui.overlay === 'upgrade' ? '✦ Choose a card to upgrade'
    : ui.overlay === 'remove' ? '🔥 Choose a card to burn away'
    : `🂠 Your deck — ${run.deck.length} cards`;
  const sorted = run.deck.slice().sort((a, b) =>
    CARDS[a.id].name.localeCompare(CARDS[b.id].name) || (a.upgraded ? 1 : -1));
  const cards = sorted.map(card => cardHtml(card, {
    action: picking ? 'overlay-pick' : null,
    picked: ui.overlayPick === card.uid,
    unplayable: ui.overlay === 'upgrade' && (card.upgraded || !CARDS[card.id].up),
  })).join('');
  return `<div class="overlay"><div class="panel">
    <h2>${title}</h2>
    <p class="sub">${picking ? 'Click a card, then confirm. This cannot be undone.'
      : `Relics: ${run.relics.map(id => RELICS[id].icon + ' ' + RELICS[id].name).join(' · ') || 'none'}`}</p>
    <div class="deck-grid">${cards}</div>
    <div style="display:flex;gap:12px;justify-content:center">
      ${picking ? `<button class="big-btn" data-action="overlay-confirm" ${ui.overlayPick ? '' : 'disabled'}>Confirm</button>` : ''}
      <button class="ghost-btn" data-action="close-overlay">${picking ? 'Cancel' : 'Close [Esc]'}</button>
    </div>
  </div></div>`;
}
