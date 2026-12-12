// Ashen Lanterns — all content data: heroes, cards, enemies, relics, potions, events.
// Original names and numbers; effects are interpreted by combat.js.

export const HEROES = [
  {
    id: 'sari', name: 'Sari, Ember Keeper', glyph: '✦', hue: 18,
    blurb: 'Burns bright and fast. Her lanterns leave enemies smouldering.',
    hp: 80, energy: 3, gold: 99,
    deck: ['strike','strike','strike','strike','guard','guard','guard','guard','kindle','ember_arc'],
    relic: 'ember_charm',
  },
  {
    id: 'bimo', name: 'Bimo, Tide Warden', glyph: '≈', hue: 199,
    blurb: 'Patient as the reef. Turns Block into a weapon of its own.',
    hp: 92, energy: 3, gold: 99,
    deck: ['strike','strike','strike','guard','guard','guard','guard','guard','tide_wall','undertow'],
    relic: 'reef_shell',
  },
  {
    id: 'laras', name: 'Laras, Storm Cartographer', glyph: 'ϟ', hue: 262,
    blurb: 'Draws the map while the storm draws blood. Extra cards, extra risk.',
    hp: 72, energy: 3, gold: 129,
    deck: ['strike','strike','strike','strike','guard','guard','guard','gust','chart_course','spark_dart'],
    relic: 'brass_compass',
  },
];

// Card fields: cost, type, target (enemy|all|self|none), rarity, text, fx list.
// fx ops: dmg, block, draw, energy, burn, soaked, weak, strength, heal, gold,
//         exhaustSelf handled by exhaust flag, retain, thorns, regen, vulnerableSelf...
export const CARDS = {
  strike:      { name:'Lantern Strike', cost:1, type:'Attack', target:'enemy', rarity:'starter', icon:'✦', text:'Deal {dmg} damage.', fx:[['dmg',6]], up:{ fx:[['dmg',9]] } },
  guard:       { name:'Bamboo Guard', cost:1, type:'Skill', target:'self', rarity:'starter', icon:'⛨', text:'Gain {block} Block.', fx:[['block',5]], up:{ fx:[['block',8]] } },
  kindle:      { name:'Kindle', cost:1, type:'Skill', target:'enemy', rarity:'starter', icon:'♨', text:'Apply {burn} Burn.', fx:[['burn',4]], up:{ fx:[['burn',6]] } },
  ember_arc:   { name:'Ember Arc', cost:1, type:'Attack', target:'all', rarity:'starter', icon:'⌒', text:'Deal {dmg} damage to ALL enemies.', fx:[['dmg',4]], up:{ fx:[['dmg',6]] } },
  tide_wall:   { name:'Tide Wall', cost:1, type:'Skill', target:'self', rarity:'starter', icon:'≈', text:'Gain {block} Block. Draw {draw}.', fx:[['block',4],['draw',1]], up:{ fx:[['block',7],['draw',1]] } },
  undertow:    { name:'Undertow', cost:1, type:'Attack', target:'enemy', rarity:'starter', icon:'↺', text:'Deal {dmg} damage. Gain Block equal to half the damage dealt.', fx:[['dmg',5],['blockFromDmg',0.5]], up:{ fx:[['dmg',8],['blockFromDmg',0.5]] } },
  gust:        { name:'Gust', cost:0, type:'Skill', target:'self', rarity:'starter', icon:'≋', text:'Draw {draw}.', fx:[['draw',2]], up:{ fx:[['draw',3]] }, exhaust:true },
  chart_course:{ name:'Chart Course', cost:1, type:'Skill', target:'self', rarity:'starter', icon:'✧', text:'Gain {energy} Energy. Draw {draw}.', fx:[['energy',1],['draw',1]], up:{ fx:[['energy',1],['draw',2]] } },
  spark_dart:  { name:'Spark Dart', cost:0, type:'Attack', target:'enemy', rarity:'starter', icon:'ϟ', text:'Deal {dmg} damage.', fx:[['dmg',3]], up:{ fx:[['dmg',5]] } },

  cleave_oar:  { name:'Cleave Oar', cost:1, type:'Attack', target:'all', rarity:'common', icon:'⚓', text:'Deal {dmg} damage to ALL enemies.', fx:[['dmg',7]], up:{ fx:[['dmg',10]] } },
  double_tap:  { name:'Twin Flames', cost:1, type:'Attack', target:'enemy', rarity:'common', icon:'♨', text:'Deal {dmg} damage twice.', fx:[['dmg',4],['dmg',4]], up:{ fx:[['dmg',6],['dmg',6]] } },
  soaked_net:  { name:'Soaked Net', cost:1, type:'Skill', target:'enemy', rarity:'common', icon:'▦', text:'Apply {soaked} Soaked. Enemies take 50% more damage while Soaked.', fx:[['soaked',2]], up:{ fx:[['soaked',3]] } },
  ash_veil:    { name:'Ash Veil', cost:1, type:'Skill', target:'self', rarity:'common', icon:'☁', text:'Gain {block} Block. Apply {weak} Weak to ALL enemies.', fx:[['block',6],['weakAll',1]], up:{ fx:[['block',9],['weakAll',1]] } },
  quick_step:  { name:'Quick Step', cost:0, type:'Skill', target:'self', rarity:'common', icon:'»', text:'Gain {block} Block. Draw {draw}.', fx:[['block',3],['draw',1]], up:{ fx:[['block',5],['draw',1]] } },
  coal_toss:   { name:'Coal Toss', cost:0, type:'Attack', target:'enemy', rarity:'common', icon:'●', text:'Deal {dmg} damage. Apply {burn} Burn.', fx:[['dmg',3],['burn',2]], up:{ fx:[['dmg',4],['burn',3]] } },
  steady_flame:{ name:'Steady Flame', cost:2, type:'Power', target:'self', rarity:'common', icon:'♨', text:'At the start of your turn, apply {burn} Burn to a random enemy.', fx:[['power','steady_flame',2]], up:{ fx:[['power','steady_flame',3]] } },
  rope_trick:  { name:'Rope Trick', cost:1, type:'Skill', target:'self', rarity:'common', icon:'∿', text:'Draw {draw}. Gain {energy} Energy.', fx:[['draw',2],['energy',1]], up:{ cost:0, fx:[['draw',2],['energy',1]] }, exhaust:true },
  coral_shield:{ name:'Coral Shield', cost:2, type:'Skill', target:'self', rarity:'common', icon:'✿', text:'Gain {block} Block.', fx:[['block',13]], up:{ fx:[['block',18]] } },
  harpoon:     { name:'Harpoon', cost:2, type:'Attack', target:'enemy', rarity:'common', icon:'†', text:'Deal {dmg} damage. Apply {soaked} Soaked.', fx:[['dmg',11],['soaked',1]], up:{ fx:[['dmg',15],['soaked',1]] } },
  second_wind: { name:'Second Wind', cost:1, type:'Skill', target:'self', rarity:'common', icon:'✚', text:'Heal {heal} HP. Exhaust.', fx:[['heal',6]], up:{ fx:[['heal',10]] }, exhaust:true },
  lantern_oil: { name:'Lantern Oil', cost:1, type:'Skill', target:'self', rarity:'common', icon:'◆', text:'Gain {energy} Energy. Exhaust.', fx:[['energy',2]], up:{ fx:[['energy',3]] }, exhaust:true },

  firestorm:   { name:'Firestorm', cost:2, type:'Attack', target:'all', rarity:'uncommon', icon:'♨', text:'Deal {dmg} damage to ALL enemies. Apply {burn} Burn to ALL.', fx:[['dmg',8],['burnAll',3]], up:{ fx:[['dmg',11],['burnAll',4]] } },
  mirror_tide: { name:'Mirror Tide', cost:1, type:'Skill', target:'self', rarity:'uncommon', icon:'◐', text:'Double your Block.', fx:[['doubleBlock',1]], up:{ cost:0, fx:[['doubleBlock',1]] } },
  storm_surge: { name:'Storm Surge', cost:2, type:'Attack', target:'enemy', rarity:'uncommon', icon:'ϟ', text:'Deal {dmg} damage. Draw {draw}.', fx:[['dmg',12],['draw',2]], up:{ fx:[['dmg',16],['draw',2]] } },
  iron_bark:   { name:'Ironbark Skin', cost:2, type:'Power', target:'self', rarity:'uncommon', icon:'♣', text:'Gain {block} Block at the start of each turn.', fx:[['power','iron_bark',4]], up:{ fx:[['power','iron_bark',6]] } },
  venom_lamp:  { name:'Venom Lamp', cost:1, type:'Power', target:'self', rarity:'uncommon', icon:'☠', text:'Your Attacks apply {burn} Burn.', fx:[['power','venom_lamp',1]], up:{ fx:[['power','venom_lamp',2]] } },
  whirlpool:   { name:'Whirlpool', cost:2, type:'Skill', target:'all', rarity:'uncommon', icon:'◎', text:'Apply {soaked} Soaked and {weak} Weak to ALL enemies.', fx:[['soakedAll',2],['weakAll',1]], up:{ fx:[['soakedAll',3],['weakAll',2]] } },
  rally:       { name:'Rally the Crew', cost:1, type:'Skill', target:'self', rarity:'uncommon', icon:'⚑', text:'Gain {strength} Strength.', fx:[['strength',2]], up:{ fx:[['strength',3]] }, exhaust:true },
  glass_dagger:{ name:'Glass Dagger', cost:0, type:'Attack', target:'enemy', rarity:'uncommon', icon:'◇', text:'Deal {dmg} damage. Exhaust.', fx:[['dmg',9]], up:{ fx:[['dmg',13]] }, exhaust:true },
  deep_breath: { name:'Deep Breath', cost:1, type:'Skill', target:'self', rarity:'uncommon', icon:'○', text:'Draw {draw}. Gain {block} Block for each card drawn this way.', fx:[['drawBlock',3,2]], up:{ fx:[['drawBlock',4,2]] } },
  anchor_drop: { name:'Anchor Drop', cost:2, type:'Attack', target:'enemy', rarity:'uncommon', icon:'⚓', text:'Deal {dmg} damage. Gain {block} Block.', fx:[['dmg',10],['block',8]], up:{ fx:[['dmg',14],['block',11]] } },
  ember_heart: { name:'Ember Heart', cost:1, type:'Power', target:'self', rarity:'uncommon', icon:'♥', text:'Heal {regen} HP at the start of each turn.', fx:[['power','ember_heart',2]], up:{ fx:[['power','ember_heart',3]] } },
  thorn_hull:  { name:'Thorn Hull', cost:1, type:'Power', target:'self', rarity:'uncommon', icon:'✜', text:'Gain {thorns} Thorns. Attackers take damage.', fx:[['power','thorn_hull',3]], up:{ fx:[['power','thorn_hull',5]] } },

  volcano:     { name:'Wake the Volcano', cost:3, type:'Attack', target:'all', rarity:'rare', icon:'▲', text:'Deal {dmg} damage to ALL enemies. Apply {burn} Burn to ALL.', fx:[['dmg',18],['burnAll',5]], up:{ fx:[['dmg',24],['burnAll',7]] } },
  tidal_wave:  { name:'Tidal Wave', cost:3, type:'Attack', target:'all', rarity:'rare', icon:'≈', text:'Deal {dmg} damage to ALL enemies. Gain {block} Block.', fx:[['dmg',14],['block',12]], up:{ fx:[['dmg',19],['block',16]] } },
  phoenix:     { name:'Phoenix Lantern', cost:2, type:'Power', target:'self', rarity:'rare', icon:'✦', text:'At the start of your turn, gain 1 Energy and draw 1 card.', fx:[['power','phoenix',1]], up:{ cost:1, fx:[['power','phoenix',1]] } },
  executioner: { name:'Headsman\u2019s Bell', cost:2, type:'Attack', target:'enemy', rarity:'rare', icon:'♜', text:'Deal {dmg} damage. Double damage if the enemy is below half HP.', fx:[['dmgExecute',13]], up:{ fx:[['dmgExecute',18]] } },
  monsoon:     { name:'Monsoon', cost:2, type:'Skill', target:'self', rarity:'rare', icon:'☂', text:'Draw {draw}. Gain {energy} Energy. Exhaust.', fx:[['draw',4],['energy',2]], up:{ fx:[['draw',5],['energy',2]] }, exhaust:true },
  living_flame:{ name:'Living Flame', cost:2, type:'Power', target:'self', rarity:'rare', icon:'♨', text:'Your Burn ticks twice as hard.', fx:[['power','living_flame',1]], up:{ cost:1, fx:[['power','living_flame',1]] } },
  kraken_grasp:{ name:'Kraken Grasp', cost:2, type:'Attack', target:'enemy', rarity:'rare', icon:'✋', text:'Deal {dmg} damage three times.', fx:[['dmg',5],['dmg',5],['dmg',5]], up:{ fx:[['dmg',7],['dmg',7],['dmg',7]] } },
  golden_catch:{ name:'Golden Catch', cost:1, type:'Skill', target:'self', rarity:'rare', icon:'◉', text:'Gain {gold} Gold. Draw {draw}. Exhaust.', fx:[['gold',25],['draw',1]], up:{ fx:[['gold',40],['draw',1]] }, exhaust:true },

  // Curses / status cards that enemies and events can add.
  waterlogged: { name:'Waterlogged', cost:1, type:'Status', target:'none', rarity:'status', icon:'≈', text:'Unplayable. Soggy and heavy.', fx:[], unplayable:true },
  ash_choke:   { name:'Ash-Choked', cost:1, type:'Status', target:'none', rarity:'status', icon:'☁', text:'Unplayable. At end of turn, take 2 damage.', fx:[], unplayable:true, endTurnDmg:2 },
};

export const CARD_POOL = Object.keys(CARDS).filter(id => ['common','uncommon','rare'].includes(CARDS[id].rarity));

// Enemy moves: [kind, amount, label]. kind: attack, attackMulti, block, buff, debuff, summon-less tricks.
export const ENEMIES = {
  reef_crab:   { name:'Reef Crab', hp:[26,32], hue:8,   shape:'crab',   moves:[['attack',7,'Claw Snap'],['block',8,'Shell Up'],['attack',10,'Crush']] },
  ash_sprite:  { name:'Ash Sprite', hp:[18,24], hue:28,  shape:'sprite', moves:[['attack',6,'Ember Flick'],['debuff','ash','Choking Ash'],['attackMulti',3,'Spark Shower']] },
  tide_husk:   { name:'Tide Husk', hp:[34,42], hue:190, shape:'husk',   moves:[['attack',8,'Drowned Grasp'],['debuff','soaked','Brine Splash'],['block',10,'Barnacle Skin']] },
  lantern_moth:{ name:'Lantern Moth', hp:[20,26], hue:48,  shape:'moth',   moves:[['attack',5,'Wing Buffet'],['buff',2,'Feed on Light'],['attack',9,'Dive Bomb']] },
  coral_brute: { name:'Coral Brute', hp:[42,50], hue:340, shape:'brute',  moves:[['attack',12,'Reef Slam'],['attackMulti',4,'Coral Barrage'],['buff',3,'Calcify']] },
  fog_wraith:  { name:'Fog Wraith', hp:[30,38], hue:220, shape:'wraith', moves:[['attack',9,'Cold Touch'],['debuff','weak','Sapping Fog'],['attack',7,'Vanish Strike']] },
  magma_toad:  { name:'Magma Toad', hp:[36,44], hue:16,  shape:'toad',   moves:[['attack',10,'Lava Spit'],['debuff','ash','Ash Belch'],['block',12,'Obsidian Hide']] },
  storm_eel:   { name:'Storm Eel', hp:[28,36], hue:262, shape:'eel',    moves:[['attackMulti',3,'Arc Bites'],['attack',11,'Thunder Lunge'],['buff',2,'Charge Up']] },
  // Elites
  drowned_captain:{ name:'The Drowned Captain', hp:[76,84], hue:205, shape:'captain', elite:true,
    moves:[['attack',14,'Cutlass Arc'],['debuff','soaked','Call the Tide'],['attackMulti',5,'Broadside'],['buff',3,'Rally the Dead']] },
  obsidian_golem:{ name:'Obsidian Golem', hp:[92,104], hue:0, shape:'golem', elite:true,
    moves:[['attack',16,'Glass Fist'],['block',18,'Reform'],['attackMulti',6,'Shard Storm']] },
  // Boss
  bell_keeper:{ name:'Keeper of the Sunken Bell', hp:[142,154], hue:275, shape:'keeper', boss:true,
    moves:[['attack',17,'Bell Toll'],['debuff','ash','Ashen Peal'],['attackMulti',6,'Echoing Strikes'],['buff',4,'Deep Resonance'],['attack',22,'Final Toll']] },
};

export const ENCOUNTERS = {
  easy: [['reef_crab'],['ash_sprite','ash_sprite'],['lantern_moth'],['tide_husk'],['reef_crab','ash_sprite']],
  mid:  [['coral_brute'],['fog_wraith','lantern_moth'],['magma_toad'],['storm_eel','reef_crab'],['tide_husk','fog_wraith'],['coral_brute','ash_sprite']],
  hard: [['magma_toad','storm_eel'],['coral_brute','fog_wraith'],['storm_eel','storm_eel'],['magma_toad','lantern_moth','ash_sprite']],
  elite:[['drowned_captain'],['obsidian_golem']],
  boss: [['bell_keeper']],
};

export const RELICS = {
  ember_charm:  { name:'Ember Charm', icon:'♨', text:'Your first Attack each combat applies 3 Burn.' },
  reef_shell:   { name:'Reef Shell', icon:'◎', text:'Start each combat with 8 Block.' },
  brass_compass:{ name:'Brass Compass', icon:'✧', text:'Draw 1 extra card on turn 1 of each combat.' },
  iron_anchor:  { name:'Iron Anchor', icon:'⚓', text:'Gain 1 Strength at the start of each combat.' },
  tide_pearl:   { name:'Tide Pearl', icon:'○', text:'Heal 4 HP after each combat.' },
  storm_bottle: { name:'Storm Bottle', icon:'ϟ', text:'Start each combat with 1 extra Energy.' },
  gilded_net:   { name:'Gilded Net', icon:'▦', text:'Gain 30% more Gold from combats.' },
  ash_mask:     { name:'Ash Mask', icon:'☁', text:'Burn you apply ticks for +2.' },
  coral_heart:  { name:'Coral Heart', icon:'♥', text:'+12 Max HP. Heal 12 now.' },
  lucky_coin:   { name:'Lucky Coin', icon:'◉', text:'Card rewards offer 4 choices instead of 3.' },
  thorn_crown:  { name:'Thorn Crown', icon:'✜', text:'Start each combat with 3 Thorns.' },
  bell_shard:   { name:'Bell Shard', icon:'♜', text:'Elites and the Boss start with 4 Soaked.' },
};

export const POTIONS = {
  ember_flask: { name:'Ember Flask', icon:'♨', text:'Apply 8 Burn to an enemy.', target:'enemy' },
  tide_tonic:  { name:'Tide Tonic', icon:'≈', text:'Gain 12 Block.', target:'self' },
  storm_draught:{ name:'Storm Draught', icon:'ϟ', text:'Gain 2 Energy. Draw 2.', target:'self' },
  mending_broth:{ name:'Mending Broth', icon:'✚', text:'Heal 15 HP.', target:'self' },
  strength_brew:{ name:'Strength Brew', icon:'⚑', text:'Gain 3 Strength.', target:'self' },
};

export const EVENTS = [
  {
    id:'shrine', title:'Shrine of the Ninth Lantern', icon:'✦',
    body:'Nine lanterns burn on a reef shrine. The tenth hook is empty, and the tide is coming in.',
    choices:[
      { label:'Light the tenth lantern', hint:'Lose 8 HP. Gain a random Relic.', fx:[['hp',-8],['relic',1]] },
      { label:'Take the offering coins', hint:'Gain 75 Gold. Add Ash-Choked to your deck.', fx:[['gold',75],['curse','ash_choke']] },
      { label:'Bow and leave', hint:'Heal 6 HP.', fx:[['hp',6]] },
    ],
  },
  {
    id:'wreck', title:'The Upside-Down Wreck', icon:'⚓',
    body:'A fishing boat rests keel-up in the mangroves. Something glitters under the hull — and something breathes.',
    choices:[
      { label:'Crawl under the hull', hint:'50%: gain a Relic. 50%: lose 12 HP.', fx:[['gambleRelic',12]] },
      { label:'Salvage the rigging', hint:'Gain 45 Gold.', fx:[['gold',45]] },
      { label:'Upgrade a card by lantern-light', hint:'Upgrade a random card.', fx:[['upgradeRandom',1]] },
    ],
  },
  {
    id:'tidepool', title:'Tidepool Oracle', icon:'◎',
    body:'In a still tidepool your reflection is older, scarred, and holding a card you do not own yet.',
    choices:[
      { label:'Reach into the water', hint:'Gain a random Rare card. Lose 6 HP.', fx:[['hp',-6],['rareCard',1]] },
      { label:'Ask about the road', hint:'Heal 10 HP.', fx:[['hp',10]] },
      { label:'Trade a memory', hint:'Remove a random card from your deck. Gain 30 Gold.', fx:[['removeRandom',1],['gold',30]] },
    ],
  },
  {
    id:'market', title:'Night Market of Eels', icon:'ϟ',
    body:'Eels in glass jars light a market that only exists between waves. The vendors accept blood or coin.',
    choices:[
      { label:'Buy a bottled storm', hint:'Pay 40 Gold. Gain a random Potion and 1 Energy next combat… (potion only)', fx:[['gold',-40],['potion',1]] },
      { label:'Sell your shadow', hint:'Lose 10 Max HP. Gain 120 Gold.', fx:[['maxHp',-10],['gold',120]] },
      { label:'Just watch the lights', hint:'Nothing happens. It is beautiful.', fx:[] },
    ],
  },
];

export const NODE_META = {
  battle:  { icon:'⚔', label:'Battle',   color:'#e0654a' },
  elite:   { icon:'♜', label:'Elite',    color:'#b04ae0' },
  event:   { icon:'?',  label:'Event',    color:'#4ac8e0' },
  rest:    { icon:'☾',  label:'Rest',     color:'#7ee08a' },
  shop:    { icon:'◉',  label:'Shop',     color:'#e0c44a' },
  treasure:{ icon:'◆',  label:'Treasure', color:'#e08a4a' },
  boss:    { icon:'♛',  label:'The Sunken Bell', color:'#ff4a6d' },
  start:   { icon:'✦',  label:'Shore',    color:'#9ad1ff' },
};
