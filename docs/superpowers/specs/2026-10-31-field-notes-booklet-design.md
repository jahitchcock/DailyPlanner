# Field Notes size + saddle-stitch booklet layout

## Goal
Add a Field Notes planner size (89 × 140 mm, 3.5 × 5.5 in) and a "Booklet (fold & staple)" tiling mode that imposes pages for saddle-stitch binding (staple at the fold), with optional splitting into multiple booklets (signatures).

## 1. Size: `Field Notes`
- Add `FieldNotes: { w: 89, h: 140 }` to `SIZES` in `js/planner.js` and an option in the planner-size select in `index.html` (label "Field Notes").
- Paper options are filtered by the existing `fits`/`twoUp` logic. A5, A4 and Letter landscape hold two pages side by side.
- `validateSizes` toggles `body.size-fieldnotes` (as it does `size-mini`).
- CSS: a mirrored gutter of about 6 mm on the fold side, alternating left/right on recto/verso pages. No punch-guide dots and no 19 mm binding margin.

## 2. Layout: "Booklet (fold & staple)" tile option
- New option beside 2-up/4-up. It works with any size and uses the rotated landscape sheet sizing of 2-up (`applySizes`, `twoUp`/`tileAllows`).
- Pages are padded with `blankPage()` to a multiple of 4 (one sheet = 4 pages).
- Imposition per physical sheet, for n padded pages and sheet k = 0..n/4-1:
  - Front: `[n-1-2k, 2k]` (0-indexed page list)
  - Back: `[2k+1, n-2-2k]`
- Print duplex, flip on short edge.
- The existing duplex and facing-layout ordering is kept. Padding is appended at the end, so the thanks/daily pairing is unchanged.

## 3. Signatures
- New number input "Sheets per booklet" (default 4, giving 16 pages), shown only when Booklet is selected. 0 or blank means a single booklet.
- The page list is chunked per signature. Each chunk is padded to a multiple of 4 and imposed independently.
- A small "Booklet i of N" label sits on the first sheet of each signature, outside the page area, so the stack can be sorted.
- The note under the paper select reports totals, e.g. "3 booklets, 12 sheets, 48 pages (2 blank)".

## 4. Code touchpoints
- `js/planner.js`: new `layoutBooklet(pages, sheetsPerSig)`, a booklet branch in `generate`'s tiling code, and updates to `validateSizes`/`applySizes`/`tileAllows`. Structure follows `tilePages` and `layoutFourUpDuplex`.
- `index.html`: tile option and signature input.
- `styles/planner.css`: `size-fieldnotes` gutter rules and the booklet label.

## 5. Verification
No test suite exists, so:
- A console check that `layoutBooklet` produces the expected order: 8 pages, and 16 pages split into 2 signatures of 8.
- Visual check in the browser: Field Notes plus Booklet on A5 and Letter landscape, with the print preview showing the correct front/back pairing.

## Out of scope
Cover pages. Crop and fold marks.
