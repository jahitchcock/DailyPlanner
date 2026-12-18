/* Tests for Pocket Dungeon booklet grouping (js/planner.js).
   The site has no build step or DOM test harness, so the two pure layout helpers are
   extracted from the real source and run directly. Run: node tests/booklet-grouping.test.js */

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'planner.js'), 'utf8');

function extract(name) {
  const start = src.indexOf('function ' + name + '(');
  assert.notStrictEqual(start, -1, 'missing function ' + name);
  const open = src.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      if (--depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error('unbalanced braces in ' + name);
}

let fillerN = 0;
const grouped = new Function(
  'blankPage',
  extract('bookletOrder') + '\n' + extract('groupedBookletChunks') + '\nreturn groupedBookletChunks;'
)(() => 'BLANK');
const bookletOrder = new Function(extract('bookletOrder') + '\nreturn bookletOrder;')();

function pages(prefix, n) { return Array.from({ length: n }, (_, i) => prefix + i); }
function unit(label, n, prefix) { return { label, pages: pages(prefix || label[0], n) }; }
function group(label, units) { return { label, units }; }
function makeFiller() { return 'F' + (fillerN++); }
function flat(chunks) { return [].concat(...chunks.map(c => c.pages)); }
function countFillers(chunks) { return flat(chunks).filter(p => /^F\d+$/.test(String(p))).length; }

// One booklet per section; each padded up to a whole sheet.
{
  fillerN = 0;
  const plan = [
    group('Start Here', [unit('How to Play', 2, 'S'), unit('Hero', 1, 'S')]),
    group('Adventure', [unit('Path', 1, 'P'), unit('Dungeon A', 3, 'A'), unit('Dungeon B', 2, 'B')]),
    group('Reference', [unit('DUN-GEN', 4, 'R'), unit('Spells', 4, 'R')])
  ];
  const chunks = grouped(plan, 0, makeFiller);
  assert.deepStrictEqual(chunks.map(c => c.label), ['Start Here', 'Adventure', 'Reference']);
  assert.deepStrictEqual(chunks.map(c => c.pages.length), [4, 8, 8]);
  assert.strictEqual(countFillers(chunks), 1 + 2 + 0);
  for (const c of chunks) assert.strictEqual(c.pages.length % 4, 0, 'every booklet is whole sheets');
}

// The sheets-per-booklet cap splits at unit boundaries, never mid-unit.
{
  fillerN = 0;
  const plan = [group('Adventure', [
    unit('Path', 1, 'P'), unit('Tier 1', 4, 'A'), unit('Tier 2', 4, 'B'),
    unit('Tier 3', 4, 'C'), unit('Tier 4', 4, 'D')
  ])];
  const chunks = grouped(plan, 4, makeFiller); // 4 sheets = 16 pages per booklet
  assert.deepStrictEqual(chunks.map(c => c.label), ['Adventure 1 of 2', 'Adventure 2 of 2']);
  assert.deepStrictEqual(chunks.map(c => c.pages.length), [16, 4]);
  // Tiers 1-3 stay together in booklet 1; tier 4 starts booklet 2 whole.
  assert.ok(['P0', 'A0', 'A3', 'B0', 'B3', 'C0', 'C3'].every(p => chunks[0].pages.includes(p)));
  assert.ok(['D0', 'D3'].every(p => chunks[1].pages.includes(p)));
  assert.ok(!chunks[1].pages.includes('C0'), 'no dungeon straddles the staple');
}

// An oversized unit is never cut: it becomes its own booklet.
{
  fillerN = 0;
  const plan = [group('Reference', [unit('Chapter', 7, 'R'), unit('Table', 2, 'T')])];
  const chunks = grouped(plan, 1, makeFiller); // cap = 1 sheet = 4 pages
  assert.deepStrictEqual(chunks.map(c => c.label), ['Reference 1 of 2', 'Reference 2 of 2']);
  assert.deepStrictEqual(chunks.map(c => c.pages.length), [8, 4]);
  assert.strictEqual(chunks[0].pages[0], 'R0');
  assert.strictEqual(chunks[0].pages[6], 'R6');
}

// Imposition is a permutation of each chunk: no page lost or printed twice.
{
  const plan = [group('Reference', [unit('A', 5, 'A'), unit('B', 7, 'B'), unit('C', 3, 'C')])];
  const chunks = grouped(plan, 0, makeFiller);
  for (const c of chunks) {
    const order = [].concat(...bookletOrder(c.pages.length));
    const sorted = order.slice().sort((a, b) => a - b);
    assert.deepStrictEqual(sorted, Array.from({ length: c.pages.length }, (_, i) => i));
  }
}

// Empty groups are dropped; filler-only fallback works without a makeFiller callback.
{
  const chunks = grouped([group('Empty', []), group('Hero', [unit('Hero', 1, 'H')])], 0, null);
  assert.deepStrictEqual(chunks.map(c => c.label), ['Hero']);
  assert.deepStrictEqual(chunks[0].pages.slice(0, 1), ['H0']);
  assert.ok(chunks[0].pages.slice(1).every(p => p === 'BLANK'));
}

console.log('booklet grouping: 5 checks passed');
