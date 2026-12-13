// Input and screen routing. ?shot=combat|map|shop|boss stages deterministic screenshots.
import { newRun, enterNode, playCard, endTurn, compost, chooseReward, shopBuy, restChoice, eventChoice, startCombat } from './engine.js';
import { cardById } from './cards.js';
import { enemyById } from './enemies.js';
import { combatHtml, mapHtml, rewardHtml, shopHtml, simpleHtml, titleHtml } from './render.js';
import { seedFromUrl } from './rng.js';
import { blip } from './audio.js';

const stage = document.getElementById('stage');
let run = newRun(seedFromUrl());

function draw() {
  stage.innerHTML =
    run.screen === 'title' ? titleHtml(run) :
    run.screen === 'combat' ? combatHtml(run) :
    run.screen === 'map' ? mapHtml(run) :
    run.screen === 'reward' ? rewardHtml(run) :
    run.screen === 'shop' ? shopHtml(run) : simpleHtml(run);
  if (run.combat) run.combat.floaters = [];
}
const needsTarget = (def) => (def.fx.dmg || def.fx.vuln || def.fx.weak || def.fx.spice) && !def.fx.all;

function tryPlay(i, target) {
  const c = run.combat, card = c.hand[i];
  if (!card) return;
  const wasRipe = card.age === 1;
  if (playCard(run, i, target ?? c.target)) blip(wasRipe ? 'ripe' : 'play');
  draw();
}

stage.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const a = el.dataset.action, i = Number(el.dataset.i);
  const c = run.combat;
  if (a === 'start') { run.screen = 'map'; }
  else if (a === 'restart') { run = newRun(Math.floor(Math.random() * 1e9)); run.screen = 'map'; }
  else if (a === 'node') enterNode(run, run.map.nodes[i]);
  else if (a === 'card') {
    if (c.selected === i && !needsTarget(cardById[c.hand[i].id])) return tryPlay(i);
    c.selected = i;
  }
  else if (a === 'enemy') {
    c.target = i;
    if (c.selected >= 0) return tryPlay(c.selected, i);
  }
  else if (a === 'end') { endTurn(run); blip('end'); }
  else if (a === 'compost') { if (c.selected >= 0 && compost(run, c.selected)) { c.selected = -1; blip('gold'); } }
  else if (a === 'reward') { chooseReward(run, run.reward.cards[i].id); blip('gold'); }
  else if (a === 'skip') chooseReward(run, null);
  else if (a === 'shopcard') shopBuy(run, 'card', i);
  else if (a === 'shoprelic') shopBuy(run, 'relic');
  else if (a === 'shopheal') shopBuy(run, 'heal');
  else if (a === 'shopremove') shopBuy(run, 'remove');
  else if (a === 'leave') run.screen = 'map';
  else if (a === 'restheal') restChoice(run, 'heal');
  else if (a === 'restupgrade') restChoice(run, 'upgrade');
  else if (a === 'event') eventChoice(run, i);
  draw();
});

document.addEventListener('keydown', (ev) => {
  const c = run.combat;
  if (run.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) { run.screen = 'map'; return draw(); }
  if ((run.screen === 'victory' || run.screen === 'defeat') && ev.key.toLowerCase() === 'r') {
    run = newRun(Math.floor(Math.random() * 1e9)); run.screen = 'map'; return draw();
  }
  if (run.screen !== 'combat' || !c) return;
  const n = Number(ev.key);
  if (n >= 1 && n <= c.hand.length) c.selected = n - 1;
  else if (ev.key === 'Enter' || ev.key === ' ') { if (c.selected >= 0) return tryPlay(c.selected); }
  else if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
    const alive = c.enemies.map((e, i) => e.dead ? -1 : i).filter(i => i >= 0);
    const at = alive.indexOf(c.target);
    c.target = alive[(at + (ev.key === 'ArrowRight' ? 1 : alive.length - 1)) % alive.length];
  }
  else if (ev.key.toLowerCase() === 'e') { endTurn(run); blip('end'); }
  else if (ev.key.toLowerCase() === 'c') { if (c.selected >= 0 && compost(run, c.selected)) c.selected = -1; }
  else if (ev.key === 'Escape') c.selected = -1;
  else return;
  draw();
});

// ---- deterministic screenshot staging (real renders of the real game state) ----
function stageShot(kind) {
  run = newRun(20261213);
  run.gold = 143; run.relics = ['basket', 'charm', 'lantern'];
  run.deck.push(...['sambal', 'rendang', 'leaf', 'coffee', 'wok', 'egg'].map(id => ({ uid: 900 + id.length, id, up: id === 'wok', age: 0 })));
  const progressTo = (floor) => {
    let node = run.map.rows[0][0];
    for (let f = 0; f <= floor; f++) {
      node.done = true; run.nodeId = node.id; run.floor = node.floor;
      if (f < floor) node = run.map.nodes[node.next[0]];
    }
  };
  if (kind === 'map') { progressTo(6); run.hp = 51; run.screen = 'map'; }
  else if (kind === 'shop') {
    progressTo(8); run.hp = 47; run.screen = 'shop';
    run.shop = { cards: [{ id: 'durian', price: 150, sold: false }, { id: 'stove', price: 95, sold: false },
      { id: 'market', price: 150, sold: false }, { id: 'kompos', price: 95, sold: true }],
      relicPrice: 160, healPrice: 45, removePrice: 75, relicSold: false };
  } else {
    const boss = kind === 'boss';
    progressTo(boss ? 14 : 5);
    run.hp = boss ? 38 : 58;
    startCombat(run, boss ? 'boss' : 'combat');
    const c = run.combat;
    const mk = (id, hp, moveIdx, extra = {}) => ({ uid: id, def: enemyById[id], hp, maxHp: enemyById[id].hp,
      block: 0, str: 0, vuln: 0, weak: 0, spice: 0, moveIdx, ...extra });
    c.enemies = boss
      ? [mk('leftovers', 96, 2, { spice: 4, vuln: 2 })]               // intent: ATTACK 24
      : [mk('rat', 24, 0, { spice: 3 }),                               // intent: ATTACK 9+
         mk('mold', 19, 0, { vuln: 2 }),                               // intent: SPOIL HAND
         mk('cockroach', 38, 0, { block: 10 })];                       // intent: BLOCK
    c.hand = [
      { uid: 1, id: 'rendang', up: false, age: 1 },
      { uid: 2, id: 'chili', up: false, age: 0 },
      { uid: 3, id: 'mango', up: false, age: 2 },
      { uid: 4, id: 'tempeh', up: true, age: 1 },
      { uid: 5, id: 'sambal', up: false, age: 0 },
    ];
    c.drawPile = run.deck.slice(0, 7); c.discard = run.deck.slice(7, 11);
    c.energy = 2; c.block = 9; c.str = 1; c.turn = boss ? 6 : 3; c.selected = 0; c.target = 0;
    c.powers = [cardById.stove];
    run.log = boss
      ? ['The Forgotten Leftovers stir behind the fridge…', 'Turn 6. Ripe cards glow gold — play them before they rot.']
      : ['Mold Bloom breathes rot over your hand: everything ages!', 'Turn 3. Ripe cards glow gold — play them before they rot.'];
  }
  draw();
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot); else draw();
