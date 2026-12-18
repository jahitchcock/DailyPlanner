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

module.exports = { test: test, AG: AG, assert: assert, fs: fs, path: path };
process.on('exit', function () { if (failures) { console.log(failures + ' failed'); process.exitCode = 1; } });
