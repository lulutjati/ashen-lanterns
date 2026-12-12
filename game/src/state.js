// Run state: hero, deck, relics, potions, and the branching archipelago map.
import { HEROES, CARDS, CARD_POOL, RELICS, POTIONS } from './data.js';
import { makeRng } from './rng.js';

let uidCounter = 1;
export function makeCard(id, upgraded = false) {
  return { uid: uidCounter++, id, upgraded };
}
export function cardDef(card) {
  const base = CARDS[card.id];
  if (!card.upgraded || !base.up) return base;
  return { ...base, ...base.up, name: base.name + '+' };
}
export function cardText(card) {
  const def = cardDef(card);
  const byOp = {};
  for (const [op, v] of def.fx) if (byOp[op] === undefined) byOp[op] = v;
  return def.text.replace(/\{(\w+)\}/g, (_, k) => {
    if (k === 'dmg') return byOp.dmg ?? byOp.dmgExecute ?? '';
    if (k === 'burn') return byOp.burn ?? byOp.burnAll ?? (def.fx.find(f => f[0] === 'power')?.[2] ?? '');
    if (k === 'soaked') return byOp.soaked ?? byOp.soakedAll ?? '';
    if (k === 'weak') return byOp.weakAll ?? '';
    if (k === 'draw') return byOp.draw ?? byOp.drawBlock ?? '';
    if (k === 'block' && byOp.block === undefined) return def.fx.find(f => f[0] === 'power')?.[2] ?? '';
    if (k === 'regen' || k === 'thorns') return def.fx.find(f => f[0] === 'power')?.[2] ?? '';
    return byOp[k] ?? '';
  });
}

export const MAP_ROWS = 13; // rows 0..11 of islands, row 12 is the boss

export function generateMap(rng) {
  const rows = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    if (r === MAP_ROWS - 1) {
      rows.push([{ id: `n${r}-0`, row: r, col: 2, type: 'boss', next: [] }]);
      continue;
    }
    const count = r === 0 ? 3 : rng.range(2, 4);
    const cols = rng.shuffle([0, 1, 2, 3, 4]).slice(0, count).sort((a, b) => a - b);
    rows.push(cols.map((col, i) => ({ id: `n${r}-${i}`, row: r, col, type: nodeType(rng, r), next: [] })));
  }
  // Connect each node to 1-2 nearest nodes in the row above; guarantee reachability.
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    const above = rows[r + 1];
    for (const node of rows[r]) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next = [sorted[0].id];
      if (sorted[1] && rng.chance(0.45)) node.next.push(sorted[1].id);
    }
    for (const target of above) {
      if (!rows[r].some(n => n.next.includes(target.id))) {
        const nearest = rows[r].slice().sort((a, b) => Math.abs(a.col - target.col) - Math.abs(b.col - target.col))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return rows;
}

function nodeType(rng, row) {
  if (row === 0) return 'battle';
  if (row === MAP_ROWS - 2) return 'rest';
  if (row === 6) return rng.chance(0.5) ? 'treasure' : 'event';
  return rng.weighted([
    ['battle', 46], ['event', 16], ['elite', row >= 3 ? 13 : 0],
    ['rest', 11], ['shop', 9], ['treasure', 5],
  ]);
}

export function newRun(heroId, seedText, ascension = 0) {
  const hero = HEROES.find(h => h.id === heroId) || HEROES[0];
  const rng = makeRng(seedText + ':' + heroId);
  const maxHp = hero.hp - ascension * 2;
  return {
    hero, seedText, ascension, rng,
    hp: maxHp, maxHp, gold: hero.gold,
    deck: hero.deck.map(id => makeCard(id)),
    relics: [hero.relic],
    potions: [null, null, null],
    map: generateMap(rng),
    currentNodeId: null, visited: [],
    floor: 0, kills: 0, elitesSlain: 0, cardsPlayed: 0, goldEarned: 0, turnsTaken: 0,
    screen: 'map', combat: null, reward: null, shop: null, event: null,
    log: [`${hero.name} steps onto the black-sand shore. Seed: ${seedText}`],
    over: false, won: false,
  };
}

export function nodeById(run, id) {
  for (const row of run.map) for (const n of row) if (n.id === id) return n;
  return null;
}
export function reachableNodes(run) {
  if (!run.currentNodeId) return run.map[0];
  const cur = nodeById(run, run.currentNodeId);
  return cur.next.map(id => nodeById(run, id)).filter(Boolean);
}
export function hasRelic(run, id) { return run.relics.includes(id); }

export function randomCardReward(run, count, eliteBonus = false) {
  const out = [];
  const seen = new Set();
  let guard = 0;
  while (out.length < count && guard++ < 200) {
    const rarity = run.rng.weighted(eliteBonus
      ? [['common', 40], ['uncommon', 40], ['rare', 20]]
      : [['common', 58], ['uncommon', 32], ['rare', 10]]);
    const pool = CARD_POOL.filter(id => CARDS[id].rarity === rarity && !seen.has(id));
    if (!pool.length) continue;
    const id = run.rng.pick(pool);
    seen.add(id);
    out.push(makeCard(id, run.rng.chance(0.12)));
  }
  return out;
}

export function randomRelic(run) {
  const pool = Object.keys(RELICS).filter(id => !run.relics.includes(id));
  return pool.length ? run.rng.pick(pool) : null;
}
export function randomPotion(run) {
  return run.rng.pick(Object.keys(POTIONS));
}
export function gainRelic(run, id) {
  if (!id || run.relics.includes(id)) return false;
  run.relics.push(id);
  if (id === 'coral_heart') { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
  run.log.push(`Relic gained: ${RELICS[id].name}.`);
  return true;
}
export function gainGold(run, amount) {
  run.gold = Math.max(0, run.gold + amount);
  if (amount > 0) run.goldEarned += amount;
}
export function heal(run, amount) {
  const before = run.hp;
  run.hp = Math.max(0, Math.min(run.maxHp, run.hp + amount));
  return run.hp - before;
}
export function scoreRun(run) {
  return run.floor * 100 + run.kills * 25 + run.elitesSlain * 150
    + run.deck.length * 5 + run.relics.length * 40 + (run.won ? 1000 : 0) + Math.max(0, run.hp);
}
