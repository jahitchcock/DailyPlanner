/* Node tests for js/adventure-gen.js. Run: node tests/adventure-gen.test.js */
'use strict';
var assert = require('assert');
var path = require('path');
var fs = require('fs');
var AG = require('../js/adventure-gen.js');

var failures = 0;
function test(name, fn) {
  try { fn(); console.log('ok   ' + name); }
  catch (e) { failures++; console.log('FAIL ' + name + '\n     ' + (e && e.stack || e)); }
}

test('codes round-trip every setting', function () {
  [1, 2, 3].forEach(function (tier) {
    ['story', 'normal', 'hard'].forEach(function (diff) {
      [1, 3, 4, 5].forEach(function (chain) {
        var code = AG.encode(123456, tier, diff, chain);
        assert.match(code, /^[2-9A-HJKMNP-Z]{3}-[2-9A-HJKMNP-Z]{3}$/);
        var p = AG.parseCode(code);
        assert.deepStrictEqual([p.seed, p.tier, p.difficulty, p.chain], [123456, tier, diff, chain]);
      });
    });
  });
});

test('parseCode is forgiving about case and dashes, strict about letters', function () {
  var code = AG.encode(42, 2, 'hard', 3);
  assert.strictEqual(AG.parseCode(code.toLowerCase().replace('-', '')).code, code);
  assert.strictEqual(AG.parseCode('ABC-DE'), null);
  assert.strictEqual(AG.parseCode('ABC-DE0'), null);   // 0 is not in the alphabet
  assert.strictEqual(AG.parseCode('ZZZ-ZZZ'), null);   // beyond the last valid seed
});

test('newCode keeps the chosen settings', function () {
  var p = AG.parseCode(AG.newCode(3, 'story', 5));
  assert.deepStrictEqual([p.tier, p.difficulty, p.chain], [3, 'story', 5]);
});

test('rng is deterministic per seed', function () {
  var a = AG.rng(99), b = AG.rng(99), c = AG.rng(100);
  var sa = [a.int(1000), a.int(1000), a.int(1000)];
  assert.deepStrictEqual(sa, [b.int(1000), b.int(1000), b.int(1000)]);
  assert.notDeepStrictEqual(sa, [c.int(1000), c.int(1000), c.int(1000)]);
});

test('expand fills context, grammar, nested slots and capitals', function () {
  var g = { greet: ['hello {who}'] };
  var out = AG.expand('{^greet}, {patron.name}!', { who: 'there', patron: { name: 'Wenna' } }, g, AG.rng(1));
  assert.strictEqual(out, 'Hello there, Wenna!');
});

test('expand picks a / an to suit the word that follows', function () {
  var r = AG.rng(1);
  assert.strictEqual(AG.expand('a {m1} and a {m2}.', { m1: 'Ice Mephit', m2: 'Skeleton' }, {}, r), 'an Ice Mephit and a Skeleton.');
  assert.strictEqual(AG.expand('A {t}, guarded.', { t: 'alarm bell' }, {}, r), 'An alarm bell, guarded.');
  assert.strictEqual(AG.expand('a {t}', { t: 'unicorn' }, {}, r), 'a unicorn');
  assert.strictEqual(AG.expand('Type a\u00b7{t}', { t: 'orc' }, {}, r), 'Type a\u00b7orc');
});

test('expand leaves unknown slots visible', function () {
  assert.strictEqual(AG.expand('a {nope} b', {}, {}, AG.rng(1)), 'a {nope} b');
});

test('clean drops malformed entries and validate reports unknown slots', function () {
  var c = AG.clean({
    themes: [{ id: 't', tags: ['x'], name: 'T', places: ['the Pit'], lairs: ['the Hole'], flavor: ['Dark.'] }, { id: 'bad' }],
    monsters: [{ id: 'm', tags: ['x'], bands: [{ name: 'A' }, { name: 'B' }, { name: 'C' }], abilities: [] }, { id: 'm2', bands: [] }],
    bosses: [{ id: 'b', tags: ['x'], names: ['Vex'], titles: ['the Bad'], r: 1, m: 1, abilities: [{ t: 'bites' }] }],
    objectives: [], hazards: [], rooms: [], npcs: { patrons: [], names: [], traits: [] },
    text: { hook: ['{mystery}'] }, scaling: {}
  });
  assert.strictEqual(c.themes.length, 1);
  assert.strictEqual(c.monsters.length, 1);
  var problems = AG.validate(c);
  assert.ok(problems.some(function (p) { return /\{mystery\}/.test(p); }), problems.join('\n'));
});

function loadContent() {
  var dir = path.join(__dirname, '..', 'data', 'adventures'), c = {};
  ['themes', 'monsters', 'bosses', 'objectives', 'hazards', 'rooms', 'npcs', 'text', 'scaling'].forEach(function (f) {
    c[f] = JSON.parse(fs.readFileSync(path.join(dir, f + '.json'), 'utf8'));
  });
  return AG.clean(c);
}
var CONTENT = loadContent();

test('shipped content validates cleanly', function () {
  var problems = AG.validate(CONTENT);
  assert.deepStrictEqual(problems, []);
});

function allStrings(x, out) {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) x.forEach(function (y) { allStrings(y, out); });
  else if (x && typeof x === 'object') Object.keys(x).forEach(function (k) { allStrings(x[k], out); });
  return out;
}
function questsOf(r) { return r.chain ? r.quests : [r]; }

test('same code, same quest', function () {
  var code = AG.encode(777, 2, 'normal', 1);
  assert.deepStrictEqual(AG.generate(code, CONTENT), AG.generate(code, CONTENT));
});

test('quest has the shape pocket-dungeon.js expects', function () {
  var q = AG.generate(AG.encode(5, 1, 'normal', 1), CONTENT);
  ['id', 'code', 'name', 'intro', 'preview'].forEach(function (k) { assert.strictEqual(typeof q[k], 'string', k); });
  assert.strictEqual(q.native, true); assert.strictEqual(q.generated, true); assert.strictEqual(q.tier, 1);
  assert.strictEqual(q.m.length, 4);
  q.m.forEach(function (row) { assert.ok(row.length === 7 || row.length === 8); });
  assert.deepStrictEqual(q.dungen, []); assert.deepStrictEqual(q.treasure, []);
  assert.ok(q.pois.some(function (p) { return p[0] === '30'; }));
});

test('10,000 codes: no holes, legal rooms, stats inside the guard rails', function () {
  var L = CONTENT.scaling.limits;
  for (var i = 0; i < 10000; i++) {
    var tier = 1 + (i % 3), diff = AG.DIFFS[Math.floor(i / 3) % 3], chain = AG.CHAINS[Math.floor(i / 9) % 4];
    var r = AG.generate(AG.encode(i * 7919 % 24000000, tier, diff, chain), CONTENT);
    questsOf(r).forEach(function (q) {
      allStrings(q, []).forEach(function (s) {
        assert.ok(s.length > 0, 'empty string in ' + q.code);
        assert.ok(!/\{[^}]*\}|\bundefined\b|\bNaN\b|\bnull\b/.test(s), 'bad text in ' + q.code + ': ' + s);
      });
      var rooms = q.pois.map(function (p) { return +p[0]; });
      rooms.forEach(function (n) { assert.ok(n >= 1 && n <= 30, q.code + ' room ' + n); });
      assert.strictEqual(new Set(rooms).size, rooms.length, q.code + ' duplicate room');
      assert.ok(q.pois.some(function (p) { return +p[0] < 20 && /rest|recover/i.test(p[2]); }), q.code + ' needs a rest room before 20');
      q.m.forEach(function (row) {
        assert.ok(row[1] >= L.def[0] && row[1] <= L.def[1], q.code + ' def ' + row[1]);
        assert.ok(row[2] >= L.hp[0] && row[2] <= L.hp[1], q.code + ' hp ' + row[2]);
      });
    });
  }
});

test('difficulty ordering: hard >= normal >= story on average', function () {
  [1, 2, 3].forEach(function (tier) {
    var avg = {};
    AG.DIFFS.forEach(function (d) {
      var sum = 0, n = 0;
      for (var s = 0; s < 300; s++) {
        AG.generate(AG.encode(s, tier, d, 1), CONTENT).m.forEach(function (row) { sum += row[1] + row[2]; n++; });
      }
      avg[d] = sum / n;
    });
    assert.ok(avg.hard >= avg.normal && avg.normal >= avg.story, JSON.stringify(avg));
  });
});

test('chains: right length, rising tier capped at 3, villain is the last boss', function () {
  var r = AG.generate(AG.encode(31337, 1, 'normal', 5), CONTENT);
  assert.strictEqual(r.chain, true);
  assert.deepStrictEqual(r.quests.map(function (q) { return q.tier; }), [1, 1, 2, 2, 3]);
  var last = r.quests[4];
  assert.ok(last.m[3][0].indexOf(r.villain) === 0, last.m[3][0] + ' vs ' + r.villain);
  r.quests.slice(0, 4).forEach(function (q) { assert.ok(q.intro.indexOf(r.patron) !== -1 || q.setup.join(' ').indexOf(r.patron) !== -1); });
});

test('chains: no lieutenant shares the villain\'s name', function () {
  for (var s = 0; s < 1500; s++) {
    var r = AG.generate(AG.encode(s * 7919, 1, 'normal', 5), CONTENT);
    r.quests.slice(0, -1).forEach(function (q) {
      assert.ok(q.m[3][0].indexOf(r.villain) !== 0, 'seed ' + s * 7919 + ': ' + q.m[3][0]);
      assert.ok(q.name.indexOf(r.villain) === -1, 'seed ' + s * 7919 + ': ' + q.name);
    });
  }
});

test('content meets the spec targets', function () {
  var t = CONTENT.text, frags = 0;
  Object.keys(t).forEach(function (k) { frags += t[k].length; });
  CONTENT.themes.forEach(function (th) { frags += th.flavor.length; });
  var got = { themes: CONTENT.themes.length, monsters: CONTENT.monsters.length, bosses: CONTENT.bosses.length,
    objectives: CONTENT.objectives.length, hazards: CONTENT.hazards.length, rooms: CONTENT.rooms.length,
    patrons: CONTENT.npcs.patrons.length * CONTENT.npcs.names.length >= 40 ? 40 : CONTENT.npcs.patrons.length, fragments: frags };
  var want = { themes: 12, monsters: 16, bosses: 14, objectives: 8, hazards: 12, rooms: 20, patrons: 40, fragments: 150 };
  Object.keys(want).forEach(function (k) { assert.ok(got[k] >= want[k], k + ': ' + got[k] + ' < ' + want[k]); });
});

test('content style rules', function () {
  var T = CONTENT.text;
  CONTENT.bosses.forEach(function (b) {
    b.names.forEach(function (n) { assert.ok(/^[A-Z]/.test(n), 'boss name must start with a capital (reads after a title): ' + n); });
  });
  T.motive.forEach(function (s) { assert.ok(s.indexOf('{patron.full}') !== -1, 'motive must name the patron: ' + s); });
  ['title', 'hook', 'motive', 'offer', 'twist'].forEach(function (k) {
    T[k].forEach(function (s) { assert.ok(s.indexOf('{villain') === -1, k + ' may not use the villain: ' + s); });
  });
  CONTENT.rooms.filter(function (x) { return x.kind === 'rest'; }).forEach(function (x) {
    assert.ok(/rest|recover/i.test(x.text), 'rest room must say rest/recover: ' + x.id);
  });
  ['rest', 'ambush', 'test', 'lore', 'loot', 'shrine'].forEach(function (k) {
    assert.ok(CONTENT.rooms.some(function (x) { return x.kind === k && !x.tags; }), 'need an untagged ' + k + ' room');
  });
  CONTENT.themes.forEach(function (th) { th.flavor.forEach(function (s) { assert.ok(s.indexOf('{') === -1, 'flavor is not expanded: ' + s); }); });
});

test('variety: 1,000 quests give at least 950 distinct title + intro pairs', function () {
  var seen = new Set();
  for (var s = 0; s < 1000; s++) {
    var q = AG.generate(AG.encode(s * 104729 % 24000000, 1 + s % 3, AG.DIFFS[s % 3], 1), CONTENT);
    seen.add(q.name + '|' + q.intro);
  }
  assert.ok(seen.size >= 950, 'only ' + seen.size + ' distinct');
});

module.exports = { test: test, AG: AG, assert: assert, fs: fs, path: path };
process.on('exit', function () { if (failures) { console.log(failures + ' failed'); process.exitCode = 1; } });
