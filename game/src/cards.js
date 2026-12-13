// 36 ingredient cards. Freshness scales every number: FRESH x1, RIPE x1.5, SPOILED x0.5.
// fx keys: dmg hits all block draw energy heal vuln weak spice str gold freeze exhaust
// power keys (per-turn, while in play): pSpice pBlock pDraw pStr
const C = (id, name, cost, type, rarity, hue, glyph, text, fx) =>
  ({ id, name, cost, type, rarity, hue, glyph, text, fx });

export const CARDS = [
  C('chili','Bird Chili',1,'Attack','common',4,'🌶','Deal 7. Apply 2 Spice.',{dmg:7,spice:2}),
  C('tempeh','Tempeh Slab',1,'Skill','common',38,'▦','Gain 9 Block. Tempeh loves to ferment.',{block:9}),
  C('rice','Steamed Rice',1,'Skill','common',45,'◍','Gain 7 Block. Draw 1.',{block:7,draw:1}),
  C('lime','Kaffir Lime',0,'Attack','common',95,'◐','Deal 4. Apply 1 Weak.',{dmg:4,weak:1}),
  C('ginger','Ginger Kick',1,'Attack','common',30,'✦','Deal 9.',{dmg:9}),
  C('leaf','Banana Leaf',1,'Skill','common',130,'❧','Gain 6 Block. Freeze your hand: nothing ages this turn.',{block:6,freeze:1}),
  C('sugar','Palm Sugar',0,'Skill','common',28,'◆','Gain 1 Energy. Heal 2.',{energy:1,heal:2}),
  C('tamarind','Tamarind Sour',1,'Attack','common',20,'◑','Deal 6. Apply 2 Vulnerable.',{dmg:6,vuln:2}),
  C('shallot','Shallot Tears',1,'Skill','common',300,'◎','Apply 2 Weak to ALL. Draw 1.',{all:1,weak:2,draw:1}),
  C('coconut','Coconut Drop',2,'Attack','common',35,'●','Deal 16.',{dmg:16}),
  C('coffee','Robusta Shot',1,'Skill','uncommon',24,'☕','Gain 2 Energy. Exhaust.',{energy:2,exhaust:1}),
  C('sambal','Sambal Splash',1,'Attack','uncommon',0,'♨','Deal 5 to ALL. Apply 3 Spice to ALL.',{dmg:5,all:1,spice:3}),
  C('kerupuk','Kerupuk Shield',1,'Skill','uncommon',42,'⬡','Gain 12 Block. Exhaust.',{block:12,exhaust:1}),
  C('rendang','Slow Rendang',2,'Attack','uncommon',18,'⬢','Deal 11 twice. Best when RIPE.',{dmg:11,hits:2}),
  C('turmeric','Turmeric Stain',1,'Skill','uncommon',48,'✿','Apply 3 Vulnerable. Draw 1.',{vuln:3,draw:1}),
  C('lemongrass','Lemongrass Whip',1,'Attack','uncommon',110,'╱','Deal 6 three times.',{dmg:6,hits:3}),
  C('egg','Salted Egg',1,'Skill','uncommon',200,'◒','Heal 8. Gain 5 Block.',{heal:8,block:5}),
  C('peanut','Peanut Sauce',1,'Skill','uncommon',32,'⬣','Gain 2 Strength.',{str:2}),
  C('mango','Mango Ambush',1,'Attack','uncommon',46,'◗','Deal 8. Draw 1 if RIPE timing is right.',{dmg:8,draw:1}),
  C('ice','Shaved Ice',1,'Skill','uncommon',195,'❄','Gain 8 Block. Apply 1 Weak to ALL.',{block:8,all:1,weak:1}),
  C('stove','Sambal Stove',2,'Power','uncommon',8,'♜','POWER: at turn start, 2 Spice to ALL.',{pSpice:2}),
  C('roof','Leaf Roof',1,'Power','uncommon',140,'⌂','POWER: at turn start, gain 4 Block.',{pBlock:4}),
  C('drip','Coffee Drip',2,'Power','rare',26,'♟','POWER: at turn start, draw 1 extra.',{pDraw:1}),
  C('wok','Wok Toss',2,'Attack','rare',14,'◠','Deal 13 to ALL.',{dmg:13,all:1}),
  C('feast','Harvest Feast',3,'Skill','rare',52,'✪','Heal 14. Draw 3. Gain 10 Block. Exhaust.',{heal:14,draw:3,block:10,exhaust:1}),
  C('durian','Durian Bomb',3,'Attack','rare',80,'✹','Deal 26. Apply 2 Weak to ALL. Exhaust.',{dmg:26,all:1,weak:2,exhaust:1}),
  C('market','Dawn Market',2,'Skill','rare',210,'☀','Draw 4. Gain 1 Energy. Exhaust.',{draw:4,energy:1,exhaust:1}),
  C('ferment','Perfect Ferment',1,'Skill','rare',160,'⚗','Freeze hand. Gain 3 Strength. Exhaust.',{freeze:1,str:3,exhaust:1}),
  C('jackfruit','Jackfruit Maul',2,'Attack','rare',70,'⬟','Deal 20. Gain 8 Block.',{dmg:20,block:8}),
  C('clove','Clove Numb',0,'Skill','uncommon',280,'✚','Apply 2 Weak. Gain 4 Block.',{weak:2,block:4}),
  C('bamboo','Bamboo Skewer',1,'Attack','common',90,'➶','Deal 5. If target has Spice, deal 5 more.',{dmg:5,bonusSpice:5}),
  C('claypot','Clay Pot Lid',2,'Skill','common',16,'◡','Gain 16 Block.',{block:16}),
  C('papaya','Papaya Tenderizer',1,'Attack','uncommon',26,'◖','Deal 7. Apply 2 Vulnerable to ALL.',{dmg:7,all:1,vuln:2}),
  C('honey','Forest Honey',1,'Skill','rare',44,'⬥','Heal 10. Gain 1 Energy. Exhaust.',{heal:10,energy:1,exhaust:1}),
  C('mortar','Stone Mortar',2,'Power','rare',260,'♞','POWER: at turn start, gain 1 Strength.',{pStr:1}),
  C('kompos','Compost King',1,'Skill','uncommon',100,'♻','Gain 2 Energy. Draw 2. Exhaust. Rot, redeemed.',{energy:2,draw:2,exhaust:1}),
];
export const cardById = Object.fromEntries(CARDS.map(c => [c.id, c]));
export const STARTER_DECK = ['chili','chili','chili','ginger','tempeh','tempeh','rice','rice','lime','sugar'];
export const rewardPool = (rng, n = 3) => {
  const pool = CARDS.filter(c => !STARTER_DECK.includes(c.id));
  const out = [];
  while (out.length < n) {
    const r = rng.next();
    const tier = r < 0.55 ? 'common' : r < 0.88 ? 'uncommon' : 'rare';
    const cands = pool.filter(c => c.rarity === tier && !out.includes(c));
    if (cands.length) out.push(rng.pick(cands));
  }
  return out;
};
