# Pocket Dungeon Adventure Generator — Design

Date: 2026-12-18
Status: approved in brainstorming, awaiting spec review

## Goal

Generate Pocket Dungeon 2.0 quests that are coherent, printable and reproducible, with enough
variety to feel endless, scaled to the hero's tier so they are neither trivial nor unwinnable.
A generated quest prints and plays exactly like the hand-written Tavern Board quests (TB1–TB10).

## Hard constraints

- **Deployed on GitHub Pages; everything runs in the visitor's browser.** No server code, no build
  step, no npm packages, no external CDNs, no network calls except fetching this site's own JSON.
- Plain ES5-style JavaScript like the rest of the project (IIFE modules, no modules/bundler).
- Content lives in plain JSON files that a non-programmer can extend.
- Same code in → same quest out, on any browser.

## What every quest shares (the skeleton)

Derived from PDQ1–2 and TB1–10:

| Part | Description |
|---|---|
| Hook | Who asks, what went wrong, what they pay |
| Goal | Kill the boss, sometimes with a precondition |
| Objective mechanic | One of: collect, destroy, rescue/escort, carry, stealth/alarm, race, seal, hunt |
| Payoff link | How completing the objective changes the boss fight |
| Bonus | Optional extra goal for gold or loot |
| Environment rule | 0–1 hazard over a room range |
| Monsters | 3 minion bands + boss on the tier stat lines, each with a flavour ability |
| Points of interest | 4–6 numbered rooms: objectives, rest, test, ambush, loot, lore; room 30 = boss |
| Scaling | Tier sets stat lines, hazard numbers and boss-room Bonus Rating |

## Architecture

```
data/adventures/
  themes.json      settings: id, tags, place-name parts, descriptive words, allowed monster families
  monsters.json    minion families: tags, 3 band names, ability pool (Att-roll effects)
  bosses.json      boss archetypes: tags, name/title patterns, abilities by minimum tier
  objectives.json  objective patterns: target count by difficulty, room spreads, boss payoff,
                   bonus options, text templates
  hazards.json     environment rules: tags, room range, tier-scaled numbers, text
  rooms.json       point-of-interest types: rest, test, ambush, loot, lore, shrine, ...
  npcs.json        patrons: role, name parts, personality, offer
  text.json        slot grammar: hooks, motives, twists, flavour lines, rewards
  scaling.json     tier stat lines + Story/Normal/Hard adjustments + guard-rail limits
js/adventure-gen.js   pure generator, no DOM: generate(code, content) -> quest | chain
```

- `adventure-gen.js` exposes `AdventureGen = { load, generate, parseCode, newCode, validate }`.
  `load()` fetches the JSON files once (`fetch` of relative URLs, works on GitHub Pages and the
  local :365 server) and returns a Promise of the content object.
- `generate()` returns quest objects in the existing format used by
  `pocket-dungeon-expansions.js` (`id, code, name, native: true, tier, intro, setup, dungen: [],
  m, pois, treasure: []`), so the Quest page, Dungeon Log, room markers and roller need no
  changes. A chain returns `{ chain: true, title, quests: [...] }`.
- `pocket-dungeon.js` adds the controls, calls the generator, and appends the result to
  `PACKAGES` as a tier-0 quest (replacing any previous generated entry).
- The Node test can `require()` the generator and read the JSON from disk, because the generator
  takes the content object as an argument and never touches the DOM.

## Quest codes and randomness

- Format `XXX-XXX` from a 31-character alphabet without look-alikes (no 0/O, 1/I/L):
  31^6 ≈ 8.9 × 10^8 values.
- The code packs tier (3) × difficulty (3) × chain length (1, 3, 4, 5: 4) = 36 settings, leaving
  about 24 million seeds per setting.
- A small seeded PRNG (mulberry32) seeded from the code drives every choice. Each quest in a
  chain uses a sub-seed derived from the chain code plus its index.
- Selection order is fixed so the same code always gives the same quest. Adding content to the
  JSON may change what an old code produces; this is acceptable and noted in the UI help.

## Generation pipeline

Each step draws only from entries whose tags fit the choices already made.

1. **Theme** — sets place names, descriptive words, allowed monster families.
2. **Monster family** — 3 bands (weak/mid/strong), 0–1 ability each from the family pool.
3. **Boss** — archetype matching the theme; generated name + title; 1–3 signature abilities,
   with nastier entries unlocked at higher tiers.
4. **Objective** — one pattern; target count N by difficulty (Story 2, Normal 3, Hard 4); rooms
   placed in fixed spreads (early/mid/late); defines the boss payoff (e.g. +2 Def per target left).
5. **Hazard** — 0–1 rule over a room range with tier-scaled numbers.
6. **Points of interest** — always one rest/heal room before room 20, then 2–3 picks (ambush,
   test, lore, loot, shrine) on free room numbers. Room 30 is always the boss. No room number
   is used twice.
7. **Patron and story** — quest giver (role, name, personality), motive, hook, reward, a bonus
   objective that fits the objective type, optional twist (~25%).
8. **Text** — the slot grammar fills `intro`, `setup` lines and point-of-interest text.

## Scaling (`scaling.json`)

- Tier picks the base stat lines, matching the standard packages: Tier 1 minions Def 9/10/11,
  boss Def 12–13, HP 12; Tier 2 minions 11/12/13, boss 16, HP 16–18; Tier 3 minions 17, boss 19,
  HP 20–30. Attack ranges and damage follow the same tables.
- Difficulty dial:

  | Setting | Monster Def | Monster HP | Objectives | Hazard | Extra |
  |---|---|---|---|---|---|
  | Story | −1 | −2 | 2 | none or mild | +1 rest room |
  | Normal | tier | tier | 3 | normal | — |
  | Hard | +1 | +2 | 4 | full | +1 ambush room, boss +1 ability |

- Boss-room loot: +1 / +2 / +3 Bonus Rating by tier.
- Guard rails (final clamp): Def 2–20, HP 1–40, damage 1–12, no hazard dealing more than 25% of
  the tier's typical Max HP per room (typical Max HP per tier is listed in `scaling.json`), at most 4 objectives, at least one rest room.

## Chains

- 3, 4 or 5 quests from one code: shared region and patron; quest 1's boss is a lieutenant; one
  named villain is foreshadowed in lore rooms and is the last quest's boss.
- Tier starts at the chosen hero tier and rises by one every two quests, capped at 3
  (from Tier 1: 3 quests = 1, 1, 2; 5 quests = 1, 1, 2, 2, 3; from Tier 2: 2, 2, 3, 3, 3).
- Prints as an Adventure Path checklist followed by each quest's pages, reusing the campaign layout.

## Controls (Pocket Dungeon tab, Dungeon row)

- The Tier select gains **Random quest**. Choosing it shows: Hero tier (1/2/3), Difficulty
  (Story/Normal/Hard), Chain (Single, 3, 4, 5), a Code field and a **🎲 New quest** button.
- Typing a code reproduces that quest. The code is saved with the other Pocket Dungeon settings.
- A one-line preview shows the result (title, patron, goal, tier, difficulty) so the user can
  re-roll before printing.
- The on-screen roller works on generated quests automatically.

## Error handling

- JSON fails to load (opened via `file://`, missing or broken file): the Random quest option is
  disabled with the note "Adventure generator needs the page served (:365 or GitHub Pages)."
  The rest of the tab keeps working.
- Invalid code: inline message; the last good quest stays shown.
- `validate(content)` at load: every referenced tag exists, every band has stats for all three
  tiers, every template slot has a source. Problems are logged to the console and the bad entry
  is skipped rather than breaking generation.

## Testing

- `tests/adventure-gen.test.js` (Node, no dependencies, run with `node`):
  - determinism: the same code gives an identical quest;
  - 10,000-code sweep across tier × difficulty × chain: no empty strings, no unfilled `{slots}`,
    no NaN/undefined, room numbers 1–30 and unique, all stats inside the guard rails;
  - difficulty ordering: on average, Hard monster stats ≥ Normal ≥ Story per tier;
  - variety: 1,000 sampled quests give at least 950 distinct title + intro pairs;
  - `validate()` passes on the shipped content.
- Browser check: each tier at Mini and Letter, no overflow, roller works, chain prints its
  Adventure Path.

## Content targets (first pass)

12 themes, 16 monster families, 14 boss archetypes, 8 objective patterns, 12 hazards,
20 point-of-interest types, 40 patrons, 150+ text fragments. All original writing.

## Out of scope

In-app content editor, online sharing of codes, AI-written text, generated maps.
