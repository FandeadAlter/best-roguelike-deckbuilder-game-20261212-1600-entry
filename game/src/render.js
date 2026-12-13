// All drawing: DOM cards with freshness rims, inline-SVG cook and pests, route maps.
import { cardById } from './cards.js';
import { relicById } from './enemies.js';
import { FRESHNESS, intentOf, availableNodes } from './engine.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const NODE_ICON = { combat: '⚔', elite: '★', shop: '$', rest: '☾', event: '?', treasure: '◆', boss: '♛' };
const NODE_COLOR = { combat: '#c9552e', elite: '#a02c6e', shop: '#c98f1e', rest: '#2e7a9e', event: '#5c7a2e', treasure: '#d4af37', boss: '#6e1e8a' };

export function heroArt(size = 190) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200">
    <ellipse cx="100" cy="186" rx="62" ry="10" fill="rgba(0,0,0,.35)"/>
    <path d="M62 190 L72 108 Q100 92 128 108 L138 190 Z" fill="#2e6e5e"/>
    <path d="M76 190 L82 116 L118 116 L124 190 Z" fill="#f3dfae"/>
    <path d="M82 116 L118 116 L116 132 L84 132 Z" fill="#c9552e"/>
    <circle cx="100" cy="76" r="34" fill="#c98a5a"/>
    <path d="M64 68 Q100 30 136 68 L136 56 Q100 22 64 56 Z" fill="#7a3d8a"/>
    <rect x="62" y="62" width="76" height="12" rx="6" fill="#5c2a6e"/>
    <circle cx="87" cy="78" r="4" fill="#241408"/><circle cx="113" cy="78" r="4" fill="#241408"/>
    <path d="M88 94 Q100 103 112 94" stroke="#7a3d1e" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="74" cy="90" r="6" fill="#e89a7a" opacity=".7"/><circle cx="126" cy="90" r="6" fill="#e89a7a" opacity=".7"/>
    <path d="M70 122 Q38 132 30 104" stroke="#c98a5a" stroke-width="13" fill="none" stroke-linecap="round"/>
    <ellipse cx="28" cy="96" rx="24" ry="9" fill="#3a3f45"/><ellipse cx="28" cy="92" rx="20" ry="7" fill="#59616a"/>
    <path d="M130 122 Q162 112 168 84" stroke="#c98a5a" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M168 84 L186 46" stroke="#8a6535" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="189" cy="40" rx="10" ry="14" fill="#c0c8ce" transform="rotate(24 189 40)"/>
  </svg>`;
}

export function enemyArt(def, size = 168) {
  const h = def.hue, body = `hsl(${h} 45% 42%)`, dark = `hsl(${h} 50% 26%)`, light = `hsl(${h} 65% 66%)`;
  const wings = ['moth', 'fly', 'queen'].includes(def.shape)
    ? `<ellipse cx="42" cy="74" rx="38" ry="17" fill="${light}" opacity=".75" transform="rotate(-32 42 74)"/>
       <ellipse cx="158" cy="74" rx="38" ry="17" fill="${light}" opacity=".75" transform="rotate(32 158 74)"/>` : '';
  const ears = ['cat', 'rat', 'boss'].includes(def.shape)
    ? `<path d="M62 52 L52 14 L88 34 Z" fill="${dark}"/><path d="M138 52 L148 14 L112 34 Z" fill="${dark}"/>` : '';
  const horns = ['golem', 'boss', 'queen'].includes(def.shape)
    ? `<path d="M58 44 Q34 20 40 4 Q62 14 70 36 Z" fill="#e8dcc0"/><path d="M142 44 Q166 20 160 4 Q138 14 130 36 Z" fill="#e8dcc0"/>` : '';
  const legs = ['ant', 'roach', 'termite', 'beetle', 'gecko'].includes(def.shape)
    ? [52, 82, 118, 148].map(x => `<path d="M${x} 150 L${x - 14} 182" stroke="${dark}" stroke-width="8" stroke-linecap="round"/>`).join('') : '';
  const spots = def.shape === 'mold' || def.shape === 'boss'
    ? [[70, 80, 15], [126, 66, 11], [104, 122, 17], [62, 126, 9]].map(([x, y, r]) =>
      `<circle cx="${x}" cy="${y}" r="${r}" fill="hsl(130 45% 40%)" opacity=".8"/>`).join('') : '';
  const crown = def.shape === 'queen' || def.shape === 'boss'
    ? `<path d="M74 30 L84 8 L100 24 L116 8 L126 30 Z" fill="#ffd23c" stroke="#a87408" stroke-width="2"/>` : '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200">
    <ellipse cx="100" cy="186" rx="64" ry="10" fill="rgba(0,0,0,.35)"/>
    ${wings}${legs}${ears}${horns}
    <ellipse cx="100" cy="108" rx="58" ry="62" fill="${body}"/>
    <ellipse cx="100" cy="130" rx="38" ry="38" fill="${light}" opacity=".55"/>
    ${spots}${crown}
    <circle cx="80" cy="92" r="11" fill="#fff8e8"/><circle cx="120" cy="92" r="11" fill="#fff8e8"/>
    <circle cx="82" cy="95" r="5.5" fill="#1c0f04"/><circle cx="118" cy="95" r="5.5" fill="#1c0f04"/>
    <path d="M64 74 L92 84 M136 74 L108 84" stroke="${dark}" stroke-width="6" stroke-linecap="round"/>
    <path d="M78 128 Q100 142 122 128 L116 140 L106 131 L98 141 L89 131 L82 139 Z" fill="#fff3d0"/>
    <path d="M48 116 Q28 128 24 148 M152 116 Q172 128 176 148" stroke="${dark}" stroke-width="11" fill="none" stroke-linecap="round"/>
  </svg>`;
}

export function cardHtml(card, i = -1, opts = {}) {
  const def = cardById[card.id], age = Math.min(card.age || 0, 2);
  const scale = age === 1 ? ' ×1.5' : age === 2 ? ' ×½' : '';
  const pips = '●'.repeat(age + 1) + '○'.repeat(2 - age);
  return `<div class="card age${age} ${opts.selected ? 'selected' : ''} ${opts.unplayable ? 'unplayable' : ''}"
    ${i >= 0 ? `data-action="card" data-i="${i}"` : ''} title="${esc(def.name)}">
    <div class="cost">${def.cost}</div>${i >= 0 ? `<div class="key">${i + 1}</div>` : ''}
    <div class="cname">${esc(def.name)}${card.up ? '+' : ''}</div>
    <div class="art" style="background:linear-gradient(150deg,hsl(${def.hue} 72% 62%),hsl(${def.hue + 40} 65% 38%))">${def.glyph}</div>
    <div class="ctype">${def.type.toUpperCase()} · ${def.rarity.toUpperCase()}</div>
    <div class="ctext">${esc(def.text)}</div>
    <div class="fresh">${pips} ${FRESHNESS[age]}${scale}</div></div>`;
}

export function topbar(run) {
  const relics = run.relics.map(id => `<div class="relic" title="${id}">${relicGlyph(id)}</div>`).join('');
  return `<div id="topbar">
    <div class="logo">RIPE <em>or</em> <b>ROT</b></div>
    <div class="hpwrap"><div style="font-size:13px;font-weight:900">♥ ${run.hp}/${run.maxHp} HP</div>
      <div class="hpbar"><div class="hpfill" style="width:${Math.max(0, run.hp / run.maxHp * 100)}%"></div></div></div>
    <div class="pill">◉ ${run.gold} <small>gold</small></div>
    <div class="pill">▤ ${run.deck.length} <small>cards in deck</small></div>
    <div class="pill">Room ${Math.max(1, run.floor + 1)}<small>/15 · seed ${run.seed}</small></div>
    <div class="relics">${relics || '<span style="font-size:13px;color:#cbb98d">no relics yet</span>'}</div>
  </div>`;
}
const relicGlyph = (id) => relicById[id]?.glyph || '◆';

const intentHtml = (run, e) => {
  const m = intentOf(run, e);
  const label = { attack: `⚔ ATTACK ${m.n}`, defend: `🛡 BLOCK ${m.n}`, buff: `↑ STRENGTH +${m.n}`,
    weaken: `↓ WEAKEN YOU`, spoil: `☣ SPOIL YOUR HAND!`, steal: `◉ STEAL ${m.n} GOLD`, heal: `✚ HEAL ${m.n}` }[m.kind];
  return `<div class="intent ${m.kind}">${label}</div>`;
};

export function mapSvg(run, w, h, interactive) {
  const avail = new Set(availableNodes(run).map(n => n.id));
  const mx = interactive ? 40 : 16;
  const X = (n) => mx + n.x * (w - mx * 2), Y = (n) => h - 22 - n.floor * ((h - 48) / 14);
  let lines = '', nodes = '';
  for (const n of run.map.nodes) for (const t of n.next) {
    const m = run.map.nodes[t];
    const hot = run.nodeId === n.id && avail.has(t);
    lines += `<line x1="${X(n)}" y1="${Y(n)}" x2="${X(m)}" y2="${Y(m)}" stroke="${hot ? '#ffd23c' : 'rgba(245,233,208,.35)'}" stroke-width="${hot ? 3.5 : 2}" stroke-dasharray="5 5"/>`;
  }
  for (const n of run.map.nodes) {
    const isAvail = avail.has(n.id) && interactive, here = run.nodeId === n.id;
    const r = n.type === 'boss' ? (interactive ? 27 : 15) : (interactive ? 19 : 10.5);
    nodes += `<g class="node ${isAvail ? 'avail' : ''}" ${isAvail ? `data-action="node" data-i="${n.id}"` : ''} opacity="${n.done && !here ? .45 : 1}">
      ${here ? `<circle cx="${X(n)}" cy="${Y(n)}" r="${r + 7}" fill="none" stroke="#9fe870" stroke-width="3.5"/>` : ''}
      ${isAvail ? `<circle cx="${X(n)}" cy="${Y(n)}" r="${r + 6}" fill="none" stroke="#ffd23c" stroke-width="3" stroke-dasharray="4 4"/>` : ''}
      <circle cx="${X(n)}" cy="${Y(n)}" r="${r}" fill="${NODE_COLOR[n.type]}"/>
      <text x="${X(n)}" y="${Y(n) + 1}" fill="#fff8e8" style="font-size:${r * 1.05}px">${NODE_ICON[n.type]}</text>
      ${interactive && n.type === 'boss' ? `<text class="nlabel" x="${X(n)}" y="${Y(n) + 44}">THE FORGOTTEN LEFTOVERS</text>` : ''}
    </g>`;
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${lines}${nodes}</svg>`;
}

export function combatHtml(run) {
  const c = run.combat;
  const enemies = c.enemies.map((e, i) => `
    <div class="enemy ${e.dead ? 'dead' : ''} ${c.target === i ? 'targeted' : ''}" data-action="enemy" data-i="${i}">
      ${e.dead ? '<div class="intent defend">SWEPT OUT</div>' : intentHtml(run, e)}
      ${enemyArt(e.def, e.def.tier === 'boss' ? 222 : 150)}
      <div class="ename">${esc(e.def.name)}</div>
      <div class="ehp"><div class="ehpfill" style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></div>
        <span>${Math.max(0, e.hp)}/${e.maxHp}${e.block ? ` · 🛡${e.block}` : ''}</span></div>
      <div class="statusrow">
        ${e.spice ? `<span class="status bad">♨ Spice ${e.spice}</span>` : ''}
        ${e.vuln ? `<span class="status bad">Vulnerable ${e.vuln}</span>` : ''}
        ${e.weak ? `<span class="status">Weak ${e.weak}</span>` : ''}
        ${e.str ? `<span class="status bad">Str +${e.str}</span>` : ''}
      </div>
      ${c.floaters.filter(f => f.uid === e.uid).map(f => `<div class="floater">${f.text}</div>`).join('')}
    </div>`).join('');
  const orbs = Array.from({ length: Math.max(c.maxEnergy, c.energy) }, (_, i) =>
    `<div class="orb ${i < c.energy ? '' : 'spent'}">⚡</div>`).join('');
  const hand = c.hand.map((card, i) => cardHtml(card, i, {
    selected: c.selected === i, unplayable: cardById[card.id].cost > c.energy })).join('');
  const sel = c.selected >= 0 ? cardById[c.hand[c.selected].id] : null;
  return `${topbar(run)}
  <div class="lantern" style="left:330px;top:96px"></div><div class="lantern" style="left:760px;top:82px"></div>
  <div class="shelf" style="top:462px"></div>
  <div id="arena">
    <div id="hero">${heroArt(196)}<div class="name">YOU · the dawn cook</div>
      <div class="statusrow">
        ${c.block ? `<span class="status block">🛡 Block ${c.block}</span>` : ''}
        ${c.str ? `<span class="status">Strength +${c.str}</span>` : ''}
        ${c.weak ? `<span class="status bad">Weak ${c.weak}</span>` : ''}
        ${c.frozen ? `<span class="status block">❄ Hand frozen</span>` : ''}
        ${c.powers.map(p => `<span class="status">♜ ${esc(p.name)}</span>`).join('')}
      </div>
      ${c.floaters.filter(f => f.uid === 'hero').map(f => `<div class="floater hurt">${f.text}</div>`).join('')}
    </div>
    <div id="enemies">${enemies}</div>
  </div>
  <div id="minimap"><h3>ROUTE TO DAWN</h3><div class="sub">15 rooms · ♛ boss at top</div>${mapSvg(run, 176, 252, false)}</div>
  <div id="log">${run.log.slice(-3).map(l => `<div>${esc(l)}</div>`).join('')}</div>
  <div id="hint">${sel ? `Selected <b>${esc(sel.name)}</b> — click an enemy, or press Enter to play · C to compost`
    : 'Click a card, then an enemy · RIPE gold cards hit ×1.5 — SPOILED purple cards hit ×½ · keys 1-8, Enter, E end turn'}</div>
  <div id="handbar">
    <div id="energy"><div class="orbs">${orbs}</div><div class="elabel">ENERGY ${c.energy}/${c.maxEnergy}</div><div class="elabel" style="font-size:12px">TURN ${c.turn}</div></div>
    <div class="pile" id="drawpile">▤<br>DECK<br>${c.drawPile.length}</div>
    <div id="hand">${hand || '<p style="font-size:18px;padding-bottom:70px">Hand empty — end the turn to draw.</p>'}</div>
    <div class="pile discard" id="discardpile">▦<br>DISCARD<br>${c.discard.length}</div>
    <div id="sidebtns">
      <button class="bigbtn compost" data-action="compost" ${c.compostUsed ? 'disabled' : ''}>♻ COMPOST<br><small>selected → +1 ⚡</small></button>
      <button class="bigbtn" data-action="end">END TURN ▸</button>
    </div>
  </div>`;
}

export function mapHtml(run) {
  return `${topbar(run)}<div class="panel" style="justify-content:flex-start;padding-top:8px;gap:6px">
    <h2>Choose the next room — dawn is 15 rooms away</h2>
    <div style="background:rgba(9,28,32,.82);border:2px solid #c98f3d;border-radius:18px;padding:4px 10px">${mapSvg(run, 1020, 486, true)}</div>
    <div class="legend"><span>⚔ fight</span><span>★ elite (relic)</span><span>$ shop</span><span>☾ rest</span>
      <span>? event</span><span>◆ treasure</span><span>♛ boss</span><span style="color:#ffd977">gold ring = you can go there</span></div>
  </div>`;
}

export function rewardHtml(run) {
  const r = run.reward;
  return `${topbar(run)}<div class="panel">
    <h2>Room swept clean! +${r.gold} gold</h2>
    ${r.relic ? `<p>Elite relic: <b>${r.relic.glyph} ${esc(r.relic.name)}</b> — ${esc(r.relic.text)}</p>` : ''}
    <p>Take one ingredient for your deck (${run.deck.length} cards). Remember: it will ripen, then rot.</p>
    <div class="row">${r.cards.map((c, i) => `<div data-action="reward" data-i="${i}" style="cursor:pointer">${cardHtml({ id: c.id, age: 0 })}</div>`).join('')}</div>
    <button class="bigbtn" data-action="skip">Skip — keep the deck lean</button></div>`;
}

export function shopHtml(run) {
  const s = run.shop;
  return `${topbar(run)}<div class="lantern" style="left:150px;top:120px"></div><div class="lantern" style="right:150px;top:120px"></div>
  <div class="shelf" style="bottom:118px"></div>
  <div class="panel" style="gap:10px">
    <h2>Night Market — spend before it spoils</h2>
    <p style="font-size:15.5px">Deck: ${run.deck.length} cards · a lean deck draws its RIPE cards on time</p>
    <div class="row">${s.cards.map((c, i) => `<div>
      <div data-action="shopcard" data-i="${i}" style="cursor:pointer;opacity:${c.sold ? .3 : 1}">${cardHtml({ id: c.id, age: 0 })}</div>
      <div class="price">${c.sold ? 'SOLD' : `◉ ${c.price}`}</div></div>`).join('')}
      <div style="display:flex;flex-direction:column;gap:10px">
        <button class="choice" data-action="shoprelic" ${s.relicSold ? 'disabled' : ''}>◆ Mystery relic<br><span class="price">◉ ${s.relicPrice}</span></button>
        <button class="choice" data-action="shopheal">✚ Hot soup: heal 25<br><span class="price">◉ ${s.healPrice}</span></button>
        <button class="choice" data-action="shopremove">✂ Thin the deck: remove a card<br><span class="price">◉ ${s.removePrice}</span></button>
      </div></div>
    <button class="bigbtn" data-action="leave">Leave the market ▸</button></div>`;
}

export function simpleHtml(run) {
  if (run.screen === 'rest') return `${topbar(run)}<div class="panel">
    <h2>☾ A quiet corner behind the stalls</h2><p>The pests are asleep. The ingredients, briefly, are not rotting.</p>
    <div class="row"><button class="choice" data-action="restheal">✚ Sleep<br>Heal ${Math.round(run.maxHp * .35)} HP</button>
    <button class="choice" data-action="restupgrade">⬆ Sharpen &amp; season<br>Upgrade a random card (+3)</button></div></div>`;
  if (run.screen === 'event') return `${topbar(run)}<div class="panel">
    <h2>${esc(run.event.title)}</h2><p>${esc(run.event.body)}</p>
    <div class="row">${run.event.choices.map((c, i) =>
      `<button class="choice" data-action="event" data-i="${i}">${esc(c.label)}</button>`).join('')}</div></div>`;
  const win = run.screen === 'victory';
  return `${topbar(run)}<div class="panel">
    <h1>${win ? '☀ DAWN SERVED!' : '☣ THE PANTRY WINS'}</h1>
    <p>${win ? 'The Forgotten Leftovers are compost. The warung opens, fragrant and on time.'
             : 'Mold on the rice, moths in the flour. Tomorrow, you cook again.'}</p>
    <div class="stats">
      <div class="stat"><b>${run.floor + 1}/15</b><span>ROOMS</span></div>
      <div class="stat"><b>${run.stats.kills}</b><span>PESTS SWEPT</span></div>
      <div class="stat"><b>${run.stats.ripe}</b><span>RIPE PLAYS ★</span></div>
      <div class="stat"><b>${run.stats.composted}</b><span>COMPOSTED ♻</span></div>
      <div class="stat"><b>${run.deck.length}</b><span>DECK SIZE</span></div>
    </div>
    <button class="bigbtn" data-action="restart">↻ Cook again (new seed)</button></div>`;
}

export function titleHtml(run) {
  const demo = (id, age, cap) => `<div>${cardHtml({ id, age })}<div class="cap">${cap}</div></div>`;
  return `<div class="lantern" style="left:180px;top:110px"></div><div class="lantern" style="right:180px;top:110px"></div>
  <div class="panel" style="inset:0;gap:10px">
    <div style="font-size:19px;letter-spacing:4px;color:#9fe870;font-weight:900">A ROGUELIKE DECKBUILDER ABOUT TIMING</div>
    <h1 style="font-size:82px">RIPE <em style="color:#9fe870">or</em> <span style="color:#c99aff">ROT</span></h1>
    <p>Your hand is a pantry shelf — cards are <b>kept</b> between turns, and everything ages.
       Play fresh, wait one turn for <b style="color:#ffd23c">RIPE ×1.5</b>, or watch it
       <b style="color:#c99aff">SPOIL to ×½</b> and clog your hand. Compost the rot for energy.
       Cross 15 rooms of moths, rats and mold before dawn.</p>
    <div class="freshdemo">
      ${demo('chili', 0, 'FRESH — normal')}
      <div style="font-size:34px;padding-bottom:80px">▸ 1 turn ▸</div>
      ${demo('rendang', 1, 'RIPE ★ — ×1.5, play now!')}
      <div style="font-size:34px;padding-bottom:80px">▸ 1 turn ▸</div>
      ${demo('mango', 2, 'SPOILED — ×½, compost it')}
    </div>
    <button class="bigbtn" data-action="start" style="font-size:23px;padding:14px 42px">☀ Start the run — seed ${run.seed}</button>
    <p style="font-size:15px">36 cards · 14 pests · 12 relics · 15-room branching map · mouse + keys 1-8 / Enter / E / C</p>
  </div>`;
}
