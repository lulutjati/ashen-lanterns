// Combat engine: turns, energy, Block, Burn/Soaked/Weak, enemy intents, powers.
// Pure state transitions — render.js draws, main.js feeds input. Events are
// queued in combat.fxEvents so the UI can animate damage numbers and shakes.
import { ENEMIES, ENCOUNTERS } from './data.js';
import { cardDef, hasRelic, heal } from './state.js';

export function pickEncounter(run, kind) {
  const row = run.floor;
  let table = 'easy';
  if (kind === 'elite') table = 'elite';
  else if (kind === 'boss') table = 'boss';
  else if (row >= 8) table = 'hard';
  else if (row >= 3) table = 'mid';
  return run.rng.pick(ENCOUNTERS[table]);
}

export function startCombat(run, kind) {
  const ids = pickEncounter(run, kind);
  const scale = 1 + run.ascension * 0.06 + Math.max(0, run.floor - 6) * 0.02;
  const enemies = ids.map((id, i) => {
    const def = ENEMIES[id];
    const hp = Math.round(run.rng.range(def.hp[0], def.hp[1]) * scale);
    return {
      uid: 'e' + i, defId: id, name: def.name, hue: def.hue, shape: def.shape,
      elite: !!def.elite, boss: !!def.boss,
      hp, maxHp: hp, block: 0, burn: 0, soaked: 0, weak: 0, strength: 0,
      moveIndex: run.rng.range(0, def.moves.length - 1), intent: null,
    };
  });
  const combat = {
    kind, enemies, turn: 0, energy: 0, maxEnergy: run.hero.energy,
    drawPile: run.rng.shuffle(run.deck.map(c => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    playerBlock: 0, playerStrength: 0, playerWeak: 0, playerSoaked: 0,
    powers: {}, firstAttackUsed: false, selectedUid: null, busy: false,
    fxEvents: [], over: false, won: false,
  };
  run.combat = combat;
  if (hasRelic(run, 'reef_shell')) combat.playerBlock += 8;
  if (hasRelic(run, 'iron_anchor')) combat.playerStrength += 1;
  if (hasRelic(run, 'thorn_crown')) combat.powers.thorn_hull = (combat.powers.thorn_hull || 0) + 3;
  if (hasRelic(run, 'bell_shard') && (kind === 'elite' || kind === 'boss')) {
    for (const e of enemies) e.soaked += 4;
  }
  for (const e of enemies) rollIntent(run, combat, e, true);
  beginPlayerTurn(run, combat, true);
  run.log.push(kind === 'boss' ? 'The Sunken Bell tolls. The Keeper rises.'
    : `Combat! ${enemies.map(e => e.name).join(' + ')}`);
  return combat;
}

export function rollIntent(run, combat, enemy, first = false) {
  const def = ENEMIES[enemy.defId];
  if (!first) enemy.moveIndex = (enemy.moveIndex + 1 + (run.rng.chance(0.3) ? 1 : 0)) % def.moves.length;
  const [kind, amount, label] = def.moves[enemy.moveIndex];
  enemy.intent = { kind, amount, label };
  return enemy.intent;
}

export function enemyAttackDamage(enemy, base) {
  // Tuned by 300 greedy-bot sim runs: raw intent numbers proved ~15% too hot.
  let dmg = Math.round((base + enemy.strength) * 0.85);
  if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}

export function intentText(enemy) {
  const it = enemy.intent;
  if (!it) return '';
  if (it.kind === 'attack') return `⚔ ${enemyAttackDamage(enemy, it.amount)}`;
  if (it.kind === 'attackMulti') return `⚔ ${enemyAttackDamage(enemy, it.amount)}×3`;
  if (it.kind === 'block') return `⛨ ${it.amount}`;
  if (it.kind === 'buff') return `▲ +${it.amount} Str`;
  if (it.kind === 'debuff') return it.amount === 'ash' ? '☁ Ash' : it.amount === 'weak' ? '▼ Weak' : '≈ Soaked';
  return it.label;
}

function drawCards(run, combat, n) {
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) break;
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) break;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      combat.fxEvents.push({ type: 'shuffle' });
    }
    combat.hand.push(combat.drawPile.pop());
    drawn++;
  }
  return drawn;
}

export function beginPlayerTurn(run, combat, first = false) {
  combat.turn++;
  run.turnsTaken++;
  combat.energy = combat.maxEnergy + (first && hasRelic(run, 'storm_bottle') ? 1 : 0)
    + (combat.powers.phoenix && !first ? combat.powers.phoenix : 0);
  if (!first) combat.playerBlock = 0;
  if (combat.powers.iron_bark) combat.playerBlock += combat.powers.iron_bark;
  if (combat.powers.ember_heart) heal(run, combat.powers.ember_heart);
  if (combat.powers.steady_flame) {
    const alive = combat.enemies.filter(e => e.hp > 0);
    if (alive.length) applyBurn(run, combat, run.rng.pick(alive), combat.powers.steady_flame);
  }
  let draw = 5 + (first && hasRelic(run, 'brass_compass') ? 1 : 0)
    + (combat.powers.phoenix && !first ? 1 : 0);
  drawCards(run, combat, draw);
  combat.selectedUid = null;
  checkCombatEnd(run, combat);
}

export function applyBurn(run, combat, enemy, amount) {
  enemy.burn += amount;
  combat.fxEvents.push({ type: 'status', target: enemy.uid, text: `♨ ${amount} Burn`, cls: 'burn' });
}

function damageEnemy(run, combat, enemy, raw, opts = {}) {
  let dmg = raw + (opts.fromAttack ? combat.playerStrength : 0);
  if (opts.fromAttack && combat.playerWeak > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.soaked > 0 && !opts.ignoreSoaked) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  combat.fxEvents.push({ type: 'damage', target: enemy.uid, amount: dealt, blocked, cls: opts.cls || '' });
  if (enemy.hp <= 0 && !enemy.counted) {
    enemy.counted = true;
    run.kills++;
    if (enemy.elite) run.elitesSlain++;
    combat.fxEvents.push({ type: 'death', target: enemy.uid });
    run.log.push(`${enemy.name} is extinguished.`);
  }
  return dealt;
}

function damagePlayer(run, combat, raw, sourceEnemy) {
  let dmg = raw;
  if (combat.playerSoaked > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(combat.playerBlock, dmg);
  combat.playerBlock -= blocked;
  const dealt = Math.max(0, dmg - blocked);
  run.hp -= dealt;
  combat.fxEvents.push({ type: 'playerDamage', amount: dealt, blocked });
  if (sourceEnemy && combat.powers.thorn_hull && dealt + blocked > 0) {
    damageEnemy(run, combat, sourceEnemy, combat.powers.thorn_hull, { ignoreSoaked: true, cls: 'thorn' });
  }
  return dealt;
}

export function canPlay(run, combat, card) {
  const def = cardDef(card);
  return !combat.over && !def.unplayable && def.cost <= combat.energy;
}

export function playCard(run, combat, cardUid, targetUid) {
  const idx = combat.hand.findIndex(c => c.uid === cardUid);
  if (idx < 0) return { ok: false, why: 'not in hand' };
  const card = combat.hand[idx];
  const def = cardDef(card);
  if (!canPlay(run, combat, card)) return { ok: false, why: def.unplayable ? 'unplayable' : 'not enough energy' };
  const alive = combat.enemies.filter(e => e.hp > 0);
  let target = alive.find(e => e.uid === targetUid) || alive[0];
  if (def.target === 'enemy' && !target) return { ok: false, why: 'no target' };

  combat.energy -= def.cost;
  combat.hand.splice(idx, 1);
  run.cardsPlayed++;
  combat.fxEvents.push({ type: 'play', cardId: card.id, name: def.name });
  let lastDamage = 0;

  for (const [op, a, b] of def.fx) {
    const targets = def.target === 'all' ? alive.filter(e => e.hp > 0) : target ? [target] : [];
    switch (op) {
      case 'dmg':
        for (const t of targets) lastDamage = damageEnemy(run, combat, t, a, { fromAttack: true });
        break;
      case 'dmgExecute':
        for (const t of targets) {
          const amt = t.hp < t.maxHp / 2 ? a * 2 : a;
          lastDamage = damageEnemy(run, combat, t, amt, { fromAttack: true, cls: 'crit' });
        }
        break;
      case 'block': combat.playerBlock += a; combat.fxEvents.push({ type: 'block', amount: a }); break;
      case 'blockFromDmg': {
        const gain = Math.floor(lastDamage * a);
        combat.playerBlock += gain;
        combat.fxEvents.push({ type: 'block', amount: gain });
        break;
      }
      case 'doubleBlock':
        combat.playerBlock *= 2;
        combat.fxEvents.push({ type: 'block', amount: combat.playerBlock });
        break;
      case 'draw': drawCards(run, combat, a); break;
      case 'drawBlock': {
        const drawn = drawCards(run, combat, a);
        combat.playerBlock += drawn * b;
        combat.fxEvents.push({ type: 'block', amount: drawn * b });
        break;
      }
      case 'energy': combat.energy += a; combat.fxEvents.push({ type: 'energy', amount: a }); break;
      case 'burn': for (const t of targets) applyBurn(run, combat, t, a); break;
      case 'burnAll': for (const t of alive) applyBurn(run, combat, t, a); break;
      case 'soaked': for (const t of targets) { t.soaked += a; combat.fxEvents.push({ type: 'status', target: t.uid, text: `≈ ${a} Soaked`, cls: 'soaked' }); } break;
      case 'soakedAll': for (const t of alive) { t.soaked += a; combat.fxEvents.push({ type: 'status', target: t.uid, text: `≈ ${a} Soaked`, cls: 'soaked' }); } break;
      case 'weakAll': for (const t of alive) { t.weak += a; combat.fxEvents.push({ type: 'status', target: t.uid, text: `▼ ${a} Weak`, cls: 'weak' }); } break;
      case 'strength': combat.playerStrength += a; combat.fxEvents.push({ type: 'status', target: 'player', text: `▲ +${a} Strength`, cls: 'buff' }); break;
      case 'heal': heal(run, a); combat.fxEvents.push({ type: 'heal', amount: a }); break;
      case 'gold': run.gold += a; run.goldEarned += a; combat.fxEvents.push({ type: 'gold', amount: a }); break;
      case 'power':
        combat.powers[a] = (combat.powers[a] || 0) + b;
        combat.fxEvents.push({ type: 'status', target: 'player', text: `✦ ${def.name}`, cls: 'buff' });
        break;
    }
  }
  if (def.type === 'Attack') {
    if (!combat.firstAttackUsed && hasRelic(run, 'ember_charm') && target && target.hp > 0) {
      applyBurn(run, combat, target, 3);
    }
    if (combat.powers.venom_lamp && target && target.hp > 0) applyBurn(run, combat, target, combat.powers.venom_lamp);
    combat.firstAttackUsed = true;
  }
  if (def.exhaust || def.type === 'Power') combat.exhaustPile.push(card);
  else combat.discardPile.push(card);
  combat.selectedUid = null;
  checkCombatEnd(run, combat);
  return { ok: true };
}

export function endTurn(run, combat) {
  if (combat.over) return;
  // Status cards in hand bite at end of turn, then the hand is discarded.
  for (const card of combat.hand) {
    const def = cardDef(card);
    if (def.endTurnDmg) {
      run.hp -= def.endTurnDmg;
      combat.fxEvents.push({ type: 'playerDamage', amount: def.endTurnDmg, blocked: 0, cls: 'ash' });
    }
  }
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  combat.selectedUid = null;

  // Enemies act on their shown intent.
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0 || run.hp <= 0) continue;
    enemy.block = 0;
    const it = enemy.intent;
    combat.fxEvents.push({ type: 'enemyAct', target: enemy.uid, label: it.label });
    if (it.kind === 'attack' || it.kind === 'attackMulti') {
      const hits = it.kind === 'attackMulti' ? 3 : 1;
      for (let h = 0; h < hits; h++) {
        damagePlayer(run, combat, enemyAttackDamage(enemy, it.amount), enemy);
        if (run.hp <= 0) break;
      }
    } else if (it.kind === 'block') {
      enemy.block += it.amount;
    } else if (it.kind === 'buff') {
      enemy.strength += it.amount;
      combat.fxEvents.push({ type: 'status', target: enemy.uid, text: `▲ +${it.amount} Strength`, cls: 'buff' });
    } else if (it.kind === 'debuff') {
      if (it.amount === 'ash') {
        combat.discardPile.push({ uid: 900000 + combat.turn * 10 + Math.floor(Math.random() * 9), id: 'ash_choke', upgraded: false });
        combat.fxEvents.push({ type: 'status', target: 'player', text: '☁ Ash-Choked added', cls: 'ash' });
      } else if (it.amount === 'weak') {
        combat.playerWeak += 2;
        combat.fxEvents.push({ type: 'status', target: 'player', text: '▼ 2 Weak', cls: 'weak' });
      } else {
        combat.playerSoaked += 2;
        combat.fxEvents.push({ type: 'status', target: 'player', text: '≈ 2 Soaked', cls: 'soaked' });
      }
    }
    // Burn ticks after the enemy acts.
    if (enemy.hp > 0 && enemy.burn > 0) {
      let tick = enemy.burn + (hasRelic(run, 'ash_mask') ? 2 : 0);
      if (combat.powers.living_flame) tick *= 2;
      damageEnemy(run, combat, enemy, tick, { ignoreSoaked: true, cls: 'burn' });
      enemy.burn = Math.max(0, enemy.burn - 1);
    }
    if (enemy.soaked > 0) enemy.soaked--;
    if (enemy.weak > 0) enemy.weak--;
    rollIntent(run, combat, enemy);
  }
  if (combat.playerWeak > 0) combat.playerWeak--;
  if (combat.playerSoaked > 0) combat.playerSoaked--;
  checkCombatEnd(run, combat);
  if (!combat.over) beginPlayerTurn(run, combat);
}

export function usePotion(run, combat, slot, targetUid) {
  const id = run.potions[slot];
  if (!id || combat.over) return false;
  const alive = combat.enemies.filter(e => e.hp > 0);
  const target = alive.find(e => e.uid === targetUid) || alive[0];
  if (id === 'ember_flask') { if (!target) return false; applyBurn(run, combat, target, 8); }
  else if (id === 'tide_tonic') combat.playerBlock += 12;
  else if (id === 'storm_draught') { combat.energy += 2; drawCards(run, combat, 2); }
  else if (id === 'mending_broth') heal(run, 15);
  else if (id === 'strength_brew') combat.playerStrength += 3;
  run.potions[slot] = null;
  combat.fxEvents.push({ type: 'potion', potionId: id });
  checkCombatEnd(run, combat);
  return true;
}

export function checkCombatEnd(run, combat) {
  if (combat.over) return;
  if (run.hp <= 0) {
    run.hp = 0;
    combat.over = true; combat.won = false;
    run.over = true; run.won = false;
    run.log.push('The lantern gutters… and goes out.');
  } else if (combat.enemies.every(e => e.hp <= 0)) {
    combat.over = true; combat.won = true;
    if (hasRelic(run, 'tide_pearl')) heal(run, 4);
    run.log.push('The way is clear. The lanterns burn on.');
  }
}
