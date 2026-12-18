/* Pocket Dungeon adventure generator — pure, no DOM.
   Browser: window.AdventureGen. Node (tests): module.exports.
   Content: data/adventures/*.json (see docs/superpowers/specs/2026-12-18-adventure-generator-design.md).
   A 6-character code (XXX-XXX) holds a seed plus tier, difficulty and chain length; the same
   code always builds the same quest from the same content. */
(function (root) {
  'use strict';

  // ---- codes ----
  var ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   // 31 symbols, no 0/O, 1/I/L
  var SPACE = Math.pow(31, 6);
  var DIFFS = ['story', 'normal', 'hard'];
  var CHAINS = [1, 3, 4, 5];
  var SETTINGS = 3 * DIFFS.length * CHAINS.length;     // 36
  var SEEDS = Math.floor(SPACE / SETTINGS);

  function encode(seed, tier, difficulty, chain) {
    var s = (tier - 1) * 12 + DIFFS.indexOf(difficulty) * 4 + CHAINS.indexOf(chain);
    var v = seed * SETTINGS + s, out = '';
    for (var i = 0; i < 6; i++) { out = ALPHABET.charAt(v % 31) + out; v = Math.floor(v / 31); }
    return out.slice(0, 3) + '-' + out.slice(3);
  }
  function parseCode(code) {
    var c = String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (c.length !== 6) return null;
    var v = 0;
    for (var i = 0; i < 6; i++) {
      var k = ALPHABET.indexOf(c.charAt(i));
      if (k < 0) return null;
      v = v * 31 + k;
    }
    var s = v % SETTINGS, seed = Math.floor(v / SETTINGS);
    if (seed >= SEEDS) return null;
    return { code: c.slice(0, 3) + '-' + c.slice(3), seed: seed, tier: Math.floor(s / 12) + 1,
             difficulty: DIFFS[Math.floor(s / 4) % 3], chain: CHAINS[s % 4] };
  }
  function newCode(tier, difficulty, chain, random) {
    return encode(Math.floor((random || Math.random)() * SEEDS), tier, difficulty, chain);
  }

  // ---- seeded PRNG (mulberry32) ----
  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rng(seed) {
    var next = mulberry32(seed >>> 0);
    return {
      float: next,
      int: function (n) { return Math.floor(next() * n); },
      range: function (lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      chance: function (p) { return next() < p; },
      shuffle: function (arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(next() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
        return a;
      }
    };
  }
  function subSeed(seed, i) {
    return Math.floor(mulberry32((seed ^ Math.imul(i + 1, 0x9E3779B1)) >>> 0)() * 4294967296) >>> 0;
  }

  var api = { encode: encode, parseCode: parseCode, newCode: newCode, rng: rng, subSeed: subSeed,
              DIFFS: DIFFS, CHAINS: CHAINS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AdventureGen = api;
})(typeof window !== 'undefined' ? window : this);
