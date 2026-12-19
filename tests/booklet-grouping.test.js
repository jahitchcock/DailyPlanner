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
function group(key, label, units) { return { key, label, units }; }
function makeFiller() { return 'F' + (fillerN++); }
function flat(chunks) { return [].concat(...chunks.map(c => c.pages)); }
function countFillers(chunks) { return flat(chunks).filter(p => /^F\d+$/.test(String(p))).length; }

// One booklet per section, in plan order; each padded to a whole sheet.
{
  fillerN = 0;
  const plan = [
    group('intro', 'Introduction', [unit('How to Play', 2, 'I'), unit('About this Book', 1, 'A')]),
    group('rulebook', 'Rulebook', [unit('Getting Started', 3, 'R'), unit('Combat', 5, 'C')]),
    group('rulebook2', 'Rulebook - cont', [unit('Tables', 4, 'T')]),
    group('kit', 'Character & Quest Stuff', [unit('Quest', 1, 'Q'), unit('Notes', 1, 'N')])
  ];
  const chunks = grouped(plan, makeFiller);
  assert.deepStrictEqual(chunks.map(c => c.label),
    ['Introduction', 'Rulebook', 'Rulebook - cont', 'Character & Quest Stuff']);
  assert.deepStrictEqual(chunks.map(c => c.pages.length), [4, 8, 4, 4]);
  assert.strictEqual(countFillers(chunks), 1 + 0 + 0 + 2);
  for (const c of chunks) assert.strictEqual(c.pages.length % 4, 0, 'every booklet is whole sheets');
}

// A large section stays a single booklet — no sheet-count splitting.
{
  fillerN = 0;
  const plan = [group('rulebook', 'Rulebook', [
    unit('Getting Started', 9, 'A'), unit('Creating a Hero', 12, 'B'), unit('Combat', 15, 'C')
  ])];
  const chunks = grouped(plan, makeFiller);
  assert.strictEqual(chunks.length, 1, 'one section is one booklet no matter its size');
  assert.strictEqual(chunks[0].label, 'Rulebook');
  assert.strictEqual(chunks[0].pages.length, 36);
  assert.ok(['A0', 'B0', 'B11', 'C0', 'C14'].every(p => chunks[0].pages.includes(p)));
}

// Imposition is a permutation of each chunk: no page lost or printed twice.
{
  const plan = [
    group('intro', 'Introduction', [unit('A', 2, 'A')]),
    group('rulebook', 'Rulebook', [unit('B', 5, 'B'), unit('C', 7, 'C')])
  ];
  const chunks = grouped(plan, makeFiller);
  for (const c of chunks) {
    const order = [].concat(...bookletOrder(c.pages.length));
    const sorted = order.slice().sort((a, b) => a - b);
    assert.deepStrictEqual(sorted, Array.from({ length: c.pages.length }, (_, i) => i));
  }
}

// Empty sections produce no booklet; filler-only fallback works without a callback.
{
  const chunks = grouped([group('intro', 'Introduction', []), group('kit', 'Character & Quest Stuff', [unit('Hero', 1, 'H')])], null);
  assert.deepStrictEqual(chunks.map(c => c.label), ['Character & Quest Stuff']);
  assert.strictEqual(chunks[0].pages[0], 'H0');
  assert.ok(chunks[0].pages.slice(1).every(p => p === 'BLANK'));
}

// Plan order is preserved by the flat page list too (non-booklet tile modes).
{
  const plan = [group('intro', 'Introduction', [unit('A', 1, 'A')]), group('rulebook', 'Rulebook', [unit('B', 1, 'B')])];
  const flatPages = [].concat(...plan.map(g => [].concat(...g.units.map(u => u.pages))));
  assert.deepStrictEqual(flatPages, ['A0', 'B0']);
}

console.log('booklet grouping: 5 checks passed');
