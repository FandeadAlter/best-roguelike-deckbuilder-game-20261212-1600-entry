// 14 pantry pests. Each cycles a readable intent pattern; some spoil your hand or steal gold.
const E = (id, name, hp, hue, shape, tier, moves) => ({ id, name, hp, hue, shape, tier, moves });
const A = (n) => ({ kind: 'attack', n });
const D = (n) => ({ kind: 'defend', n });
const B = (n) => ({ kind: 'buff', n });
const W = (n) => ({ kind: 'weaken', n });
const S = () => ({ kind: 'spoil', n: 1 });
const G = (n) => ({ kind: 'steal', n });
const H = (n) => ({ kind: 'heal', n });

export const ENEMIES = [
  E('moth','Pantry Moth',26,270,'moth','normal',[A(6),S(),A(8)]),
  E('weevil','Rice Weevil',22,40,'beetle','normal',[A(5),A(5),D(6)]),
  E('ant','Sugar Ant Swarm',30,10,'ant','normal',[A(4),G(8),A(7)]),
  E('rat','Alley Rat',38,220,'rat','normal',[A(9),W(1),A(11)]),
  E('mold','Mold Bloom',34,130,'mold','normal',[S(),A(7),H(6)]),
  E('gecko','Bold Gecko',28,150,'gecko','normal',[A(7),A(7),B(2)]),
  E('cockroach','Armored Roach',46,25,'roach','normal',[D(10),A(10),A(12)]),
  E('fruitfly','Fruit-Fly Court',24,320,'fly','normal',[S(),A(6),S(),A(9)]),
  E('cat','Neighbour Cat',52,200,'cat','normal',[A(12),A(6),W(2),A(14)]),
  E('termite','Termite Column',44,35,'termite','normal',[A(8),D(8),A(13)]),
  E('fridge','Fridge Golem',78,195,'golem','elite',[A(14),S(),D(14),A(18)]),
  E('sack','Haunted Rice Sack',84,55,'sack','elite',[B(3),A(13),A(13),S()]),
  E('queen','Ant Queen of Sugar',92,350,'queen','elite',[G(15),A(15),H(10),A(19)]),
  E('leftovers','THE FORGOTTEN LEFTOVERS',150,275,'boss','boss',[A(16),S(),A(20),W(2),A(24),H(12)]),
];
export const enemyById = Object.fromEntries(ENEMIES.map(e => [e.id, e]));

export const RELICS = [
  { id:'basket', name:'Woven Basket', glyph:'🧺', text:'Start each combat with 8 Block.', hook:'startBlock', n:8 },
  { id:'thermos', name:'Coffee Thermos', glyph:'♨', text:'+1 Energy on turn 1 of each combat.', hook:'firstEnergy', n:1 },
  { id:'knife', name:'Dawn Knife', glyph:'➶', text:'Start each combat with 1 Strength.', hook:'startStr', n:1 },
  { id:'icebox', name:'Ice Box', glyph:'❄', text:'Your first card each combat never ages.', hook:'icebox', n:1 },
  { id:'compostbin', name:'Compost Bin', glyph:'♻', text:'Composting also heals 3.', hook:'compostHeal', n:3 },
  { id:'goldscale', name:'Gold Scale', glyph:'⚖', text:'Gain 40% more gold.', hook:'goldMul', n:1.4 },
  { id:'apron', name:'Grandma Apron', glyph:'❧', text:'+12 Max HP. Heal 12 now.', hook:'maxHp', n:12 },
  { id:'charm', name:'Ripe Charm', glyph:'✪', text:'RIPE cards gain +3 more damage/block.', hook:'ripeBonus', n:3 },
  { id:'sackcloth', name:'Extra Sack', glyph:'⬣', text:'Draw 1 extra card each turn.', hook:'draw', n:1 },
  { id:'salt', name:'Sea Salt Jar', glyph:'◆', text:'Enemies start with 2 Spice.', hook:'startSpice', n:2 },
  { id:'lantern', name:'Market Lantern', glyph:'☀', text:'Heal 4 after every combat.', hook:'postHeal', n:4 },
  { id:'seed', name:'Heirloom Seed', glyph:'✿', text:'Composting grants +1 extra Energy.', hook:'compostEnergy', n:1 },
];
export const relicById = Object.fromEntries(RELICS.map(r => [r.id, r]));
