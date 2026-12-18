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

  // ---- text grammar: "{key}" from the context object (dot paths), else a random pick from
  // the grammar list of that name, expanded recursively. "{^key}" capitalises the result. ----
  function lookup(obj, path) {
    var parts = path.split('.');
    for (var i = 0; i < parts.length; i++) { if (obj === null || obj === undefined) return undefined; obj = obj[parts[i]]; }
    return obj;
  }
  function expand(tpl, ctx, grammar, r, depth) {
    depth = depth || 0;
    return String(tpl).replace(/\{(\^?)([A-Za-z0-9_.]+)\}/g, function (whole, cap, key) {
      var v = lookup(ctx, key);
      if ((v === undefined || v === null) && grammar && grammar[key] && grammar[key].length) v = r.pick(grammar[key]);
      if (v === undefined || v === null) return whole;   // left visible so tests catch it
      v = String(v);
      if (depth < 8 && v.indexOf('{') !== -1) v = expand(v, ctx, grammar, r, depth + 1);
      return cap ? v.charAt(0).toUpperCase() + v.slice(1) : v;
    });
  }

  // ---- content checks ----
  // Slots the generator itself provides (everything else must be a text.json list).
  var CTX_KEYS = ['place', 'region', 'lair', 'tier', 'difficulty', 'n', 'k', 'gold', 'dmg', 'heal', 'range',
    'from', 'to', 'attr', 'extra', 'payDef', 'payHp', 'br', 'm1', 'm2', 'm3', 'target.one', 'target.many',
    'boss.short', 'boss.full', 'boss.title', 'patron.full', 'patron.title', 'patron.name', 'patron.trait',
    'villain.short', 'villain.full', 'theme.name'];
  var REQUIRED = {
    themes: ['id', 'tags', 'name', 'places', 'lairs', 'flavor'],
    monsters: ['id', 'tags', 'bands', 'abilities'],
    bosses: ['id', 'tags', 'names', 'titles', 'abilities'],
    objectives: ['id', 'targets', 'goal', 'rule', 'payoff', 'bonus', 'room'],
    hazards: ['id', 'text'],
    rooms: ['id', 'kind', 'name', 'text']
  };
  function hasAll(e, keys) { return e && keys.every(function (k) { return e[k] !== undefined && e[k] !== null; }); }
  function clean(content) {
    var c = {};
    Object.keys(content).forEach(function (k) { c[k] = content[k]; });
    Object.keys(REQUIRED).forEach(function (k) {
      c[k] = (c[k] || []).filter(function (e) {
        if (!hasAll(e, REQUIRED[k])) return false;
        if (k === 'monsters' && e.bands.length !== 3) return false;
        return true;
      });
    });
    c.npcs = c.npcs || { patrons: [], names: [], traits: [] };
    c.text = c.text || {};
    c.scaling = c.scaling || {};
    return c;
  }
  function strings(x, out) {
    if (typeof x === 'string') out.push(x);
    else if (Array.isArray(x)) x.forEach(function (y) { strings(y, out); });
    else if (x && typeof x === 'object') Object.keys(x).forEach(function (k) { strings(x[k], out); });
    return out;
  }
  function validate(c) {
    var problems = [];
    var all = strings([c.themes, c.monsters, c.bosses, c.objectives, c.hazards, c.rooms, c.npcs, c.text], []);
    all.forEach(function (s) {
      var re = /\{\^?([A-Za-z0-9_.]+)\}/g, m;
      while ((m = re.exec(s))) {
        if (CTX_KEYS.indexOf(m[1]) === -1 && !(c.text[m[1]] && c.text[m[1]].length)) problems.push('unknown slot {' + m[1] + '} in: ' + s);
      }
    });
    (c.themes || []).forEach(function (t) {
      if (!pool(c.monsters, t.tags, 3).length) problems.push('theme ' + t.id + ' has no matching monster family');
      if (!pool(c.bosses, t.tags, 3).length) problems.push('theme ' + t.id + ' has no matching boss');
    });
    ['1', '2', '3'].forEach(function (t) {
      var s = c.scaling.tiers && c.scaling.tiers[t];
      if (!s || !s.bands || s.bands.length !== 3 || !s.boss) problems.push('scaling.tiers.' + t + ' is incomplete');
    });
    return problems;
  }

  // ---- tag matching: untagged entries fit anything; minTier gates stronger entries ----
  function fits(e, tags) {
    return !e.tags || !e.tags.length || e.tags.some(function (t) { return tags.indexOf(t) !== -1; });
  }
  function pool(list, tags, tier) {
    return (list || []).filter(function (e) { return fits(e, tags) && (!e.minTier || e.minTier <= tier); });
  }

  var api = { encode: encode, parseCode: parseCode, newCode: newCode, rng: rng, subSeed: subSeed,
              expand: expand, clean: clean, validate: validate, DIFFS: DIFFS, CHAINS: CHAINS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AdventureGen = api;
})(typeof window !== 'undefined' ? window : this);
