# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A browser-based "Paper Planner Generator": a no-build, no-dependency static site that generates printable planner pages (monthly/weekly/daily plus journal and Skill Tree insert pages) for a date range, sized for ring-binder inserts (Mini 81×120 mm default, A6/A5/A4/Letter). Output is printed or saved to PDF from the browser. There is no package.json, test suite, linter, or build step.

## Running

```
node server.js [port]     # static server, default port 365 -> http://localhost:365/
```

`start-planner.vbs` launches the same server hidden (hardcoded paths to this directory and `C:\nvm4w\nodejs\node.exe`). Port 365 may need elevation; use e.g. `node server.js 8365`. Verify UI changes visually in a browser (screenshots in the repo root are earlier previews, untracked).

## Architecture

- `index.html` — the control panel (checkboxes, insert counts, theme/size/tile/duplex selects) **and every page layout as an inline `<template id="tpl-<type>">`**. The files in `templates/` (daily/weekly/monthly) are standalone previews that nothing loads; edit the `<template>` in `index.html` for real changes.
- `js/planner.js` — one IIFE. `clone('<type>')` clones a `tpl-<type>` template; `build*Page` fills it in; `render*` functions loop a date range; `generate(types, start, end, tile, duplex, inserts)` assembles everything into `#pages`.
  - Page types are registered in the `ORDER` array (date-driven layouts, matched to `chk-<type>` checkboxes) and `INSERT_KEYS` (count-driven inserts, matched to `ins-<key>` inputs). Adding a page type means: a `tpl-` template, a control in the panel, a builder/renderer, and registration in these lists (see `docs/superpowers/plans/2026-09-14-new-page-types.md`).
  - Layout modes: plain, duplex (front/back order), 2-up and 4-up tiling (`tilePages`, `layoutFourUpDuplex`, `layoutCutStack`). Duplex 4-up relies on slot parity (verso pages at odd indices, with `fillerPage()`/`blankPage()` padding) so pages land correctly after cutting; the "facing layout" pairs thanks (verso) before daily (recto).
  - Sizing: `SIZES` map, `applySizes`, `validateSizes` (enables/disables Print and toggles `body.size-mini`, which the CSS uses for the 19 mm binding margin and punch-guide dots).
  - Theming: `applyTheme` plus a large custom-theme panel (`buildCustomPanel`, `applyCustom`) that sets the CSS variables.
- `styles/planner.css` — all styles. Themes are `body.theme-*` classes overriding CSS custom properties (`--box-bg`, `--line`, ...); `@page` and `@media print` control print output. Print dialog settings: margins None, background graphics on.
- **About page**: every print (both tabs, every tile/duplex path) gets one "About this book" page (`tpl-about`, `aboutPage()` in planner.js) with the project link and a QR code. It is appended after the content and before padding, so it usually takes a filler slot. The QR is a precomputed matrix (`PROJECT_QR`, version 4-M); if `PROJECT_URL` changes, regenerate the matrix rather than editing it by hand.
- **Tabs**: the control panel has a Planner | Pocket Dungeon tab strip (`.tab-pane[data-pane]`, last tab saved in localStorage). Theme, size, paper, tile and duplex controls are shared by both tabs. The planner's filler select is hidden on the Pocket Dungeon tab, which has its own (`pd-filler`, default dice tables).
- `js/pocket-dungeon.js` — Pocket Dungeon 2.0 hero creator and printable adventure pages (Hero, Trappings, Dungeon Log, DUN-GEN tables, maps, profession, spells, treasure, how-to-play). Rules data lives at the top of the file. Hero state is saved in localStorage (`pocket-dungeon-hero`). It builds pages from `tpl-pd` and hands them to planner.js's `layoutPages()`, which reuses the 2-up, 4-up, duplex and booklet layouts. `js/pocket-dungeon-expansions.js` holds data only: the quests (added to `PACKAGES` as tier 0, with points of interest keyed to room numbers) and the Pocket Tome of Equipment. Quests are Gilmour's PDQ1-2 (PD 1.0 stats, their own treasure tables) plus ten original Tavern Board quests TB1-TB10 (`native: true`, a recommended `tier`, PD 2.0 tier stat lines, standard or Tome treasure). Both were written for PD 1.0, so their stats are kept as published. The panel also has a short (22-room) dungeon length, HP/AP tracker and dice-table pages, and an on-screen dice, room and treasure roller (`#pd-roller`; its events never trigger a regenerate). The optional **Full Rulebook** (`bookChapters()`) restates the rules in its own words and builds its tables from the same data arrays, so it can't drift from the reference pages. **Adventures** prints a Dungeon Log and maps for the chosen package, the whole tier, or all 13 packages, plus an Adventure Path checklist. Reference pages are **paginated by measurement** (`flow()` puts all remaining blocks on a page, lays it out once, and moves everything from the first overflowing block onward to the next page), so planner.js re-runs the generator when the size, theme or web fonts change. Extra pages (Notes, Dot grid, Grid, Drawing; `extraPage()`) go at the end of the book. `generate()` passes `layoutPages()` a `makeFiller` callback, which pads the book to the multiple the sheet layout needs while the pages are still mounted, so dice filler pages can measure. With booklet tiling, pages are measured with the `fn-recto` gutter already applied (Field Notes adds 11 mm), and `layoutBooklet` resets the recto/verso classes.
- `docs/superpowers/{specs,plans}/` — design specs and plans per feature (mini size, new page types, skill tree journal); consult the relevant spec before changing those features.
