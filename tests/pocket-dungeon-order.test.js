/* End-to-end-ish check of Pocket Dungeon page order and booklet grouping.
   No jsdom/build step in this repo, so a tiny DOM shim loads the real scripts and runs
   PocketDungeon.generate() with a real layoutPages() extracted from planner.js.
   Run: node tests/pocket-dungeon-order.test.js */

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const plannerSrc = fs.readFileSync(path.join(root, 'js', 'planner.js'), 'utf8');

function extract(src, name) {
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

// --- minimal DOM ---------------------------------------------------------------
class FakeNode {
  constructor(tag) {
    this.tagName = (tag || 'div').toUpperCase();
    this.children = [];
    this.attrs = {};
    this._classes = new Set();
    this.style = {};
    this._text = '';
    this._html = '';
    this.value = '';
    this.hidden = false;
    const self = this;
    this.classList = {
      add: function () { for (const c of arguments) self._classes.add(String(c)); },
      remove: function () { for (const c of arguments) self._classes.delete(String(c)); },
      contains: function (c) { return self._classes.has(c); },
      toggle: function (c, on) {
        if (on === undefined) on = !self._classes.has(c);
        on ? self._classes.add(c) : self._classes.delete(c);
        return on;
      }
    };
  }
  get className() { return [...this._classes].join(' '); }
  set className(v) { this._classes = new Set(String(v || '').split(/\s+/).filter(Boolean)); }
  get innerHTML() { return this._html; }
  set innerHTML(v) { this._html = String(v); this.children = []; }
  get textContent() { return this._text; }
  set textContent(v) { this._text = String(v); }
  get clientWidth() { return 200; }
  get clientHeight() { return 300; }
  getBoundingClientRect() { return { top: 0, left: 0, right: 200, bottom: 300, width: 200, height: 300 }; }
  appendChild(n) { this.children.push(n); n.parentNode = this; return n; }
  removeChild(n) { const i = this.children.indexOf(n); if (i >= 0) this.children.splice(i, 1); return n; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] === undefined ? null : this.attrs[k]; }
  hasAttribute(k) { return this.attrs[k] !== undefined; }
  querySelector(sel) {
    if (!this._sel) this._sel = {};
    if (!this._sel[sel]) {
      const n = new FakeNode('div');
      if (sel === '.page') n.className = 'page';
      this._sel[sel] = n;
    }
    return this._sel[sel];
  }
  querySelectorAll() { return []; }
  cloneNode() {
    const n = new FakeNode(this.tagName);
    n._classes = new Set(this._classes);
    n._html = this._html;
    n._text = this._text;
    return n;
  }
  addEventListener() {}
}

const byId = {};
const doc = {
  body: new FakeNode('body'),
  createElement: tag => new FakeNode(tag),
  createDocumentFragment: () => new FakeNode('fragment'),
  addEventListener() {},
  querySelector: () => new FakeNode('div'),
  getElementById(id) {
    if (!byId[id]) {
      byId[id] = new FakeNode('div');
      if (id.indexOf('tpl-') === 0) byId[id].content = new FakeNode('div');
      if (id === 'tile') byId[id].value = '';
      if (id === 'sheets-per-sig') byId[id].value = '4';
    }
    return byId[id];
  }
};

global.window = global;
global.document = doc;
global.localStorage = { getItem: () => null, setItem() {} };

vm.runInThisContext(fs.readFileSync(path.join(root, 'js', 'pocket-dungeon-expansions.js'), 'utf8'), { filename: 'pocket-dungeon-expansions.js' });
vm.runInThisContext(fs.readFileSync(path.join(root, 'js', 'pocket-dungeon.js'), 'utf8'), { filename: 'pocket-dungeon.js' });

// --- 1. page order + section plan ---------------------------------------------
const st = PocketDungeon._state();
st.pages = { hero: true, gear: true, log: true, dungen: true, prof: true, spells: true, treasure: true, rules: true, book: true, tracker: true };
st.dice = 1; st.notes = 1; st.dots = 0; st.grid = 0; st.draw = 0;
st.logs = 'all'; st.tome = true;

const mount = new FakeNode('div');
let captured = null;
PocketDungeon.generate(mount, function (pages, makeFiller, plan) {
  captured = { pages, makeFiller, plan };
  return 'test';
}, function () {});

assert.ok(captured && captured.plan, 'layout received a section plan');
const { pages, plan } = captured;
assert.deepStrictEqual(plan.map(g => g.key), ['start', 'adventure', 'reference', 'extras']);
assert.deepStrictEqual(plan[0].units.map(u => u.label), ['How to Play', 'Hero', 'Trappings', 'HP/AP Tracker']);
assert.strictEqual(plan[1].units[0].label, 'Adventure Path');
assert.ok(plan[1].units.length > 2, 'one unit per dungeon, plus the path');
assert.ok(plan[2].units.some(u => u.label === 'DUN-GEN Tables'));
assert.ok(plan[2].units.some(u => /^Rulebook/.test(u.label)));
assert.ok(!plan[3].units.some(u => /Rulebook/.test(u.label)), 'rulebook stays out of extras');

function cls(p, c) { return p.classList.contains(c); }
assert.ok(cls(pages[0], 'pd-rules'), 'rules print first');
assert.ok(cls(pages[1], 'pd-hero'));
assert.ok(cls(pages[2], 'pd-gear'));
assert.ok(cls(pages[3], 'pd-tracker'));
const firstDice = pages.findIndex(p => cls(p, 'pd-dice-page'));
const firstQuest = pages.findIndex(p => cls(p, 'pd-quest'));
const firstBook = pages.findIndex(p => cls(p, 'pd-book'));
assert.ok(firstQuest < firstDice, 'dice tables sit with the reference, behind the adventures');
assert.ok(firstBook > firstQuest, 'rulebook is behind the adventures');
assert.ok(cls(pages[pages.length - 1], 'pd-extra-page'), 'writing pages come last');

// --- 2. layoutPages imposes the plan into logical booklets --------------------
const helpers = ['bookletOrder', 'groupedBookletChunks', 'makeSheet', 'slotFor', 'blankPage',
  'imposeBookletChunks', 'layoutBooklet', 'layoutPages'].map(n => extract(plannerSrc, n)).join('\n');
const api = new Function(
  'document', '_fillerIdx', 'aboutPage', 'fillerPage', 'layoutFourUpDuplex',
  'layoutCutStack', 'tileFourUp', 'tilePages',
  helpers + '\nreturn { layoutPages, groupedBookletChunks };'
)(doc, 0,
  () => { const p = new FakeNode('div'); p.className = 'page about'; return p; },
  () => new FakeNode('div'), () => {}, () => {}, () => {}, () => {}
);

const out = new FakeNode('div');
let fillerCount = 0;
const makeFiller = () => {
  fillerCount++;
  const p = new FakeNode('div');
  p.className = 'page pd-extra-page';
  out.appendChild(p);   // the real callback mounts the page so it can measure
  return p;
};
const note = api.layoutPages(out, pages, 'booklet', false, makeFiller, plan);
assert.ok(/grouped by section/.test(note), 'status reports grouped booklets');

function collectPages(node, acc) {
  node.children.forEach(c => { if (c.classList.contains('page')) acc.push(c); collectPages(c, acc); });
  return acc;
}
const mounted = collectPages(out, []);
const originals = new Set(pages);
assert.strictEqual(mounted.length, originals.size + fillerCount, 'every page mounted exactly once');
assert.strictEqual(new Set(mounted).size, mounted.length, 'no page printed twice');
function insideSheet(n) {
  for (let p = n; p; p = p.parentNode) if (p.classList && p.classList.contains('sheet')) return true;
  return false;
}
assert.ok(mounted.every(insideSheet), 'no loose filler pages outside the imposed sheets');
assert.ok(originals.size <= mounted.length);
const labels = [];
function collectLabels(node) {
  node.children.forEach(c => { if (c.classList.contains('sig-label')) labels.push(c.textContent); collectLabels(c); });
}
collectLabels(out);
assert.ok(labels.some(t => /^Start Here/.test(t)), 'start booklet labelled');
assert.ok(labels.some(t => /^Adventure/.test(t)), 'adventure booklet labelled');
assert.ok(labels.some(t => /^Reference/.test(t)), 'reference booklet labelled');
assert.ok(out.children.filter(c => c.classList.contains('sheet')).length >= 2, 'multiple stapled booklets');

console.log('pocket dungeon order + booklet grouping: checks passed');
