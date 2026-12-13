// Core rules: retained hand, FRESH -> RIPE (+50%) -> SPOILED (half). No DOM in here,
// so node can simulate whole runs headlessly (see simulateRun at the bottom).
import { makeRng } from './rng.js';
import { CARDS, cardById, STARTER_DECK, rewardPool } from './cards.js';
import { ENEMIES, enemyById, RELICS, relicById } from './enemies.js';

export const FRESHNESS = ['FRESH', 'RIPE ★', 'SPOILED'];
export const scaleForAge = (age) => (age === 0 ? 1 : age === 1 ? 1.5 : 0.5);
let UID = 1;
const inst = (id, up = false) => ({ uid: UID++, id, up, age: 0 });

export function generateMap(rng) {
  const widths = [1, 3, 3, 4, 3, 4, 3, 4, 3, 4, 3, 3, 2, 2, 1];
  const rows = [], nodes = [];
  widths.forEach((w, floor) => {
    const row = [];
    for (let col = 0; col < w; col++) {
      let type = 'combat';
      if (floor === 14) type = 'boss';
      else if (floor === 7) type = col === 1 ? 'treasure' : (col % 2 ? 'event' : 'combat');
      else if (floor === 13) type = 'rest';
      else if (floor > 0) {
        const r = rng.next();
        type = r < 0.52 ? 'combat' : r < 0.64 ? 'elite' : r < 0.76 ? 'event' : r < 0.88 ? 'shop' : 'rest';
        if (floor < 3 && type === 'elite') type = 'combat';
      }
      const node = { id: nodes.length, floor, col, type, x: (col + 1) / (w + 1), next: [], done: false };
      row.push(node); nodes.push(node);
    }
    rows.push(row);
  });
  for (let f = 0; f < rows.length - 1; f++)
    for (const n of rows[f]) {
      const targets = rows[f + 1].filter(m => Math.abs(m.x - n.x) <= 0.34);
      n.next = (targets.length ? targets : [rows[f + 1][0]]).map(m => m.id);
    }
  // guarantee every node is reachable from some parent
  for (let f = 1; f < rows.length; f++)
    for (const m of rows[f])
      if (!rows[f - 1].some(n => n.next.includes(m.id))) {
        const parent = rows[f - 1].reduce((a, b) => Math.abs(b.x - m.x) < Math.abs(a.x - m.x) ? b : a);
        parent.next.push(m.id);
      }
  return { rows, nodes };
}

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng, screen: 'title', hp: 72, maxHp: 72, gold: 60,
    deck: STARTER_DECK.map(id => inst(id)), relics: [], map: generateMap(rng),
    nodeId: null, floor: -1, combat: null, reward: null, shop: null, event: null,
    log: ['Dawn. The warung opens in fifteen rooms.'], stats: { played: 0, ripe: 0, spoiled: 0, composted: 0, kills: 0 },
  };
}
const has = (run, hook) => run.relics.map(id => relicById[id]).find(r => r.hook === hook);
export const availableNodes = (run) =>
  run.nodeId === null ? run.map.rows[0] : run.map.nodes[run.nodeId].next.map(id => run.map.nodes[id]);

function encounter(run, type) {
  const f = run.floor;
  if (type === 'boss') return ['leftovers'];
  if (type === 'elite') return [run.rng.pick(ENEMIES.filter(e => e.tier === 'elite')).id];
  const normals = ENEMIES.filter(e => e.tier === 'normal');
  const count = f < 2 ? 1 : f < 6 ? run.rng.int(1, 2) : run.rng.int(2, 3);
  return Array.from({ length: count }, () => run.rng.pick(normals).id);
}

export function enterNode(run, node) {
  run.nodeId = node.id; run.floor = node.floor; node.done = true;
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') startCombat(run, node.type);
  else if (node.type === 'shop') { run.screen = 'shop'; run.shop = makeShop(run); }
  else if (node.type === 'rest') run.screen = 'rest';
  else if (node.type === 'treasure') { gainRelic(run); run.screen = 'map'; }
  else { run.screen = 'event'; run.event = makeEvent(run); }
  return run;
}

export function startCombat(run, type) {
  const scale = 1 + run.floor * 0.05 + (type === 'elite' ? 0.15 : 0);
  const enemies = encounter(run, type).map(id => {
    const def = enemyById[id];
    const hp = Math.round(def.hp * scale);
    return { uid: UID++, def, hp, maxHp: hp, block: 0, str: 0, vuln: 0, weak: 0,
      spice: has(run, 'startSpice')?.n || 0, moveIdx: run.rng.int(0, def.moves.length - 1) };
  });
  run.combat = {
    type, enemies, hand: [], drawPile: run.rng.shuffle(run.deck.map(c => ({ ...c, age: 0 }))),
    discard: [], exhausted: [], energy: 3, maxEnergy: 3, block: has(run, 'startBlock')?.n || 0,
    str: has(run, 'startStr')?.n || 0, weak: 0, vuln: 0, turn: 1, powers: [], frozen: false,
    compostUsed: false, selected: -1, target: 0, floaters: [], over: false,
  };
  if (has(run, 'firstEnergy')) run.combat.energy += 1;
  drawCards(run, 5);
  run.screen = 'combat';
  run.log.push(type === 'boss' ? 'The Forgotten Leftovers stir behind the fridge…' : `Room ${run.floor + 1}: ${enemies.map(e => e.def.name).join(' + ')}`);
  return run.combat;
}

export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n && c.hand.length < 8; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = run.rng.shuffle(c.discard); c.discard = [];
      run.log.push('Discard shuffled back into the pantry deck.');
    }
    const card = c.drawPile.pop(); card.age = 0; c.hand.push(card);
  }
}

const scaled = (run, card, base) => {
  let v = Math.round(base * scaleForAge(card.age));
  if (card.age === 1 && has(run, 'ripeBonus')) v += has(run, 'ripeBonus').n;
  if (card.up) v += 3;
  return Math.max(0, v);
};

function damageEnemy(run, e, raw, label) {
  let dmg = raw;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg); e.block -= blocked; dmg -= blocked;
  e.hp -= dmg;
  run.combat.floaters.push({ uid: e.uid, text: dmg > 0 ? `-${dmg}` : 'BLOCKED', kind: 'dmg' });
  if (e.hp <= 0 && !e.dead) { e.dead = true; run.stats.kills++; run.log.push(`${e.def.name} is swept out. ${label || ''}`); }
  return dmg;
}

export function canPlay(run, idx) {
  const c = run.combat; if (!c || c.over) return false;
  const card = c.hand[idx]; if (!card) return false;
  return cardById[card.id].cost <= c.energy;
}

export function playCard(run, idx, targetIdx = 0) {
  const c = run.combat, card = c.hand[idx], def = cardById[card.id], fx = def.fx;
  if (!canPlay(run, idx)) return false;
  c.energy -= def.cost;
  c.hand.splice(idx, 1);
  run.stats.played++;
  if (card.age === 1) run.stats.ripe++;
  if (card.age >= 2) run.stats.spoiled++;
  const alive = c.enemies.filter(e => !e.dead);
  const targets = fx.all ? alive : [alive[Math.min(targetIdx, alive.length - 1)]].filter(Boolean);
  if (fx.dmg) for (const e of targets)
    for (let h = 0; h < (fx.hits || 1); h++) {
      let base = scaled(run, card, fx.dmg) + c.str;
      if (fx.bonusSpice && e.spice > 0) base += scaled(run, card, fx.bonusSpice);
      if (c.weak > 0) base = Math.floor(base * 0.75);
      damageEnemy(run, e, base);
    }
  for (const e of targets) {
    if (fx.vuln) e.vuln += fx.vuln;
    if (fx.weak) e.weak += fx.weak;
    if (fx.spice) e.spice += scaled(run, card, fx.spice);
  }
  if (fx.block) c.block += scaled(run, card, fx.block);
  if (fx.heal) run.hp = Math.min(run.maxHp, run.hp + scaled(run, card, fx.heal));
  if (fx.energy) c.energy += fx.energy;
  if (fx.str) c.str += fx.str;
  if (fx.freeze) c.frozen = true;
  if (fx.pSpice || fx.pBlock || fx.pDraw || fx.pStr) c.powers.push(def);
  if (fx.draw) drawCards(run, fx.draw + (card.age === 1 ? 1 : 0));
  (fx.exhaust || def.type === 'Power' ? c.exhausted : c.discard).push(card);
  c.selected = -1;
  run.log.push(`${def.name} (${FRESHNESS[Math.min(card.age, 2)]}) played.`);
  checkCombatEnd(run);
  return true;
}

export function compost(run, idx) {
  const c = run.combat, card = c.hand[idx];
  if (!card || c.compostUsed || c.over) return false;
  c.hand.splice(idx, 1); c.discard.push(card); c.compostUsed = true;
  c.energy += 1 + (has(run, 'compostEnergy')?.n || 0);
  if (has(run, 'compostHeal')) run.hp = Math.min(run.maxHp, run.hp + has(run, 'compostHeal').n);
  run.stats.composted++;
  run.log.push(`Composted ${cardById[card.id].name}: +Energy. Rot, redeemed.`);
  return true;
}

export function intentOf(run, e) {
  const move = e.def.moves[e.moveIdx % e.def.moves.length];
  const bonus = Math.floor(run.floor / 3);
  return { ...move, n: move.kind === 'attack' ? move.n + bonus + e.str : move.n };
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over) return;
  // spice ticks, then enemies act on their shown intent
  for (const e of c.enemies) {
    if (e.dead) continue;
    if (e.spice > 0) { damageEnemy(run, e, e.spice, 'Spice burns.'); e.spice = Math.max(0, e.spice - 1); }
  }
  if (checkCombatEnd(run)) return;
  for (const e of c.enemies) {
    if (e.dead) continue;
    const move = intentOf(run, e);
    e.moveIdx++;
    if (move.kind === 'attack') {
      let dmg = move.n; if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
      if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
      const blocked = Math.min(c.block, dmg); c.block -= blocked; dmg -= blocked;
      run.hp -= dmg;
      c.floaters.push({ uid: 'hero', text: dmg > 0 ? `-${dmg}` : 'BLOCKED', kind: 'hurt' });
      run.log.push(`${e.def.name} hits for ${dmg}${blocked ? ` (${blocked} blocked)` : ''}.`);
    } else if (move.kind === 'defend') { e.block += move.n; run.log.push(`${e.def.name} gains ${move.n} Block.`); }
    else if (move.kind === 'buff') { e.str += move.n; run.log.push(`${e.def.name} gains ${move.n} Strength.`); }
    else if (move.kind === 'weaken') { c.weak += move.n; run.log.push(`${e.def.name} Weakens you.`); }
    else if (move.kind === 'spoil') {
      c.hand.forEach(card => { card.age = Math.min(2, card.age + 1); });
      run.log.push(`${e.def.name} breathes rot over your hand: everything ages!`);
    } else if (move.kind === 'steal') {
      const stolen = Math.min(run.gold, move.n); run.gold -= stolen;
      run.log.push(`${e.def.name} steals ${stolen} gold.`);
    } else if (move.kind === 'heal') { e.hp = Math.min(e.maxHp, e.hp + move.n); run.log.push(`${e.def.name} heals ${move.n}.`); }
    if (e.vuln > 0) e.vuln--;
    if (e.weak > 0) e.weak--;
    if (run.hp <= 0) { run.hp = 0; c.over = true; run.screen = 'defeat'; return; }
  }
  // age the retained hand — the heart of the game
  if (c.frozen) { run.log.push('Banana leaves keep everything fresh tonight.'); c.frozen = false; }
  else c.hand.forEach((card, i) => {
    if (i === 0 && has(run, 'icebox') && c.turn === 1) return;
    card.age = Math.min(2, card.age + 1);
  });
  c.turn++; c.energy = c.maxEnergy; c.block = 0; c.compostUsed = false;
  if (c.weak > 0) c.weak--;
  if (c.vuln > 0) c.vuln--;
  for (const p of c.powers) {
    if (p.fx.pBlock) c.block += p.fx.pBlock;
    if (p.fx.pStr) c.str += p.fx.pStr;
    if (p.fx.pSpice) c.enemies.filter(e => !e.dead).forEach(e => { e.spice += p.fx.pSpice; });
  }
  drawCards(run, 3 + (has(run, 'draw')?.n || 0) + c.powers.reduce((s, p) => s + (p.fx.pDraw || 0), 0));
  run.log.push(`Turn ${c.turn}. Ripe cards glow gold — play them before they rot.`);
}

function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.enemies.some(e => !e.dead)) return false;
  c.over = true;
  const base = c.type === 'boss' ? 0 : c.type === 'elite' ? run.rng.int(45, 65) : run.rng.int(18, 32);
  const gold = Math.round(base * (has(run, 'goldMul')?.n || 1));
  run.gold += gold;
  if (has(run, 'postHeal')) run.hp = Math.min(run.maxHp, run.hp + has(run, 'postHeal').n);
  if (c.type === 'boss') { run.screen = 'victory'; return true; }
  run.reward = { cards: rewardPool(run.rng, 3), gold, relic: c.type === 'elite' ? gainRelic(run, true) : null };
  run.screen = 'reward';
  return true;
}

export function gainRelic(run, silent = false) {
  const left = RELICS.filter(r => !run.relics.includes(r.id));
  if (!left.length) { run.gold += 50; return null; }
  const relic = run.rng.pick(left);
  run.relics.push(relic.id);
  if (relic.hook === 'maxHp') { run.maxHp += relic.n; run.hp += relic.n; }
  if (!silent) run.log.push(`Relic found: ${relic.name} — ${relic.text}`);
  return relic;
}

export function chooseReward(run, cardIdOrNull) {
  if (cardIdOrNull) run.deck.push(inst(cardIdOrNull));
  run.reward = null; run.screen = 'map';
}

function makeShop(run) {
  return {
    cards: rewardPool(run.rng, 4).map(c => ({ id: c.id, price: c.rarity === 'rare' ? 150 : c.rarity === 'uncommon' ? 95 : 55, sold: false })),
    relicPrice: 160, healPrice: 45, removePrice: 75, relicSold: false,
  };
}
export function shopBuy(run, kind, idx = 0) {
  const s = run.shop;
  if (kind === 'card' && !s.cards[idx].sold && run.gold >= s.cards[idx].price) {
    run.gold -= s.cards[idx].price; s.cards[idx].sold = true; run.deck.push(inst(s.cards[idx].id)); return true;
  }
  if (kind === 'relic' && !s.relicSold && run.gold >= s.relicPrice) {
    run.gold -= s.relicPrice; s.relicSold = true; gainRelic(run); return true;
  }
  if (kind === 'heal' && run.gold >= s.healPrice && run.hp < run.maxHp) {
    run.gold -= s.healPrice; run.hp = Math.min(run.maxHp, run.hp + 25); return true;
  }
  if (kind === 'remove' && run.gold >= s.removePrice && run.deck.length > 6) {
    run.gold -= s.removePrice;
    const worst = run.deck.findIndex(c => c.id === 'lime') >= 0 ? run.deck.findIndex(c => c.id === 'lime') : 0;
    run.deck.splice(worst, 1); return true;
  }
  return false;
}

export function restChoice(run, kind) {
  if (kind === 'heal') run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.35));
  else {
    const cands = run.deck.filter(c => !c.up);
    if (cands.length) { const c = run.rng.pick(cands); c.up = true; run.log.push(`Upgraded ${cardById[c.id].name}+.`); }
  }
  run.screen = 'map';
}

const EVENTS = [
  { id:'tasting', title:'A Neighbour Tastes Your Sambal', body:'"More heat," she says, "and I will pay for the recipe."',
    choices:[{label:'Add heat: lose 6 HP, gain 70 gold', fx:{hp:-6,gold:70}},{label:'Keep it gentle: heal 10', fx:{hp:10}}] },
  { id:'rain', title:'Monsoon Leak', body:'Rain drips through the roof onto the rice sacks.',
    choices:[{label:'Move sacks all night: lose 8 HP, gain a relic', fx:{hp:-8,relic:1}},{label:'Let it drip: lose 40 gold', fx:{gold:-40}}] },
  { id:'tempeh', title:'The Tempeh Is Alive', body:'It pulses, warm and perfect. A buyer offers a fortune; your gut says eat it.',
    choices:[{label:'Sell it: gain 90 gold', fx:{gold:90}},{label:'Eat it: +8 Max HP', fx:{maxHp:8}}] },
];
function makeEvent(run) { return run.rng.pick(EVENTS); }
export function eventChoice(run, idx) {
  const fx = run.event.choices[idx].fx;
  if (fx.hp) run.hp = Math.max(1, Math.min(run.maxHp, run.hp + fx.hp));
  if (fx.gold) run.gold = Math.max(0, run.gold + fx.gold);
  if (fx.maxHp) { run.maxHp += fx.maxHp; run.hp += fx.maxHp; }
  if (fx.relic) gainRelic(run);
  run.event = null; run.screen = 'map';
}

// Greedy bot: proves a full run is playable and roughly balanced, headlessly.
export function simulateRun(seed) {
  const run = newRun(seed);
  run.screen = 'map';
  let guard = 0;
  while (!['victory', 'defeat'].includes(run.screen) && guard++ < 4000) {
    if (run.screen === 'map') {
      const opts = availableNodes(run);
      const want = run.hp < 30 ? opts.find(n => n.type === 'rest') || opts.find(n => n.type === 'shop') : null;
      enterNode(run, want || opts.find(n => n.type !== 'elite') || opts[0]);
    } else if (run.screen === 'combat') {
      const c = run.combat;
      let acted = true;
      while (acted && run.screen === 'combat') {
        acted = false;
        const order = c.hand.map((card, i) => i).sort((a, b) =>
          (c.hand[b].age === 1) - (c.hand[a].age === 1) || cardById[c.hand[b].id].cost - cardById[c.hand[a].id].cost);
        for (const i of order) if (canPlay(run, i)) { playCard(run, i, 0); acted = true; break; }
      }
      if (run.screen === 'combat') {
        const spoiled = c.hand.findIndex(card => card.age >= 2);
        if (spoiled >= 0) compost(run, spoiled);
        endTurn(run);
      }
    } else if (run.screen === 'reward') chooseReward(run, run.reward.cards[0].id);
    else if (run.screen === 'shop') { shopBuy(run, 'heal'); shopBuy(run, 'card', 0); run.screen = 'map'; }
    else if (run.screen === 'rest') restChoice(run, run.hp < run.maxHp * 0.6 ? 'heal' : 'upgrade');
    else if (run.screen === 'event') eventChoice(run, 0);
    else break;
  }
  return { seed, result: run.screen, floor: run.floor, hp: run.hp, deck: run.deck.length,
    relics: run.relics.length, stats: run.stats, guard };
}
export { CARDS, cardById, RELICS, relicById, ENEMIES };
