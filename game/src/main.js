// Ashen Lanterns — boot, screen flow, input, and deterministic screenshot states.
import { CARDS, RELICS, POTIONS, EVENTS } from './data.js';
import {
  newRun, nodeById, randomCardReward, randomRelic, randomPotion,
  gainRelic, gainGold, heal, hasRelic, makeCard, scoreRun,
} from './state.js';
import { startCombat, playCard, endTurn, usePotion, canPlay } from './combat.js';
import { cardDef } from './state.js';
import * as view from './render.js';
import { sfx, startMusic, setMuted, isMuted } from './audio.js';
import { randomSeedText } from './rng.js';

const app = document.getElementById('app');
const ui = {
  heroId: 'sari', seedText: randomSeedText(), ascension: 0,
  selectedUid: null, overlay: null, overlayPick: null, overlayReturn: null,
  eventResult: null, toast: null, muted: false,
  best: Number(localStorage.getItem('ashen-lanterns-best') || 0),
};
let run = null;
let toastTimer = null;

function toast(text) {
  ui.toast = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { ui.toast = null; render(); }, 2600);
}

function render() {
  let html;
  if (!run) html = view.titleScreen(ui);
  else if (run.over) html = view.endScreen(run, ui);
  else if (run.screen === 'map') html = view.mapScreen(run, ui);
  else if (run.screen === 'combat') html = view.combatScreen(run, ui);
  else if (run.screen === 'reward') html = view.rewardScreen(run, ui);
  else if (run.screen === 'shop') html = view.shopScreen(run, ui);
  else if (run.screen === 'rest') html = view.restScreen(run, ui);
  else if (run.screen === 'event') html = view.eventScreen(run, ui);
  else html = view.mapScreen(run, ui);
  if (run && ui.overlay) html += view.overlayHtml(run, ui);
  if (ui.toast) html += `<div class="toast">${view.esc(ui.toast)}</div>`;
  app.innerHTML = html;
  playFxEvents();
}

// Animate queued combat events as floating numbers over the battlefield.
function playFxEvents() {
  if (!run || !run.combat || run.screen !== 'combat') return;
  const events = run.combat.fxEvents.splice(0);
  if (!events.length) return;
  const layer = app.querySelector('[data-float-layer]');
  if (!layer) return;
  const layerRect = layer.getBoundingClientRect();
  let delay = 0;
  for (const ev of events) {
    const spawn = (anchorEl, text, cls) => {
      if (!anchorEl) return;
      const r = anchorEl.getBoundingClientRect();
      const el = document.createElement('div');
      el.className = 'float-num ' + cls;
      el.textContent = text;
      el.style.left = (r.left - layerRect.left + r.width / 2 + (Math.random() * 36 - 18)) + 'px';
      el.style.top = (r.top - layerRect.top + 26) + 'px';
      el.style.animationDelay = delay + 'ms';
      layer.appendChild(el);
      setTimeout(() => el.remove(), 1250 + delay);
    };
    const enemyEl = ev.target ? app.querySelector(`[data-enemy-wrap="${ev.target}"] .enemy-art`) : null;
    const heroEl = app.querySelector('[data-hero-art]');
    if (ev.type === 'damage') {
      spawn(enemyEl, ev.amount > 0 ? `-${ev.amount}` : 'BLOCKED', ev.cls === 'burn' ? 'burn' : '');
      if (enemyEl) { enemyEl.classList.remove('hit'); void enemyEl.offsetWidth; enemyEl.classList.add('hit'); }
      sfx.hit();
    } else if (ev.type === 'playerDamage') {
      spawn(heroEl, ev.amount > 0 ? `-${ev.amount}` : 'BLOCKED', 'player');
      if (ev.amount > 0) {
        sfx.hurt();
        const screen = document.getElementById('combat-screen');
        if (screen) { screen.classList.remove('shake'); void screen.offsetWidth; screen.classList.add('shake'); }
      } else sfx.block();
    } else if (ev.type === 'block' && ev.amount > 0) { spawn(heroEl, `⛨ +${ev.amount}`, 'block'); sfx.block(); }
    else if (ev.type === 'heal') { spawn(heroEl, `✚ +${ev.amount}`, 'heal'); sfx.heal(); }
    else if (ev.type === 'status') spawn(ev.target === 'player' ? heroEl : enemyEl, ev.text, 'status');
    else if (ev.type === 'energy') spawn(heroEl, `⚡ +${ev.amount}`, 'status');
    else if (ev.type === 'gold') { spawn(heroEl, `◉ +${ev.amount}`, 'status'); sfx.coin(); }
    else if (ev.type === 'death') sfx.death();
    else if (ev.type === 'play') sfx.card();
    delay += 130;
  }
}

function startRun(heroId, seedText) {
  run = newRun(heroId, seedText || randomSeedText(), ui.ascension);
  ui.selectedUid = null; ui.overlay = null; ui.eventResult = null;
  startMusic();
  render();
}

function enterNode(nodeId) {
  const node = nodeById(run, nodeId);
  if (!node) return;
  run.currentNodeId = nodeId;
  run.visited.push(nodeId);
  run.floor = node.row + 1;
  sfx.click();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node.type);
    run.screen = 'combat';
  } else if (node.type === 'shop') {
    openShop();
    run.screen = 'shop';
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'event') {
    run.event = run.rng.pick(EVENTS);
    ui.eventResult = null;
    run.screen = 'event';
  } else if (node.type === 'treasure') {
    const relic = randomRelic(run);
    const gold = run.rng.range(35, 70);
    gainGold(run, gold);
    if (relic) gainRelic(run, relic);
    run.reward = {
      title: '◆ A Sunken Cache', sub: 'Barnacled brass, dry powder, and something that hums when the lantern nears.',
      gold, relic, cards: [],
    };
    run.screen = 'reward';
  }
  render();
}

function finishCombat() {
  const combat = run.combat;
  if (!combat.won) {
    recordBest();
    sfx.defeat();
    render();
    return;
  }
  if (combat.kind === 'boss') {
    run.over = true; run.won = true;
    recordBest();
    sfx.victory();
    render();
    return;
  }
  let gold = combat.kind === 'elite' ? run.rng.range(55, 85) : run.rng.range(18, 38);
  if (hasRelic(run, 'gilded_net')) gold = Math.round(gold * 1.3);
  gainGold(run, gold);
  let relic = null;
  if (combat.kind === 'elite') { relic = randomRelic(run); if (relic) gainRelic(run, relic); }
  let potion = null;
  const emptySlot = run.potions.indexOf(null);
  if (emptySlot >= 0 && run.rng.chance(0.4)) {
    potion = randomPotion(run);
    run.potions[emptySlot] = potion;
  }
  const choices = hasRelic(run, 'lucky_coin') ? 4 : 3;
  run.reward = {
    title: combat.kind === 'elite' ? '♜ Elite Extinguished!' : '⚔ Victory',
    sub: combat.kind === 'elite'
      ? 'The elite crumbles into ash and brass. Its hoard is yours.'
      : 'The fog thins. Among the wreckage: coin, and a choice of new lanterns for your deck.',
    gold, relic, potion,
    cards: randomCardReward(run, choices, combat.kind === 'elite'),
  };
  run.screen = 'reward';
  sfx.coin();
  render();
}

function recordBest() {
  const score = scoreRun(run);
  if (score > ui.best) {
    ui.best = score;
    try { localStorage.setItem('ashen-lanterns-best', String(score)); } catch { /* private mode */ }
  }
}

function openShop() {
  const priceFor = (card) => {
    const rarity = CARDS[card.id].rarity;
    const base = rarity === 'rare' ? 165 : rarity === 'uncommon' ? 95 : 55;
    return Math.round(base * run.rng.range(90, 115) / 100);
  };
  const relicId = randomRelic(run);
  run.shop = {
    cards: randomCardReward(run, 4).map(card => ({ card, price: priceFor(card), sold: false })),
    relic: relicId ? { id: relicId, price: run.rng.range(150, 190), sold: false } : null,
    potion: { id: randomPotion(run), price: run.rng.range(45, 65), sold: false },
    removePrice: 75, removed: false,
  };
}

function applyEventFx(fx) {
  const notes = [];
  for (const [op, a] of fx) {
    if (op === 'hp') {
      if (a > 0) notes.push(`Healed ${heal(run, a)} HP.`);
      else { run.hp += a; notes.push(`Lost ${-a} HP.`); }
    } else if (op === 'maxHp') {
      run.maxHp += a; run.hp = Math.min(run.hp, run.maxHp);
      notes.push(`Max HP ${a > 0 ? '+' : ''}${a}.`);
    } else if (op === 'gold') {
      gainGold(run, a);
      notes.push(a >= 0 ? `Gained ${a} Gold.` : `Paid ${-a} Gold.`);
    } else if (op === 'relic') {
      const id = randomRelic(run);
      if (id && gainRelic(run, id)) notes.push(`Relic: ${RELICS[id].name} — ${RELICS[id].text}`);
      else { gainGold(run, 60); notes.push('No relic remained; took 60 Gold instead.'); }
    } else if (op === 'curse') {
      run.deck.push(makeCard(a));
      notes.push(`${CARDS[a].name} was added to your deck.`);
    } else if (op === 'potion') {
      const slot = run.potions.indexOf(null);
      if (slot >= 0) { const id = randomPotion(run); run.potions[slot] = id; notes.push(`Potion: ${POTIONS[id].name}.`); }
      else notes.push('Your potion belt was full.');
    } else if (op === 'upgradeRandom') {
      const pool = run.deck.filter(c => !c.upgraded && CARDS[c.id].up);
      if (pool.length) { const c = run.rng.pick(pool); c.upgraded = true; notes.push(`${CARDS[c.id].name} upgraded.`); }
    } else if (op === 'removeRandom') {
      if (run.deck.length > 5) {
        const i = run.rng.range(0, run.deck.length - 1);
        notes.push(`${CARDS[run.deck[i].id].name} was forgotten.`);
        run.deck.splice(i, 1);
      }
    } else if (op === 'rareCard') {
      const rares = Object.keys(CARDS).filter(id => CARDS[id].rarity === 'rare');
      const id = run.rng.pick(rares);
      run.deck.push(makeCard(id));
      notes.push(`Rare card gained: ${CARDS[id].name}.`);
    } else if (op === 'gambleRelic') {
      if (run.rng.chance(0.5)) {
        const id = randomRelic(run);
        if (id && gainRelic(run, id)) notes.push(`Luck! Relic: ${RELICS[id].name}.`);
        else { gainGold(run, 80); notes.push('Luck! 80 Gold under the hull.'); }
      } else {
        run.hp -= a;
        notes.push(`Something with too many teeth objected. Lost ${a} HP.`);
      }
    }
  }
  if (run.hp <= 0) {
    run.hp = 0; run.over = true; run.won = false;
    recordBest();
  }
  return notes.join(' ') || 'The lanterns sway. Nothing changes — this time.';
}

function tryPlayCard(cardUid) {
  const combat = run.combat;
  const card = combat.hand.find(c => c.uid === cardUid);
  if (!card) return;
  if (!canPlay(run, combat, card)) {
    toast(cardDef(card).unplayable ? 'That card cannot be played.' : 'Not enough energy.');
    render();
    return;
  }
  if (cardDef(card).target === 'enemy' && combat.enemies.filter(e => e.hp > 0).length > 1) {
    ui.selectedUid = ui.selectedUid === cardUid ? null : cardUid;
    sfx.click();
    render();
    return;
  }
  const target = combat.enemies.find(e => e.hp > 0);
  resolvePlay(cardUid, target ? target.uid : null);
}

function resolvePlay(cardUid, targetUid) {
  const result = playCard(run, run.combat, cardUid, targetUid);
  ui.selectedUid = null;
  if (!result.ok) toast(result.why);
  render();
  if (run.combat.over) setTimeout(finishCombat, 900);
}

const actions = {
  'pick-hero': (el) => { ui.heroId = el.dataset.hero; sfx.click(); render(); },
  'random-seed': () => { ui.seedText = randomSeedText(); render(); },
  'ascension': () => { ui.ascension = (ui.ascension + 1) % 4; render(); },
  'start-run': () => {
    const input = document.getElementById('seed-input');
    ui.seedText = (input && input.value.trim()) || ui.seedText;
    startRun(ui.heroId, ui.seedText);
  },
  'play-again': () => { ui.seedText = randomSeedText(); startRun(ui.heroId, ui.seedText); },
  'back-title': () => { run = null; ui.seedText = randomSeedText(); render(); },
  'enter-node': (el) => enterNode(el.dataset.node),
  'play-card': (el) => tryPlayCard(Number(el.dataset.uid)),
  'target-enemy': (el) => {
    if (ui.selectedUid) resolvePlay(ui.selectedUid, el.dataset.enemy);
  },
  'end-turn': () => {
    if (!run.combat || run.combat.over) return;
    ui.selectedUid = null;
    sfx.turn();
    endTurn(run, run.combat);
    render();
    if (run.combat.over) setTimeout(finishCombat, 900);
  },
  'potion': (el) => {
    if (!run.combat || run.screen !== 'combat') { toast('Potions are for combat.'); render(); return; }
    const slot = Number(el.dataset.slot);
    const id = run.potions[slot];
    const target = run.combat.enemies.find(e => e.hp > 0);
    if (id && usePotion(run, run.combat, slot, target ? target.uid : null)) {
      toast(`${POTIONS[id].name} used.`);
      sfx.heal();
    }
    render();
    if (run.combat.over) setTimeout(finishCombat, 900);
  },
  'take-card': (el) => {
    const card = run.reward.cards.find(c => c.uid === Number(el.dataset.uid));
    if (card) {
      run.deck.push(card);
      toast(`${cardDef(card).name} added to your deck.`);
      sfx.card();
    }
    run.reward = null;
    run.screen = 'map';
    render();
  },
  'skip-card': () => { run.reward = null; run.screen = 'map'; render(); },
  'reward-continue': () => { run.reward = null; run.screen = 'map'; render(); },
  'buy-card': (el) => {
    const item = run.shop.cards[Number(el.dataset.index)];
    if (item && !item.sold && run.gold >= item.price) {
      run.gold -= item.price; item.sold = true;
      run.deck.push(item.card);
      toast(`${cardDef(item.card).name} added to your deck.`);
      sfx.coin();
    }
    render();
  },
  'buy-relic': () => {
    const item = run.shop.relic;
    if (item && !item.sold && run.gold >= item.price) {
      run.gold -= item.price; item.sold = true;
      gainRelic(run, item.id);
      toast(`${RELICS[item.id].name} gained.`);
      sfx.coin();
    }
    render();
  },
  'buy-potion': () => {
    const item = run.shop.potion;
    const slot = run.potions.indexOf(null);
    if (slot < 0) { toast('Potion belt is full.'); render(); return; }
    if (item && !item.sold && run.gold >= item.price) {
      run.gold -= item.price; item.sold = true;
      run.potions[slot] = item.id;
      toast(`${POTIONS[item.id].name} bottled.`);
      sfx.coin();
    }
    render();
  },
  'shop-remove': () => {
    ui.overlay = 'remove'; ui.overlayPick = null; ui.overlayReturn = 'shop';
    render();
  },
  'leave-shop': () => { run.shop = null; run.screen = 'map'; render(); },
  'rest-heal': () => {
    const healed = heal(run, Math.floor(run.maxHp * 0.3));
    run.reward = { title: '☾ Rested', sub: 'You wake before dawn, steadier than yesterday.', healed, cards: [] };
    run.screen = 'reward';
    sfx.heal();
    render();
  },
  'rest-upgrade': () => {
    ui.overlay = 'upgrade'; ui.overlayPick = null; ui.overlayReturn = 'rest';
    render();
  },
  'event-choice': (el) => {
    const choice = run.event.choices[Number(el.dataset.index)];
    ui.eventResult = applyEventFx(choice.fx);
    run.log.push(`${run.event.title}: ${choice.label}.`);
    sfx.click();
    render();
  },
  'event-continue': () => {
    run.event = null; ui.eventResult = null;
    if (!run.over) run.screen = 'map';
    render();
  },
  'view-deck': () => { if (run) { ui.overlay = 'deck'; render(); } },
  'view-map': () => { if (run) { ui.overlay = 'map'; render(); } },
  'close-overlay': () => { ui.overlay = null; ui.overlayPick = null; render(); },
  'overlay-pick': (el) => { ui.overlayPick = Number(el.dataset.uid); sfx.click(); render(); },
  'overlay-confirm': () => {
    const card = run.deck.find(c => c.uid === ui.overlayPick);
    if (!card) return;
    if (ui.overlay === 'upgrade') {
      card.upgraded = true;
      toast(`${CARDS[card.id].name} upgraded.`);
      ui.overlay = null; ui.overlayPick = null;
      run.screen = 'map';
    } else if (ui.overlay === 'remove') {
      run.deck = run.deck.filter(c => c.uid !== card.uid);
      run.gold -= run.shop.removePrice;
      run.shop.removed = true;
      toast(`${CARDS[card.id].name} burned away.`);
      ui.overlay = null; ui.overlayPick = null;
    }
    sfx.burn();
    render();
  },
  'mute': () => {
    ui.muted = !ui.muted;
    setMuted(ui.muted);
    if (!ui.muted) startMusic();
    render();
  },
};

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const handler = actions[el.dataset.action];
  if (handler) handler(el, event);
});

document.addEventListener('keydown', (event) => {
  if (event.target && event.target.tagName === 'INPUT') {
    if (event.key === 'Enter') actions['start-run']();
    return;
  }
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    if (ui.overlay) actions['close-overlay']();
    else if (ui.selectedUid) { ui.selectedUid = null; render(); }
    return;
  }
  if (!run || run.over) {
    if (key === 'enter' && !run) actions['start-run']();
    return;
  }
  if (key === 'd') actions['view-deck']();
  else if (key === 'm') actions['view-map']();
  else if (run.screen === 'combat' && !ui.overlay) {
    if (key === 'e' || key === ' ') { event.preventDefault(); actions['end-turn'](); }
    else if (/^[1-9]$/.test(key)) {
      const card = run.combat.hand[Number(key) - 1];
      if (card) tryPlayCard(card.uid);
    }
  }
});

// Deterministic screenshot states (?shot=combat|map|reward|boss) — real game
// code rendering a seeded run mid-flight, used for the entry screenshots.
function setupShot(kind) {
  ui.ascension = 0;
  if (kind === 'title') { render(); return; }
  startRun(kind === 'boss' ? 'laras' : 'sari', 'ember-4217');
  // Walk a few islands in so the map shows a travelled route.
  const walk = (typeWanted) => {
    const options = run.map[run.floor] || [];
    const reachable = run.currentNodeId
      ? nodeById(run, run.currentNodeId).next.map(id => nodeById(run, id))
      : options;
    const node = reachable.find(n => n.type === typeWanted) || reachable[0];
    if (node) { run.currentNodeId = node.id; run.visited.push(node.id); run.floor = node.row + 1; }
    return node;
  };
  if (kind === 'map') {
    walk('battle'); walk('event'); walk('battle'); walk('shop');
    run.deck.push(makeCard('firestorm'), makeCard('soaked_net', true), makeCard('rally'));
    gainRelic(run, 'tide_pearl'); gainRelic(run, 'storm_bottle');
    run.potions[0] = 'ember_flask'; run.potions[1] = 'tide_tonic';
    run.hp = 54; run.gold = 187;
    run.screen = 'map';
  } else if (kind === 'reward') {
    walk('battle'); walk('elite');
    run.hp = 47; run.gold = 163;
    gainRelic(run, 'ash_mask');
    run.reward = {
      title: '♜ Elite Extinguished!',
      sub: 'The elite crumbles into ash and brass. Its hoard is yours — choose a card for your deck.',
      gold: 72, relic: 'ash_mask', potion: 'storm_draught',
      cards: [makeCard('volcano'), makeCard('mirror_tide', true), makeCard('phoenix')],
    };
    run.potions[0] = 'storm_draught';
    run.screen = 'reward';
  } else if (kind === 'boss') {
    for (let i = 0; i < 11; i++) walk('battle');
    run.deck.push(
      makeCard('firestorm', true), makeCard('storm_surge'), makeCard('iron_bark'),
      makeCard('whirlpool'), makeCard('glass_dagger'), makeCard('rally'),
      makeCard('anchor_drop'), makeCard('ember_heart'));
    gainRelic(run, 'bell_shard'); gainRelic(run, 'iron_anchor'); gainRelic(run, 'tide_pearl');
    run.potions[0] = 'strength_brew'; run.potions[1] = 'mending_broth';
    run.hp = 51; run.gold = 96;
    startCombat(run, 'boss');
    run.combat.enemies[0].hp = 132;
    run.combat.enemies[0].burn = 6;
    run.combat.playerBlock = 9;
    run.combat.playerStrength = 2;
    run.screen = 'combat';
  } else { // combat cover shot: mid-fight, statuses up, a full readable hand
    walk('battle'); walk('battle'); walk('event');
    run.deck.push(
      makeCard('firestorm'), makeCard('soaked_net'), makeCard('double_tap', true),
      makeCard('coral_shield'), makeCard('harpoon'), makeCard('ash_veil'));
    gainRelic(run, 'tide_pearl'); gainRelic(run, 'storm_bottle');
    run.potions[0] = 'ember_flask'; run.potions[1] = 'tide_tonic';
    run.hp = 58; run.gold = 143;
    // Force a photogenic two-enemy fight.
    run.floor = 5;
    startCombat(run, 'battle');
    if (run.combat.enemies.length === 1) {
      const extra = { ...run.combat.enemies[0], uid: 'e9', name: 'Ash Sprite', defId: 'ash_sprite',
        shape: 'sprite', hue: 28, hp: 19, maxHp: 24, burn: 4, soaked: 0, weak: 0, strength: 0, block: 0,
        intent: { kind: 'debuff', amount: 'ash', label: 'Choking Ash' } };
      run.combat.enemies.push(extra);
    }
    const first = run.combat.enemies[0];
    first.hp = Math.max(9, Math.floor(first.maxHp * 0.62));
    first.burn = 5; first.soaked = 2;
    run.combat.playerBlock = 11;
    run.combat.energy = 3;
    // Curate the opening hand so the cover shows attack/skill/power variety.
    const wanted = ['firestorm', 'strike', 'soaked_net', 'coral_shield', 'kindle'];
    const hand = [];
    for (const id of wanted) {
      const fromDraw = run.combat.drawPile.find(c => c.id === id);
      hand.push(fromDraw || makeCard(id, id === 'double_tap'));
    }
    run.combat.hand = hand;
    run.log.push(`${first.name} is Soaked — it takes 50% more damage.`);
    run.screen = 'combat';
  }
  render();
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) setupShot(shot);
else render();
