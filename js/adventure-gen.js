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
    var out = String(tpl).replace(/\{(\^?)([A-Za-z0-9_.]+)\}/g, function (whole, cap, key) {
      var v = lookup(ctx, key);
      if ((v === undefined || v === null) && grammar && grammar[key] && grammar[key].length) v = r.pick(grammar[key]);
      if (v === undefined || v === null) return whole;   // left visible so tests catch it
      v = String(v);
      if (depth < 8 && v.indexOf('{') !== -1) v = expand(v, ctx, grammar, r, depth + 1);
      return cap ? v.charAt(0).toUpperCase() + v.slice(1) : v;
    });
    return depth ? out : articles(out);
  }
  // "a {m1}" -> "an Ice Mephit": slots can put a vowel after a fixed "a"
  function articles(s) {
    return s.replace(/(^|[^\w\u00b7])([Aa]) ([A-Za-z][\w-]*)/g, function (m, pre, a, w) {
      return /^[aeiou]/i.test(w) && !/^(uni|use|usu|one|eu)/i.test(w) ? pre + a + 'n ' + w : m;
    });
  }

  // ---- content checks ----
  // Slots the generator itself provides (everything else must be a text.json list).
  var CTX_KEYS = ['place', 'region', 'lair', 'tier', 'difficulty', 'n', 'k', 'gold', 'dmg', 'heal', 'range',
    'from', 'to', 'attr', 'attrShort', 'extra', 'gang', 'm1s', 'm2s', 'm3s', 'payDef', 'payHp', 'br', 'm1', 'm2', 'm3', 'target.one', 'target.many',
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

  // ---- quest building ----
  var SPREADS = { 2: [[6, 10], [18, 24]], 3: [[5, 9], [13, 18], [22, 27]], 4: [[4, 8], [11, 15], [17, 21], [24, 28]] };
  var ATTRS = [['Strength', 'STR'], ['Agility', 'AGI'], ['Willpower', 'WIL']];

  function one(band) { return band.one || band.name; }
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
      m1: one(fam.bands[0]), m2: one(fam.bands[1]), m3: one(fam.bands[2]),
      m1s: fam.bands[0].name, m2s: fam.bands[1].name, m3s: fam.bands[2].name,
      dmg: T.abilityDmg, range: T.range, heal: T.heal, gold: T.gold, br: T.br,
      payDef: T.payoff.def, payHp: T.payoff.hp, extra: diff === 'hard' ? 2 : 1 };
    ctx.gang = ctx.extra + ' ' + (ctx.extra === 1 ? ctx.m2 : ctx.m2s);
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
    // a lieutenant must never share the villain's name ("Morwen, Morwen's Hand")
    for (var ln = 0; ln < 8 && opts.lieutenantOf && id.short === opts.lieutenantOf.short; ln++) id = makeBossIdentity(r, c, tags, tier);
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
    var lines = r.shuffle(obj.room.slice());   // vary the wording across the targets
    SPREADS[n].forEach(function (span, k) {
      ctx.k = k + 1;
      var room = free(span[0], span[1]);
      pois.push([String(room), 'A \u00b7 ' + target.one.charAt(0).toUpperCase() + target.one.slice(1) + ' ' + (k + 1) + ' of ' + n,
                 expand(lines[k % lines.length], ctx, G, r)]);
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
    var roomCtx = { heal: T.heal, dmg: T.testDmg, m1: ctx.m1, m2: ctx.m2, m3: ctx.m3, m1s: ctx.m1s, m2s: ctx.m2s,
      m3s: ctx.m3s, extra: ctx.extra, gang: ctx.gang };
    var usedRooms = {};
    function addRoom(kind, lo, hi) {
      var list = pool(c.rooms.filter(function (x) { return x.kind === kind; }), tags, tier);
      var fresh = list.filter(function (x) { return !usedRooms[x.id]; });   // no two Hermit's Nooks
      if (fresh.length) list = fresh;
      var room = free(lo, hi);
      if (!list.length || room === null) return;
      var e = r.pick(list); usedRooms[e.id] = true;
      var at = r.pick(ATTRS); roomCtx.attr = at[0]; roomCtx.attrShort = at[1];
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
    for (var tt = 0; tt < 8 && opts.avoidTitles && opts.avoidTitles.indexOf(name) !== -1; tt++) name = expand(r.pick(G.title), ctx, G, r);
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
    var quests = [], titles = [];
    for (var i = 0; i <= last; i++) {
      quests.push(buildQuest(content, subSeed(p.seed, i), Math.min(3, p.tier + Math.floor(i / 2)), p.difficulty, {
        code: p.code, idSuffix: String(i + 1), patron: patron, region: region,
        villain: i === last ? villain : null,
        lieutenantOf: i === last ? null : { short: villain.short, full: villain.full },
        foreshadow: i !== last, avoidTitles: titles
      }));
      titles.push(quests[i].name);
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

  var api = { encode: encode, parseCode: parseCode, newCode: newCode, rng: rng, subSeed: subSeed,
              expand: expand, clean: clean, validate: validate, generate: generate, load: load,
              DIFFS: DIFFS, CHAINS: CHAINS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AdventureGen = api;
})(typeof window !== 'undefined' ? window : this);
