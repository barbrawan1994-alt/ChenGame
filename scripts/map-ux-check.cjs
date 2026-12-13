const assert = require('assert');
const THREE = require('three');
const { load } = require('./helpers/project-harness.cjs');

const { createDailyChallenge, getAvailableDailyChallengeTypes, normalizeDailyChallenge, dailyReward, scoreDailyWin } = load('src/utils/dailyChallenge.js');
const { assessCoverage, dungeonAccess, regionGate, findFieldRoute, fieldDirection, fieldName } = load('src/utils/expedition.js');
const date = '2026-12-12';
const party = [
  { type: 'FIRE', secondaryType: 'WIND' },
  { type: 'FIRE', secondaryType: null },
  { type: 'WATER', secondaryType: null },
];

const available = getAvailableDailyChallengeTypes(party);
assert.deepStrictEqual(Array.from(available), ['FIRE', 'WIND', 'WATER']);
assert.strictEqual(getAvailableDailyChallengeTypes([]).length, 0);
assert.strictEqual(createDailyChallenge([], date), null);

const firstChallenge = createDailyChallenge(party, date, () => 0);
assert.strictEqual(firstChallenge.type, 'FIRE');
assert.strictEqual(firstChallenge.typeName, '火');
assert.strictEqual(firstChallenge.target, 3);
assert.strictEqual(firstChallenge.version, 2);

const legacyPlayable = normalizeDailyChallenge(party, { date, type: 'FIRE', wins: 2, target: 3 }, date);
assert.strictEqual(legacyPlayable.type, 'FIRE');
assert.strictEqual(legacyPlayable.wins, 2);
assert.strictEqual(legacyPlayable.version, 2);

const legacyImpossible = normalizeDailyChallenge(party, { date, type: 'SOUND', wins: 1, target: 5 }, date, () => 0.999);
assert.strictEqual(legacyImpossible.type, 'WATER');
assert.strictEqual(legacyImpossible.wins, 0);
assert.strictEqual(legacyImpossible.target, 5);

const stableChallenge = normalizeDailyChallenge([{ type: 'WATER' }], firstChallenge, date);
assert.strictEqual(stableChallenge.type, 'FIRE', 'A migrated daily task stays stable when the team changes.');

const completedLegacy = normalizeDailyChallenge([{ type: 'WATER' }], { date, type: 'SOUND', wins: 3, target: 3, completed: true }, date);
assert.strictEqual(completedLegacy.completed, true);
assert.strictEqual(completedLegacy.version, 2);

console.log('PASS daily challenge selects a unique type from the playable roster');
console.log('PASS legacy unavailable types migrate once without retaining misleading progress');
console.log('PASS current tasks stay stable across team changes and completed saves remain complete');

const battle = { isDouble: true, activeIdxs: [0, 1], playerCombatStates: [
  { type: 'WATER', currentHp: 1 }, { type: 'WIND', type2: 'FIRE', currentHp: 1 }, { type: 'FIRE', currentHp: 45 },
] };
const scored = scoreDailyWin(legacyPlayable, battle, date);
assert.equal(scored.wins, 3);
assert.equal(scored.completed, true);
assert.equal(scoreDailyWin(scored, battle, date), null);
assert.equal(scoreDailyWin(firstChallenge, battle, '2026-12-13'), null);
assert.equal(scoreDailyWin(firstChallenge, { ...battle, isPvP: true }, date), null);
assert.equal(scoreDailyWin(firstChallenge, { ...battle, type: 'contest_bug' }, date), null);
battle.playerCombatStates[1].currentHp = 0;
assert.equal(scoreDailyWin(firstChallenge, battle, date), null);
assert.equal(dailyReward(0), 3000);
assert.equal(dailyReward(99), 10000);
console.log('PASS active double survivors count once, excluded modes, reserves and expired tasks do not score');

const ready = { currentHp: 8, level: 50, moves: [{ t: 'FIRE', p: 60, pp: 1 }] };
const targets = [{ type: 'GRASS' }, { type: 'GRASS', type2: 'WATER' }];
const mod = (_, type) => type === 'GRASS' ? 2 : .5;
const coverage = assessCoverage([ready], targets, mod);
assert.equal(coverage.count, 1);
assert.equal(coverage.gaps[0], targets[1]);
assert.equal(coverage.lead, ready);
assert.equal(assessCoverage([{ ...ready, currentHp: 0 }, { ...ready, moves: [{ t:'FIRE', p: 60, pp: 0 }] }], targets, mod).count, 0);
const gate = now => dungeonAccess({ type: 'exp' }, [ready], 1, 0, { count: 3, lastTime: 2000 }, null, now);
assert.equal(gate(301999).remaining, '0:01');
assert.equal(gate(301999).ready, false);
assert.equal(gate(302000).ready, true);
assert.equal(dungeonAccess({type:'double'}, [ready, {...ready, currentHp:0}], 10, 0).ready, false);
const capital = season => regionGate({ isCapital:true, capitalFaction:'B' }, null, [], [],
  { faction:'A', season, capitalSiegeWins:[{target:'B',season:1}] });
assert.equal(capital(1), '');
assert.ok(capital(2));
assert.ok(regionGate({id:9}, null, [], [], null));
assert.equal(regionGate({id:9}, null, [], ['ECLIPSE_HQ_CLEARED'], null), '');
assert.ok(regionGate({id:99}, null, [], ['ECLIPSE_HQ_CLEARED'], null));
console.log('PASS coverage respects dual typing and move availability; dungeon and season gates match entry rules');

const start = { x:0, y:0 };
assert.equal(findFieldRoute([[2,18,8],[2,2,2]], start).length, 4);
assert.equal(findFieldRoute([[2,1,8],[2,1,2]], start), null);
assert.equal(findFieldRoute([[2,2,2,8],[8,2,2,2]], start).length, 1);
assert.equal(findFieldRoute([[2,8,99],[2,2,2]], start, {x:2,y:0}).length, 4);
assert.equal(findFieldRoute([[2]], start, start).length, 0);
console.log('PASS field directions bypass walls and forced events, stop on objectives and prefer the nearest center');

for (const id of [8,9,11,12,13,15,16,18,20,21,22,23,24,99]) {
  const grid = [[2,id,2],[2,2,2]];
  const path = findFieldRoute(grid,start,{x:2,y:0});
  assert.deepStrictEqual(Array.from(path,(cell,i) => fieldDirection(i ? path[i-1] : start,cell)), ['down','right','right','up']);
  const direct = findFieldRoute(grid,start,{x:1,y:0});
  assert.equal(direct.length,1);
  assert.equal(fieldDirection(start,direct[0]),'right');
}
assert.equal(fieldDirection(start,start),null);
assert.equal(fieldDirection(start,{x:5,y:6}),null);
assert.equal(findFieldRoute([[2,1]],start,{x:1,y:0}),null);
assert.equal(findFieldRoute([[2,2]],start,{x:2,y:0}),null);
assert.equal(fieldName([[17]],start),fieldName([[0]],start),'Hidden traps keep their ordinary terrain label');
assert.equal(fieldName([[9]],start,{...start,name:'story'}),'story');
console.log('PASS walking emits adjacent steps only, honors explicit destinations and avoids forced events in transit');

// All species can lead the party, even those with a custom 2D portrait.
const { modelKit, removeBatch } = load('src/field/models.js');
const { companion, rigCompanion } = load('src/field/companion.js');
const { POKEDEX } = load('src/data/pets.js');
const kit = modelKit();
const bounds = new THREE.Box3();
const silhouettes = new Set();
for (const pet of Object.values(POKEDEX)) {
  const model = kit.batch(add => companion(add, pet));
  bounds.setFromObject(model);
  assert.ok(!bounds.isEmpty() && bounds.min.y > -.15 && bounds.max.y < 4, `Invalid field bounds for ${pet.id}`);
  for (const mesh of model.children) {
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite), `Invalid geometry for ${pet.id}`);
    assert.ok(mesh.instanceColor.array.every(Number.isFinite), `Invalid color for ${pet.id}`);
  }
  silhouettes.add(model.children.map(mesh => `${mesh.geometry.type}:${mesh.count}`).join(','));
  removeBatch(model);
}
kit.dispose();
assert.ok(silhouettes.size >= 8, 'Companion silhouettes should vary across the roster');
console.log(`PASS ${Object.keys(POKEDEX).length} field companions have finite meshes, colors and valid bounds`);

const studio = modelKit(true);
for (const name of ['龙','花','鸟','狐','熊','蝶','兔','鹿','鱼','球','石']) {
  const pet = { name, id:1, type:'GRASS' };
  const model = studio.batch(add => companion(add,pet));
  const rig = rigCompanion(studio,pet);
  const count = root => {
    let pieces = 0;
    root.traverse(child => { if (child.isInstancedMesh) pieces += child.count; });
    return pieces;
  };
  assert.equal(count(rig.root),count(model),'Rigging preserves every part of the portrait');
  rig.pose(.245,0);
  assert.equal(rig.root.children.filter(node => node.scale.y < .1).length,2,'Both eyes close');
  rig.pose(1,1);
  assert.ok(rig.root.children.every(node => node.scale.y > .99),'Both eyes reopen');
  rig.root.updateMatrixWorld();
  rig.root.traverse(node => assert.ok(node.matrixWorld.elements.every(Number.isFinite)));
  if (name === '龙') assert.ok(rig.root.children.filter(node => node.rotation.y !== 0).length >= 3,'Wings and tail move');
  removeBatch(rig.root);
  removeBatch(model);
}
studio.dispose();
console.log('PASS all 11 studio silhouettes retain their parts, blink and pose with finite transforms');
