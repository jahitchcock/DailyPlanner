# Pocket Dungeon Adventure Generator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A client-side generator that turns a 6-character code into a coherent, tier-scaled Pocket Dungeon quest (or 3–5 quest chain) that prints and plays exactly like the Tavern Board quests.

**Architecture:** `js/adventure-gen.js` is a pure, DOM-free module (browser global `AdventureGen`, Node `module.exports`) that loads nine JSON content files from `data/adventures/`, and builds quest objects in the existing quest format with a seeded PRNG. `js/pocket-dungeon.js` adds a "Random quest" tier option, controls, and appends generated quests to `PACKAGES` (tier 9) so the existing Quest page, Dungeon Log, markers and roller work unchanged.

**Tech Stack:** Vanilla ES5-style JavaScript (IIFE), JSON, `fetch` of same-site files. GitHub Pages static hosting. Tests: plain Node script with `assert`, no dependencies.

**Spec:** `docs/superpowers/specs/2026-12-18-adventure-generator-design.md`

**Conventions (read before starting):**
- No build step, no npm packages, no CDNs. Everything runs in the browser.
- `js/planner.js` and `styles/planner.css` use CRLF line endings; new files may use LF (git autocrlf handles it).
- Run the dev server with `node server.js 8365` from the repo root; open `http://localhost:8365/`.
- Commit only when a task says so; never push without the user's go-ahead.

## File map

| File | Responsibility |
|---|---|
| `js/adventure-gen.js` (new) | Codes, PRNG, grammar, content cleaning/validation, quest + chain building, `load()` |
| `data/adventures/*.json` (new, 9 files) | All generator content; no code |
| `tests/adventure-gen.test.js` (new) | Node tests: codes, determinism, sweep, scaling order, variety, validation |
| `index.html` (modify) | Tier option "Random quest", generator controls row, script tag |
| `js/pocket-dungeon.js` (modify) | Load content, controls, append generated quests to `PACKAGES`, chain list, labels |
| `CLAUDE.md` (modify) | Document the generator |

---

### Task 1: Codes and seeded PRNG

**Files:**
- Create: `js/adventure-gen.js`
- Create: `tests/adventure-gen.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/adventure-gen.test.js`:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/adventure-gen.test.js`
Expected: crash with `Cannot find module '../js/adventure-gen.js'`.

- [ ] **Step 3: Write minimal implementation**

Create `js/adventure-gen.js`:

```js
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node tests/adventure-gen.test.js`
Expected: four `ok` lines, exit code 0.

- [ ] **Step 5: Commit**

```bash
git add js/adventure-gen.js tests/adventure-gen.test.js
git commit -m "feat(adventures): quest codes and seeded PRNG"
```

---

### Task 2: Text grammar, content cleaning and validation

**Files:**
- Modify: `js/adventure-gen.js` (add functions before `var api`)
- Modify: `tests/adventure-gen.test.js` (append tests before `module.exports`)

- [ ] **Step 1: Write the failing tests**

Append to `tests/adventure-gen.test.js` (above the `module.exports` line):

```js
test('expand fills context, grammar, nested slots and capitals', function () {
  var g = { greet: ['hello {who}'] };
  var out = AG.expand('{^greet}, {patron.name}!', { who: 'there', patron: { name: 'Wenna' } }, g, AG.rng(1));
  assert.strictEqual(out, 'Hello there, Wenna!');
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node tests/adventure-gen.test.js`
Expected: the three new tests FAIL with `AG.expand is not a function` / `AG.clean is not a function`.

- [ ] **Step 3: Implement**

In `js/adventure-gen.js`, insert above `var api = {`:

```js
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
```

Change the `var api` line to:

```js
  var api = { encode: encode, parseCode: parseCode, newCode: newCode, rng: rng, subSeed: subSeed,
              expand: expand, clean: clean, validate: validate, DIFFS: DIFFS, CHAINS: CHAINS };
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node tests/adventure-gen.test.js`
Expected: seven `ok` lines, exit code 0.

- [ ] **Step 5: Commit**

```bash
git add js/adventure-gen.js tests/adventure-gen.test.js
git commit -m "feat(adventures): text grammar and content validation"
```

---

### Task 3: Starter content (all nine JSON files)

Small but complete content so the pipeline can run. Task 6 grows it to the spec targets.

**Files:** Create all of `data/adventures/{themes,monsters,bosses,objectives,hazards,rooms,npcs,text,scaling}.json`.

Schemas (every file is a JSON array unless noted):
- **themes**: `{id, name, tags[], places[], lairs[], flavor[]}`. `places` are full names ("the Drowned Abbey"); `lairs` name the boss room; `flavor` is one sentence each.
- **monsters**: `{id, tags[], bands: [3 × {name, r?, m?}], abilities: [{t, band?, minTier?, passive?}]}`. `band` is 0–2 (omit = any band). Non-passive ability text gets an "Att roll N: " prefix from the generator. Use `{dmg}` and `{range}` for scaled numbers.
- **bosses**: `{id, tags[], names[], titles[], r, m, abilities: [{t, minTier?}]}`. Ability text gets "Att N: " prefixes.
- **objectives**: `{id, targets: [{one, many, tags?}], goal, rule, payoff, bonus[], room[]}`. Slots: `{n} {k} {target.one} {target.many} {boss.short} {payDef} {payHp} {gold}`.
- **hazards**: `{id, tags[], from[], text}`. Slots `{from} {dmg}`.
- **rooms**: `{id, kind, tags?, name, text}` with kind one of `rest, ambush, test, lore, loot, shrine`. Slots `{heal} {dmg} {attr} {m1} {m2} {m3} {extra}`.
- **npcs** (object): `{patrons: [{title, tags?}], names[], traits[]}`.
- **text** (object of string arrays): `title, hook, motive, offer, twist, region, chainTitle, lieutenant, foreshadow`.
- **scaling** (object): see Step 9.

- [ ] **Step 1: themes.json**

```json
[
  { "id": "crypt", "name": "Haunted Crypt", "tags": ["undead", "underground", "holy"],
    "places": ["the Crypt of Saint Aldra", "the Barrow of Nine Kings", "the Whispering Ossuary"],
    "lairs": ["the Royal Tomb", "the Bone Throne", "the Sealed Sepulchre"],
    "flavor": ["Candle stubs line every niche, and some of them are still warm.", "The air tastes of dust and old incense."] },
  { "id": "warren", "name": "Goblin Warren", "tags": ["humanoid", "underground", "wild"],
    "places": ["the Redcap Warrens", "the Gnawbone Tunnels", "Fivefingers Hill"],
    "lairs": ["the Chief's Midden", "the Throne of Junk", "the Great Firepit"],
    "flavor": ["Crude drawings of very large goblins cover the walls.", "Somewhere ahead, a drum keeps losing the beat."] },
  { "id": "swamp", "name": "Sunken Temple", "tags": ["beast", "water", "wild", "cult"],
    "places": ["the Drowned Abbey", "the Temple of the Green Mother", "Saltmere Sanctum"],
    "lairs": ["the Flooded Altar", "the Lily Throne", "the Black Pool"],
    "flavor": ["Every step disturbs something that swims away.", "Frogs fall silent all at once when you enter."] }
]
```

- [ ] **Step 2: monsters.json**

```json
[
  { "id": "dead", "tags": ["undead"],
    "bands": [{ "name": "Skeletons", "m": 2 }, { "name": "Crypt Zombies" }, { "name": "Barrow Wights" }],
    "abilities": [
      { "t": "grabs you; you cannot move next round.", "band": 1 },
      { "t": "Grave Chill \u2014 you cannot heal HP until combat ends.", "band": 2 },
      { "t": "+1 to any # Monsters result of 1 or more.", "band": 0, "passive": true }
    ] },
  { "id": "goblins", "tags": ["humanoid"],
    "bands": [{ "name": "Goblin Sneaks", "m": 2 }, { "name": "Goblin Archers", "r": 3 }, { "name": "Worg Riders", "m": 3 }],
    "abilities": [
      { "t": "+1 to any # Monsters result of 1 or more.", "band": 0, "passive": true },
      { "t": "a second arrow (R{range} D2).", "band": 1 },
      { "t": "the worg drags you 1 square.", "band": 2 }
    ] },
  { "id": "swampkin", "tags": ["beast", "water"],
    "bands": [{ "name": "Giant Frogs", "m": 2 }, { "name": "Lizardfolk" }, { "name": "Lizardfolk Shamans", "r": 3 }],
    "abilities": [
      { "t": "Swim: ignores water hazards.", "passive": true },
      { "t": "tongue pulls you 1 square toward it.", "band": 0 },
      { "t": "heals another monster in the room +3 HP.", "band": 2 }
    ] }
]
```

- [ ] **Step 3: bosses.json**

```json
[
  { "id": "lich", "tags": ["undead", "holy"], "names": ["Morwen", "Vaskar", "Aldric"],
    "titles": ["the Lich Queen", "the Bone Tyrant", "the Forgotten King"], "r": 4, "m": 1,
    "abilities": [{ "t": "raises a {m1} adjacent." }, { "t": "finger of death (R{range} D{dmg})." },
                  { "t": "drains 3 HP (ignores armor) and heals that much.", "minTier": 2 }] },
  { "id": "chief", "tags": ["humanoid"], "names": ["Grishnak", "Snagtooth", "Red Hallard"],
    "titles": ["the Goblin Chief", "the Warlord", "the Bandit King"], "r": 1, "m": 2,
    "abilities": [{ "t": "war horn; a {m1} arrives adjacent." }, { "t": "throws a spear (R{range} D{dmg})." },
                  { "t": "cleave: also hits every square next to you.", "minTier": 2 }] },
  { "id": "hag", "tags": ["beast", "water", "cult"], "names": ["Mother Grell", "Old Nan Sallow", "the Reed Witch"],
    "titles": ["the Swamp Hag", "of the Black Pool", "the Frog Mother"], "r": 3, "m": 1,
    "abilities": [{ "t": "curse \u2014 \u22121 damage on your next hit." }, { "t": "hurls bog-fire (R{range} D{dmg})." },
                  { "t": "summons a {m2} adjacent.", "minTier": 2 }] }
]
```

- [ ] **Step 4: objectives.json**

```json
[
  { "id": "destroy", "targets": [{ "one": "ward stone", "many": "ward stones" }, { "one": "war engine", "many": "war engines", "tags": ["humanoid"] }],
    "goal": "destroy the {n} {target.many}, then defeat {boss.short}.",
    "rule": "Destroying a {target.one} takes your whole turn in its room once no monsters remain.",
    "payoff": "Each {target.one} still standing when you reach room 30 gives {boss.short} +{payDef} Def.",
    "bonus": ["destroy every {target.one} without resting and earn {gold} gold.", "finish with full HP and the patron adds {gold} gold."],
    "room": ["A {target.one}, guarded.", "A {target.one}. +1 {m2} in this room."] },
  { "id": "collect", "targets": [{ "one": "relic shard", "many": "relic shards" }, { "one": "rune key", "many": "rune keys" }],
    "goal": "recover the {n} {target.many} and defeat {boss.short}.",
    "rule": "Pick up a {target.one} after combat; each fills one inventory slot.",
    "payoff": "{boss.short} loses {payHp} Max HP for each {target.one} you carry into room 30.",
    "bonus": ["bring every {target.one} home for {gold} gold.", "carry no other loot out and the patron pays {gold} gold."],
    "room": ["A {target.one} in a trapped chest (roll the trap).", "A {target.one}, held by a {m3}."] }
]
```

- [ ] **Step 5: hazards.json**

```json
[
  { "id": "flood", "tags": ["water"], "from": [15, 20],
    "text": "From room {from} on the floor is flooded: Movement \u22121 (minimum 1) for you and every monster without Swim." },
  { "id": "cold", "tags": ["undead", "underground"], "from": [15, 20, 25],
    "text": "From room {from} on a grave chill settles: at the start of each round roll d6; on 1 lose {dmg} HP (ignores armor)." },
  { "id": "smoke", "tags": ["humanoid", "wild"], "from": [10, 20],
    "text": "From room {from} on smoke fills the halls: ranged attacks beyond R2 miss on an attack roll of 1." }
]
```

- [ ] **Step 6: rooms.json**

```json
[
  { "id": "spring", "kind": "rest", "name": "Hidden Spring", "text": "Once, after combat, rest here: recover {heal} HP and all AP." },
  { "id": "camp", "kind": "rest", "name": "Old Campsite", "text": "Once, rest here: recover {heal} HP." },
  { "id": "ambush", "kind": "ambush", "name": "Ambush", "text": "+{extra} {m2} burst in as you enter; they act first." },
  { "id": "ledge", "kind": "test", "name": "Crumbling Ledge", "text": "Test {attr} (roll d6 \u2264 {attr}) to cross, or take {dmg} damage (ignores armor)." },
  { "id": "journal", "kind": "lore", "name": "Torn Journal", "text": "A survivor's notes: the next locked door you meet opens freely." },
  { "id": "cache", "kind": "loot", "name": "Forgotten Cache", "text": "After combat, roll twice on the Loot Check and keep the better result." },
  { "id": "shrine", "kind": "shrine", "name": "Wayside Shrine", "text": "Pray once: +1 Fudge Point." }
]
```

- [ ] **Step 7: npcs.json**

```json
{
  "patrons": [{ "title": "Abbess", "tags": ["holy", "undead"] }, { "title": "Miller" }, { "title": "Reeve" }, { "title": "Old Hunter", "tags": ["wild", "beast"] }],
  "names": ["Wenna", "Halvard", "Brisa", "Odo", "Maren", "Tamsin"],
  "traits": ["who never quite meets your eye", "who pays in advance", "who has buried too many sons", "who talks to her hens"]
}
```

- [ ] **Step 8: text.json**

```json
{
  "title": ["{^place}", "The Shadow over {region}", "{^boss.short}'s Last Stand"],
  "hook": ["Since the last new moon, {m1} have been coming out of {place} at night.", "Three travellers went into {place} last week. Only their mule came back."],
  "motive": ["{patron.full}, {patron.trait}, wants it ended before the harvest.", "{patron.full}, {patron.trait}, lost family to {boss.short}."],
  "offer": ["The reward is everything in the village strongbox.", "The patron promises {gold} gold and a warm bed."],
  "twist": ["the patron knew {boss.short} once, and asks you to bring back a ring from room 30.", "a rival adventurer is ahead of you: every chest in rooms 1\u20139 is already open."],
  "region": ["the Greywood", "the Saltmere fens", "the Copper Hills"],
  "chainTitle": ["The {region} Cycle", "The Rise of {villain.short}"],
  "lieutenant": ["Herald of {villain.short}", "{villain.short}'s Hand"],
  "foreshadow": ["Scratched into the wall: '{villain.short} waits beneath.' (No effect.)", "A dying cultist whispers the name {villain.short}. +1 Fudge Point."]
}
```

- [ ] **Step 9: scaling.json**

```json
{
  "tiers": {
    "1": { "bands": [[9, 3, "1-2", 2], [10, 4, "1-2", 3], [11, 6, "1-2", 4]], "boss": [13, 12, "1-2", 5],
           "triggers": ["3", "4", "5"], "minionTrigger": "3", "abilityDmg": 4, "range": 3,
           "maxHP": 12, "hazardDmg": 1, "testDmg": 2, "heal": 4, "gold": 10, "br": 1, "payoff": { "def": 2, "hp": 3 } },
    "2": { "bands": [[11, 6, "1-2", 4], [12, 8, "1-2", 5], [13, 8, "1-2", 6]], "boss": [16, 18, "1-3", 6],
           "triggers": ["4", "5", "6"], "minionTrigger": "3", "abilityDmg": 8, "range": 4,
           "maxHP": 18, "hazardDmg": 2, "testDmg": 4, "heal": 8, "gold": 20, "br": 2, "payoff": { "def": 2, "hp": 4 } },
    "3": { "bands": [[17, 10, "1-3", 6], [17, 12, "1-3", 6], [17, 14, "1-3", 6]], "boss": [19, 24, "1-3", 8],
           "triggers": ["4", "5", "6"], "minionTrigger": "4", "abilityDmg": 10, "range": 4,
           "maxHP": 24, "hazardDmg": 3, "testDmg": 6, "heal": 12, "gold": 40, "br": 3, "payoff": { "def": 1, "hp": 5 } }
  },
  "difficulty": {
    "story":  { "label": "Story",  "def": -1, "hp": -2, "bossHp": -3, "objectives": 2, "hazardChance": 0.5,  "rest": 2, "ambush": 0, "bossAbilities": 1, "abilityChance": 0.4 },
    "normal": { "label": "Normal", "def": 0,  "hp": 0,  "bossHp": 0,  "objectives": 3, "hazardChance": 0.75, "rest": 1, "ambush": 0, "bossAbilities": 2, "abilityChance": 0.6 },
    "hard":   { "label": "Hard",   "def": 1,  "hp": 2,  "bossHp": 4,  "objectives": 4, "hazardChance": 1,    "rest": 1, "ambush": 1, "bossAbilities": 3, "abilityChance": 0.8 }
  },
  "limits": { "def": [2, 20], "hp": [1, 40], "d": [1, 12], "hazardShare": 0.25 }
}
```

- [ ] **Step 10: Add a content-loading test helper and validation test**

Append to `tests/adventure-gen.test.js` (above `module.exports`):

```js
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
```

- [ ] **Step 11: Run tests**

Run: `node tests/adventure-gen.test.js`
Expected: eight `ok` lines. If validation fails, fix the JSON it names.

- [ ] **Step 12: Commit**

```bash
git add data/adventures tests/adventure-gen.test.js
git commit -m "feat(adventures): starter content for the generator"
```

---

### Task 4: Quest and chain building

**Files:**
- Modify: `js/adventure-gen.js` (add pipeline + `generate` + `load`)
- Modify: `tests/adventure-gen.test.js`

- [ ] **Step 1: Write the failing tests**

Append to `tests/adventure-gen.test.js` (above `module.exports`):

```js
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node tests/adventure-gen.test.js`
Expected: the five new tests FAIL with `AG.generate is not a function`.

- [ ] **Step 3: Implement the pipeline**

In `js/adventure-gen.js`, insert above `var api = {`:

```js
  // ---- quest building ----
  var SPREADS = { 2: [[6, 10], [18, 24]], 3: [[5, 9], [13, 18], [22, 27]], 4: [[4, 8], [11, 15], [17, 21], [24, 28]] };
  var ATTRS = ['Strength', 'Agility', 'Willpower'];

  function clamp(v, lim) { return Math.max(lim[0], Math.min(lim[1], v)); }
  function choose(r, list, tags, tier) { var p = pool(list, tags, tier); return r.pick(p.length ? p : list); }

  function makePatron(r, c, tags) {
    var p = choose(r, c.npcs.patrons, tags, 3), name = r.pick(c.npcs.names);
    return { title: p.title, name: name, trait: r.pick(c.npcs.traits), full: p.title + ' ' + name };
  }
  function makeBossIdentity(r, c, tags, tier) {
    var a = choose(r, c.bosses, tags, tier), name = r.pick(a.names);
    return { arche: a, short: name, title: r.pick(a.titles), full: name + ' ' + r.pick(a.titles) };
  }

  // opts: { code, idSuffix, patron, region, villain, lieutenantOf, foreshadow }
  function buildQuest(c, seed, tier, diff, opts) {
    opts = opts || {};
    var r = rng(seed), S = c.scaling, T = S.tiers[String(tier)], D = S.difficulty[diff], L = S.limits, G = c.text;

    // 1. theme (a final chain quest picks one that suits its villain)
    var themes = opts.villain ? c.themes.filter(function (t) { return fits(opts.villain.arche, t.tags); }) : c.themes;
    var theme = r.pick(themes.length ? themes : c.themes), tags = theme.tags;

    // 2. monster family -> three scaled bands
    var fam = choose(r, c.monsters, tags, tier);
    var ctx = { tier: tier, difficulty: D.label, place: r.pick(theme.places), lair: r.pick(theme.lairs),
      region: opts.region || r.pick(G.region), theme: { name: theme.name },
      m1: fam.bands[0].name, m2: fam.bands[1].name, m3: fam.bands[2].name,
      dmg: T.abilityDmg, range: T.range, heal: T.heal, gold: T.gold, br: T.br,
      payDef: T.payoff.def, payHp: T.payoff.hp, extra: diff === 'hard' ? 2 : 1 };
    var m = fam.bands.map(function (b, i) {
      var base = T.bands[i];
      var row = [b.name, clamp(base[0] + D.def, L.def), clamp(base[1] + D.hp, L.hp), b.r || 1, b.m || 1, base[2], clamp(base[3], L.d)];
      var abil = fam.abilities.filter(function (a) { return (a.band === undefined || a.band === i) && (!a.minTier || a.minTier <= tier); });
      if (abil.length && r.chance(D.abilityChance)) {
        var a = r.pick(abil), t = expand(a.t, ctx, G, r);
        row.push(a.passive ? t.charAt(0).toUpperCase() + t.slice(1) : 'Att roll ' + T.minionTrigger + ': ' + t);
      }
      return row;
    });

    // 3. boss
    var id = opts.villain || makeBossIdentity(r, c, tags, tier);
    var boss = { short: id.short, title: id.title, full: id.full };
    if (opts.lieutenantOf) {
      boss.title = expand(r.pick(G.lieutenant), { villain: opts.lieutenantOf }, G, r);
      boss.full = boss.short + ', ' + boss.title;
    }
    ctx.boss = boss;
    if (opts.lieutenantOf) ctx.villain = opts.lieutenantOf;
    if (opts.villain) ctx.villain = { short: id.short, full: id.full };
    var pickable = id.arche.abilities.filter(function (a) { return !a.minTier || a.minTier <= tier; });
    var sig = r.shuffle(pickable).slice(0, D.bossAbilities).map(function (a, i) {
      return 'Att ' + T.triggers[i] + ': ' + expand(a.t, ctx, G, r);
    });
    m.push([boss.full, clamp(T.boss[0] + D.def, L.def), clamp(T.boss[1] + D.bossHp, L.hp), id.arche.r || 1, id.arche.m || 1,
            T.boss[2], clamp(T.boss[3], L.d), sig.join(' ')]);

    // 4. objective
    var obj = r.pick(c.objectives), n = Math.min(4, D.objectives);
    var target = choose(r, obj.targets, tags, tier);
    ctx.n = n; ctx.target = { one: target.one, many: target.many };
    var used = { 30: true }, pois = [];
    function free(lo, hi) {
      for (var tries = 0; tries < 40; tries++) { var x = r.range(lo, hi); if (!used[x]) { used[x] = true; return x; } }
      for (var y = lo; y <= hi; y++) if (!used[y]) { used[y] = true; return y; }
      for (var z = 2; z <= 29; z++) if (!used[z]) { used[z] = true; return z; }
      return null;
    }
    SPREADS[n].forEach(function (span, k) {
      ctx.k = k + 1;
      var room = free(span[0], span[1]);
      pois.push([String(room), 'A \u00b7 ' + target.one.charAt(0).toUpperCase() + target.one.slice(1) + ' ' + (k + 1) + ' of ' + n,
                 expand(r.pick(obj.room), ctx, G, r)]);
    });

    // 5. hazard
    var hazLine = null;
    var hazards = pool(c.hazards, tags, tier);
    if (hazards.length && r.chance(D.hazardChance)) {
      var hz = r.pick(hazards);
      var cap = Math.max(1, Math.floor(T.maxHP * L.hazardShare));
      hazLine = expand(hz.text, { from: r.pick(hz.from || [20]), dmg: Math.min(cap, Math.max(1, T.hazardDmg + (diff === 'story' ? -1 : 0))) }, G, r);
    }

    // 6. points of interest: rest before 20 (and after, on Story), ambush on Hard, two extras
    var roomCtx = { heal: T.heal, dmg: T.testDmg, m1: ctx.m1, m2: ctx.m2, m3: ctx.m3, extra: ctx.extra };
    function addRoom(kind, lo, hi) {
      var list = pool(c.rooms.filter(function (x) { return x.kind === kind; }), tags, tier);
      var room = free(lo, hi);
      if (!list.length || room === null) return;
      var e = r.pick(list);
      roomCtx.attr = r.pick(ATTRS);
      pois.push([String(room), e.name, expand(e.text, roomCtx, G, r)]);
    }
    addRoom('rest', 8, 19);
    if (D.rest > 1) addRoom('rest', 20, 28);
    for (var a = 0; a < D.ambush; a++) addRoom('ambush', 5, 28);
    r.shuffle(['test', 'lore', 'loot', 'shrine', 'ambush']).slice(0, 2).forEach(function (kind) { addRoom(kind, 3, 29); });
    if (opts.foreshadow) {
      var fr = free(10, 28);
      if (fr !== null) pois.push([String(fr), 'Omen', expand(r.pick(G.foreshadow), ctx, G, r)]);
    }
    pois.push(['30', ctx.lair.charAt(0).toUpperCase() + ctx.lair.slice(1),
               boss.short + '. Treasure found here gets +' + T.br + ' Bonus Rating.']);
    pois.sort(function (x, y) { return +x[0] - +y[0]; });

    // 7. patron and story
    var patron = opts.patron || makePatron(r, c, tags);
    ctx.patron = patron;
    var name = expand(r.pick(G.title), ctx, G, r);
    var intro = [expand(r.pick(G.hook), ctx, G, r), expand(r.pick(G.motive), ctx, G, r),
                 expand(r.pick(G.offer), ctx, G, r), r.pick(theme.flavor)].join(' ');
    var goal = expand(obj.goal, ctx, G, r);
    var setup = ['For a Tier ' + tier + ' hero (' + D.label + '). Goal: ' + goal,
                 expand(obj.rule, ctx, G, r), expand(obj.payoff, ctx, G, r),
                 'Bonus: ' + expand(r.pick(obj.bonus), ctx, G, r)];
    if (hazLine) setup.push(hazLine);
    if (r.chance(0.25)) setup.push('Twist: ' + expand(r.pick(G.twist), ctx, G, r));

    var code = opts.code || '';
    return {
      id: 'gen-' + code.replace(/\W/g, '') + (opts.idSuffix || ''), code: code + (opts.idSuffix ? ' #' + opts.idSuffix : ''),
      name: name, native: true, generated: true, tier: tier, difficulty: D.label,
      intro: intro, setup: setup, dungen: [], m: m, pois: pois, treasure: [],
      preview: name + ' \u2014 ' + patron.full + ': ' + goal + ' (Tier ' + tier + ', ' + D.label + ')'
    };
  }

  function generate(code, content) {
    var p = parseCode(code);
    if (!p) return null;
    if (p.chain === 1) return buildQuest(content, p.seed, p.tier, p.difficulty, { code: p.code });
    var r = rng(p.seed), G = content.text, last = p.chain - 1;
    var anyTags = [].concat.apply([], content.themes.map(function (t) { return t.tags; }));
    var region = r.pick(G.region), patron = makePatron(r, content, anyTags);
    var finalTier = Math.min(3, p.tier + Math.floor(last / 2));
    var villain = makeBossIdentity(r, content, anyTags, finalTier);
    var quests = [];
    for (var i = 0; i <= last; i++) {
      quests.push(buildQuest(content, subSeed(p.seed, i), Math.min(3, p.tier + Math.floor(i / 2)), p.difficulty, {
        code: p.code, idSuffix: String(i + 1), patron: patron, region: region,
        villain: i === last ? villain : null,
        lieutenantOf: i === last ? null : { short: villain.short, full: villain.full },
        foreshadow: i !== last
      }));
    }
    return { chain: true, code: p.code, title: expand(r.pick(G.chainTitle), { region: region, villain: villain }, G, r),
             villain: villain.short, patron: patron.full, quests: quests };
  }

  // Browser: fetch the nine JSON files once. Rejects when not served over http(s).
  var FILES = ['themes', 'monsters', 'bosses', 'objectives', 'hazards', 'rooms', 'npcs', 'text', 'scaling'];
  var loading = null;
  function load(base) {
    if (loading) return loading;
    base = base || 'data/adventures/';
    loading = Promise.all(FILES.map(function (f) {
      return fetch(base + f + '.json').then(function (res) {
        if (!res.ok) throw new Error(f + '.json: HTTP ' + res.status);
        return res.json();
      });
    })).then(function (arr) {
      var c = {};
      FILES.forEach(function (f, i) { c[f] = arr[i]; });
      c = clean(c);
      validate(c).forEach(function (msg) { if (root.console) root.console.warn('Adventure content: ' + msg); });
      return c;
    });
    loading.catch(function () { loading = null; });
    return loading;
  }
```

Change the `var api` line to:

```js
  var api = { encode: encode, parseCode: parseCode, newCode: newCode, rng: rng, subSeed: subSeed,
              expand: expand, clean: clean, validate: validate, generate: generate, load: load,
              DIFFS: DIFFS, CHAINS: CHAINS };
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node tests/adventure-gen.test.js`
Expected: thirteen `ok` lines, exit code 0. If the sweep reports bad text, fix the JSON or template it names; if it reports a missing rest room, check that `rooms.json` has `kind: "rest"` entries whose text contains "rest" or "recover".

- [ ] **Step 5: Commit**

```bash
git add js/adventure-gen.js tests/adventure-gen.test.js
git commit -m "feat(adventures): quest and chain generation with tier scaling"
```

---

### Task 5: Pocket Dungeon tab integration

**Files:**
- Modify: `index.html` (Tier select ~line 116, new row after the Dungeon row, script tags at the bottom)
- Modify: `js/pocket-dungeon.js`

- [ ] **Step 1: index.html — tier option, controls row, script**

Replace the Tier select line:

```html
        <label>Tier <select id="pd-tier"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="0">Quests (PDQ)</option><option value="9">Random quest</option></select></label>
```

Directly after the closing `</div>` of the row containing `pd-tier`, add:

```html
      <div class="row" id="pd-gen-row" hidden>
        <label>Hero tier <select id="pd-gtier"><option value="1">1</option><option value="2">2</option><option value="3">3</option></select></label>
        <label>Difficulty <select id="pd-gdiff"><option value="story">Story</option><option value="normal">Normal</option><option value="hard">Hard</option></select></label>
        <label>Chain <select id="pd-gchain"><option value="1">Single quest</option><option value="3">3 quests</option><option value="4">4 quests</option><option value="5">5 quests</option></select></label>
        <label>Code <input type="text" id="pd-gcode" size="8" maxlength="8" spellcheck="false" autocomplete="off"></label>
        <button type="button" id="pd-gnew" class="secondary">&#127922; New quest</button>
        <span class="hint" id="pd-gprev"></span>
      </div>
```

Add the script before `js/pocket-dungeon.js`:

```html
  <script src="js/adventure-gen.js"></script>
```

- [ ] **Step 2: pocket-dungeon.js — state and generated packages**

In `DEFAULTS`, after `filler: 'dice',` add:

```js
    gen: { code: '' },
```

After the line `EXP.QUESTS.forEach(function (q) { PACKAGES.push(...) });` add:

```js
  // Generated quests (js/adventure-gen.js) live at the end of PACKAGES as tier 9.
  var BASE_PACKAGES = PACKAGES.length, GEN = { content: null, error: '', chainTitle: '' };
  function applyGenerated() {
    PACKAGES.length = BASE_PACKAGES;
    GEN.chainTitle = '';
    if (!GEN.content || !global.AdventureGen) return null;
    var res = global.AdventureGen.generate(state.gen.code, GEN.content);
    if (!res) return null;
    var list = res.chain ? res.quests : [res];
    if (res.chain) GEN.chainTitle = res.title;
    list.forEach(function (q) { PACKAGES.push({ tier: 9, name: q.code + ' ' + q.name, m: q.m, quest: q }); });
    return res;
  }
```

- [ ] **Step 3: pocket-dungeon.js — package list, adventure list, labels**

In `fillPackages()`, replace the line `if (!PACKAGES[state.pkg] || PACKAGES[state.pkg].tier !== +state.tier) state.pkg = +ui.pkg.options[0].value;` with:

```js
    if (!ui.pkg.options.length) { opt(ui.pkg, -1, GEN.error || 'Generating\u2026').disabled = true; return; }
    if (!PACKAGES[state.pkg] || PACKAGES[state.pkg].tier !== +state.tier) state.pkg = +ui.pkg.options[0].value;
```

In `adventureList()`, add as the first line of the function body:

```js
    if (+state.tier === 9) return PACKAGES.map(function (p, i) { return p.tier === 9 ? i : -1; }).filter(function (i) { return i >= 0; });
```

and in its `'all'` line change `p.tier > 0` to `p.tier > 0 && p.tier < 9` so the full campaign never includes generated quests.

In `pathBlocks()`, replace `(tier ? 'Tier ' + tier : 'Quest series')` with:

```js
(tier === 9 ? (GEN.chainTitle || 'Generated quests') : tier ? 'Tier ' + tier : 'Quest series')
```

In `generate()`, replace `(PACKAGES[di].tier ? 'Tier ' + PACKAGES[di].tier : 'Quest')` with:

```js
(PACKAGES[di].tier && PACKAGES[di].tier !== 9 ? 'Tier ' + PACKAGES[di].tier : 'Quest')
```

In `questBlocks(q)`, replace the native tag expression

```js
      ? ' \u00b7 a Tavern Board quest for a Tier ' + q.tier + ' hero'
```

with:

```js
      ? (q.generated ? ' \u00b7 a generated quest \u00b7 Tier ' + q.tier + ' \u00b7 ' + q.difficulty : ' \u00b7 a Tavern Board quest for a Tier ' + q.tier + ' hero')
```

and in the `if (q.native) {` branch replace the credit push with:

```js
      b.push({ html: '<div class="pd-credit">' + (q.generated
        ? 'Made by the planner\u2019s adventure generator. Enter code ' + esc(q.code.replace(/ #\d+$/, '')) + ' under Random quest to print it again.'
        : 'An original quest written for this planner in the style of the PDQ series, using Pocket Dungeon 2.0 stats.') +
        ' Points of interest trigger when you enter that room number.</div>' });
```

- [ ] **Step 4: pocket-dungeon.js — controls**

In `init()`, after `initRoller();` add:

```js
    initGenerator();
```

Add this function after `init()`:

```js
  function initGenerator() {
    var AG = global.AdventureGen, row = $('pd-gen-row');
    if (!AG || !row) return;
    var el = { tier: $('pd-gtier'), diff: $('pd-gdiff'), chain: $('pd-gchain'), code: $('pd-gcode'), prev: $('pd-gprev') };
    var genOpt = ui.tier.querySelector('option[value="9"]');
    function show() {
      row.hidden = +state.tier !== 9;
      var p = AG.parseCode(state.gen.code);
      if (p) { el.tier.value = p.tier; el.diff.value = p.difficulty; el.chain.value = p.chain; el.code.value = p.code; }
    }
    function refresh(rerun) {
      var res = applyGenerated();
      el.prev.textContent = res ? (res.chain ? res.title + ': ' + res.quests.length + ' quests, villain ' + res.villain : res.preview) : GEN.error;
      fillPackages(); show(); save();
      if (rerun && +state.tier === 9) onChange();
    }
    function settingsChanged() {
      var p = AG.parseCode(state.gen.code);
      var seed = p ? p.seed : Math.floor(Math.random() * 1e6);
      state.gen.code = AG.encode(seed, +el.tier.value, el.diff.value, +el.chain.value);
      refresh(true);
    }
    [el.tier, el.diff, el.chain].forEach(function (s) { s.addEventListener('change', function (e) { e.stopPropagation(); settingsChanged(); }); });
    el.code.addEventListener('change', function (e) {
      e.stopPropagation();
      if (!AG.parseCode(el.code.value)) { el.prev.textContent = 'That code isn\u2019t valid (6 letters/digits, e.g. 7KQ-2MX).'; return; }
      state.gen.code = AG.parseCode(el.code.value).code; refresh(true);
    });
    el.code.addEventListener('input', function (e) { e.stopPropagation(); });
    $('pd-gnew').addEventListener('click', function () {
      state.gen.code = AG.newCode(+el.tier.value, el.diff.value, +el.chain.value); refresh(true);
    });
    ui.tier.addEventListener('change', show);
    if (!AG.parseCode(state.gen.code)) state.gen.code = AG.newCode(1, 'normal', 1);
    show();
    AG.load().then(function (content) {
      GEN.content = content; refresh(+state.tier === 9);
    }, function () {
      GEN.error = 'Adventure generator needs the page served (:365 or GitHub Pages).';
      genOpt.disabled = true; genOpt.textContent = 'Random quest (needs a served page)';
      if (+state.tier === 9) { state.tier = 1; ui.tier.value = 1; }
      refresh(false);
    });
  }
```

Note on event flow: the pane-level `change` handler calls `fromUI()`, which does not read the generator controls, so `stopPropagation()` on them only avoids a redundant regenerate; `refresh(true)` triggers the one regenerate.

- [ ] **Step 5: Syntax check and Node tests**

Run: `node --check js/pocket-dungeon.js && node --check js/adventure-gen.js && node tests/adventure-gen.test.js`
Expected: no syntax errors; thirteen `ok` lines.

- [ ] **Step 6: Browser check**

Run `node server.js 8365` (background), open `http://localhost:8365/`, Pocket Dungeon tab:
1. Tier → Random quest: the generator row appears with a code and a one-line preview.
2. Generate with Size Mini, tile none: Quest page shows "a generated quest · Tier 1 · Normal", log page shows `A` marks on objective rooms and ★ on others.
3. Click New quest five times: preview changes each time; Quest page follows.
4. Type the first code back in: the identical quest returns.
5. Chain = 5: Adventure Path page lists five quests under the chain title; tiers on the Quest pages read 1, 1, 2, 2, 3.
6. Roller: Room 30 shows the generated boss; Roll treasure works.
7. Sizes Mini and Letter: no `.pd-body` overflow (check with `document.querySelectorAll('#pages .pd-body')` scrollHeight vs clientHeight).
8. Open `index.html` directly from disk (file://): the option reads "Random quest (needs a served page)" and is disabled; the rest of the tab works.
9. Reset the test settings you changed; stop the server.

- [ ] **Step 7: Commit**

```bash
git add index.html js/pocket-dungeon.js
git commit -m "feat(adventures): Random quest option in the Pocket Dungeon tab"
```

---

### Task 6: Content pass to the spec targets

**Files:** Modify all of `data/adventures/*.json`; modify `tests/adventure-gen.test.js`.

Targets from the spec: 12 themes, 16 monster families, 14 boss archetypes, 8 objective patterns, 12 hazards, 20 point-of-interest types, 40 patrons, 150+ text fragments (sum of all `text.json` lists plus theme `flavor`). All original writing, standard D&D/fantasy themes, rules language matching the rulebook ("Att roll 3:", "Test Agility (roll d6 ≤ AGI)", "ignores armor", "+1 Fudge Point", "Bonus Rating").

- [ ] **Step 1: Add the count and variety tests (they fail now)**

Append to `tests/adventure-gen.test.js` (above `module.exports`):

```js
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

test('variety: 1,000 quests give at least 950 distinct title + intro pairs', function () {
  var seen = new Set();
  for (var s = 0; s < 1000; s++) {
    var q = AG.generate(AG.encode(s * 104729 % 24000000, 1 + s % 3, AG.DIFFS[s % 3], 1), CONTENT);
    seen.add(q.name + '|' + q.intro);
  }
  assert.ok(seen.size >= 950, 'only ' + seen.size + ' distinct');
});
```

Run: `node tests/adventure-gen.test.js` — Expected: both new tests FAIL with counts below target.

- [ ] **Step 2: Grow themes.json to 12**

Add these themes (each with 3+ places, 3 lairs, 3+ flavor lines, tags drawn from: `undead, humanoid, beast, water, cult, arcane, fire, ice, underground, wild, holy, construct, dragon, fey, demon`): Wizard's Tower (arcane, construct), Dragon's Lair (dragon, fire, underground), Frozen Barrow (ice, undead), Bandit Fort (humanoid, wild), Fey Wood (fey, wild, beast), Dwarven Ruin (construct, underground, humanoid), Demon Pit (demon, fire, cult), Haunted Manor (undead, holy), Underdark Gate (underground, humanoid, arcane).

- [ ] **Step 3: Grow monsters.json to 16 families**

Add families so every tag above is covered by at least one family: orcs, kobolds, bandits, cultists, spiders, wolves, elementals (fire), frost creatures, constructs, fey tricksters, imps/demons, drow, ghosts. Each: 3 bands (weak → strong), 3+ abilities, at least one `minTier: 2` ability.

- [ ] **Step 4: Grow bosses.json to 14 archetypes**

Add: dragon, archmage, demon lord, troll, vampire, fey queen, giant, golem, frost witch, beholder-like eye tyrant ("the Eye Below"), necromancer. Each: 3+ names, 3+ titles, 4+ abilities with at least one `minTier: 2` and one `minTier: 3`.

- [ ] **Step 5: Grow objectives.json to 8 patterns**

Add `rescue` (escort rule like TB1), `carry` (carry an item to room 30, like TB5's keg), `stealth` (alarm at a room, like TB4), `race` (rounds limit per room band), `seal` (close portals that heal the boss, like TB9), `hunt` (track the boss's trail: clue rooms reduce its Def). Each with 2+ targets, 2+ bonus lines, 2+ room lines.

- [ ] **Step 6: Grow hazards.json to 12, rooms.json to 20, npcs, text.json**

- hazards: darkness, lava vents, collapsing floors, spore clouds, anti-magic, freezing, cursed ground, howling wind, poison mist (use `{dmg}`), each with tags.
- rooms: at least 3 rest, 3 ambush, 4 test, 4 lore, 3 loot, 3 shrine (keep rest texts containing "rest" or "recover").
- npcs: 12+ patrons (tagged where it matters), 20+ names, 12+ traits (patrons × names ≥ 40 distinct quest-givers).
- text.json: at least 12 titles, 20 hooks, 20 motives, 12 offers, 15 twists, 12 regions, 6 chainTitles, 6 lieutenants, 8 foreshadows.
- Every band has `name` (plural) and `one` (singular). In text, `{m1}`–`{m3}` are singular and `{m1s}`–`{m3s}` plural; `{gang}` is a counted group ("2 Goblin Archers"); tests use `Test {attr} (roll d6 ≤ {attrShort})`. Chain quests never share a title.
- Rules the tests rely on: every `motive` names `{patron.full}`; `title`, `hook`, `motive`, `offer`, `twist` never use `{villain.*}` (only chain-only lists `chainTitle`, `lieutenant`, `foreshadow` may); every `rest` room text contains "rest" or "recover".

- [ ] **Step 7: Run tests**

Run: `node tests/adventure-gen.test.js`
Expected: all fifteen tests `ok`. Read ten generated quests aloud (e.g. `node -e "var AG=require('./js/adventure-gen.js');..."` printing `name`, `intro`, `setup`) and fix any sentence that reads badly.

- [ ] **Step 8: Commit**

```bash
git add data/adventures tests/adventure-gen.test.js
git commit -m "feat(adventures): full content pass (themes, monsters, bosses, objectives, rooms, text)"
```

---

### Task 7: Docs and final verification

**Files:** Modify `CLAUDE.md`; modify `js/pocket-dungeon.js` (rulebook quest paragraph).

- [ ] **Step 1: Rulebook line**

In `js/pocket-dungeon.js`, in the `P('<b>Quests (optional).</b> ...')` paragraph, append before the closing `'),`:

```
 Random quest makes a new one from a code: the same code always prints the same quest.
```

- [ ] **Step 2: CLAUDE.md**

Add under the Pocket Dungeon notes:

```markdown
- **Adventure generator** (`js/adventure-gen.js`, content in `data/adventures/*.json`): pure, DOM-free; a code `XXX-XXX` packs seed + tier + difficulty + chain length. Generated quests are appended to `PACKAGES` as tier 9 and reuse the quest page/log/roller. Needs the page served (fetch), so it works on :365 and GitHub Pages but not file://. Tests: `node tests/adventure-gen.test.js` (determinism, 10k-code sweep, difficulty order, variety, content validation). Adding content can change what an old code produces.
```

- [ ] **Step 3: Full verification**

Run: `node tests/adventure-gen.test.js` — Expected: all `ok`.
Repeat Task 5 Step 6 browser checks 1–7 with the full content.

- [ ] **Step 4: Commit**

```bash
git add CLAUDE.md js/pocket-dungeon.js
git commit -m "docs: adventure generator notes"
```

- [ ] **Step 5: Ask the user before pushing** (GitHub Pages deploys from `main`).
