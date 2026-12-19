/* Pocket Dungeon 2.0 — hero creator + printable adventure pages.
   Rules data transcribed from "Pocket Dungeon 2.0" (original game by Jonathan Gilmour,
   2.0 revision by Matt Mason). Pages use the planner's themes, sizes and tile modes;
   planner.js calls PocketDungeon.generate() when the Pocket Dungeon tab is active. */
(function (global) {
  'use strict';

  // ================= Rules data =================
  var ATTRS = ['str', 'agi', 'wil'];
  var ATTR_NAME = { str: 'Strength', agi: 'Agility', wil: 'Willpower' };

  // choice: race lets the player pick +1 to Agility or Willpower.
  var RACES = {
    human:    { name: 'Human',    tag: 'the base race',            mods: {}, hp: 0 },
    elf:      { name: 'Elf',      tag: 'the noble forestral race', mods: {}, hp: -3, choice: true },
    halfelf:  { name: 'Half Elf', tag: 'the versatile race',       mods: {}, hp: -3, note: '+1 extra Fudge Point per 10 monsters defeated' },
    dwarf:    { name: 'Dwarf',    tag: 'the stalwart race',        mods: { agi: -1 }, hp: 3 },
    gnome:    { name: 'Gnome',    tag: 'the tinkering race',       mods: { str: -1 }, hp: -3, choice: true, note: '+1 Bonus Rating at the start of every dungeon' },
    halfling: { name: 'Halfling', tag: 'the nimble race',          mods: { agi: 1, str: -1 }, hp: 0 },
    halforc:  { name: 'Half Orc', tag: 'the brutish race',         mods: { str: 1, wil: -2 }, hp: 3 }
  };
  var RACE_ORDER = ['human', 'elf', 'halfelf', 'dwarf', 'gnome', 'halfling', 'halforc'];

  // weapons: starting weapons this profession may wield (strength is checked separately).
  // spells: max memorized (0 = cannot cast). scrolls: may use scrolls.
  var PROFS = {
    warrior: {
      name: 'Warrior', tag: 'A heavily armed combatant who relies on their weapons, armor, and combat abilities',
      hp: 10, rec: ['str'], spells: 0, scrolls: false,
      weapons: ['hammer', 'sword', 'bow', 'mace', 'dagger'],
      restrict: ['May not use spells or scrolls', 'May use all armor, shields, and weapons'],
      abilities: [
        ['Bash', '1', 'Roll d6 (+1 per 3 Strength). Open a locked door or chest on 5+.'],
        ['Drive Back', '1', 'Roll d6 (+1 per 3 Strength). On 5+, push all monsters from an adjacent square 1 square and move into it.'],
        ['Precision Strike', '1', 'Your attack(s) this round get +2H and −1D.'],
        ['Knockdown', '1', 'Knock one adjacent opponent down; it takes no action this round. Not on bosses.'],
        ['Whirlwind', '4', 'Attack all adjacent enemies with one combat roll against the highest Def. If it succeeds, all are hit.'],
        ['Battle Cry', '2', 'All monsters attacking you get a +1 penalty to their Att rolls for the rest of combat.'],
        ['Flurry of Blows', '4', 'Make twice your normal number of attacks this turn.']
      ]
    },
    thief: {
      name: 'Thief', tag: 'An agile rogue who specializes in blades, stealth, and bypassing locks & traps',
      hp: 8, rec: ['agi'], spells: 0, scrolls: true,
      weapons: ['hammer', 'sword', 'bow', 'mace', 'dagger'],
      restrict: ['May not use spells, but may use scrolls', 'Cloth, leather, and Mithril Armor only', 'Buckler shields only',
        '1-handed weapons, Bladed Bracers, bows and Elven Bows only'],
      abilities: [
        ['Pick Lock', '1', 'Roll d6 (+1 per 3 Agility). Open a locked door or chest on 5+.'],
        ['Disarm Trap', '1', 'Roll d6 (+1 per 3 Agility). Remove a trap from a door or chest on 5+.'],
        ['Sneak', '1', 'At the start of combat, roll d6 (+1 per 3 Agility) for each monster whose LOS you pass; 5+ succeeds. On a fail you must fight and may not sneak in this room again. Ends on attacking or leaving the room.'],
        ['Blinding Dust', '1', 'One adjacent enemy gets a +1 penalty to all its Att rolls for the rest of combat.'],
        ['Tumble', '3', 'Roll d6 (+1 per 3 Agility). On 5+, dodge 1 successful attack from a single monster, ignoring all damage and effects.'],
        ['Blade Flurry', '3', 'Attack each adjacent enemy with your normal attacks (a roll for each). Needs sword, dagger or Bladed Bracers.'],
        ['Backstab', '2', 'While Sneak is active, a hit on an adjacent enemy deals double damage. Needs sword, dagger or Bladed Bracers. Ends Sneak.']
      ]
    },
    wizard: {
      name: 'Wizard', tag: 'An expert in magecraft and the art of spellcasting',
      hp: 6, rec: ['wil'], spells: 3, scrolls: true,
      weapons: ['hammer', 'sword', 'mace', 'dagger'],
      restrict: ['May use spells (max 3 memorized) and scrolls', 'Cloth and Mithril Armor only', 'May not use shields',
        '1-handed weapons and the Archmage\u2019s Staff only'],
      abilities: [
        ['Dark Rituals', '0', 'Sacrifice 4 HP to recover 4 AP.'],
        ['Spell Recall', '1', 'Swap one memorized spell for one from your spell book during combat.'],
        ['Empower Spell', 'varies', '+1 damage (D) to your next spell for every 2 AP spent.'],
        ['Heighten Spell', '1', 'Double the range (R) or the Hit (H) value of your next spell.'],
        ['Ethereal Link', '4', 'Regenerate 2 AP at the end of each round. Ends at end of combat or if you do anything but cast spells.'],
        ['Ethereal Shield', '4', 'Block 1 successful attack from a single monster, ignoring all damage and effects.'],
        ['Ethereal Mist', '4', 'All monsters attacking you get a +1 penalty to their Att rolls for the rest of combat.']
      ]
    },
    ranger: {
      name: 'Ranger', tag: 'A combatant skilled in ranged attacks, spellcasting, and controlling the field of combat',
      hp: 8, rec: ['agi', 'wil'], spells: 1, scrolls: true,
      weapons: ['hammer', 'sword', 'bow', 'mace', 'dagger'],
      restrict: ['May use spells (max 1 memorized) and scrolls', 'Cloth, leather, and Mithril Armor only', 'Buckler and heater shields only',
        '1-handed weapons, bows and Elven Bows only'],
      abilities: [
        ['Quick Strike', '1', 'Move and attack this round.'],
        ['Aimed Shot', '1', 'Your attack(s) this round get +2H. Needs a bow or Elven Bow.'],
        ['Strider\u2019s Legs', '1', '+2 Movement for the rest of the turn.'],
        ['Cripple', '1', 'Halve the target\u2019s Move. If already 1, it moves only every other turn.'],
        ['Set Trap', '2', 'Spike trap in 1 adjacent square until end of combat. Monsters avoid it if possible, else each takes 2 damage entering it.'],
        ['Triple Shot', '3', 'Make 3 attacks this round, each at −1 to the combat roll. Needs a bow or Elven Bow.'],
        ['Focused Speed', '4', 'Double your Agility for the rest of the turn.']
      ]
    },
    cleric: {
      name: 'Cleric', tag: 'A champion of blunt weapons, heavy armor, and divine abilities',
      hp: 8, rec: ['str', 'wil'], spells: 0, scrolls: true,
      weapons: ['hammer', 'mace'],
      restrict: ['May not use spells, but may use scrolls', 'May use all armor and shields', 'Hammer, mace, and warhammer only'],
      abilities: [
        ['Heal', '4', 'Restore 1 HP.'],
        ['Ward of Protection', '4', 'Ignore all damage and effects from one successful monster attack.'],
        ['Divination', '2', 'Roll on the Treasure Type table for a chest before opening it; you may reroll once but must keep the final result.'],
        ['Radiance', '4', 'Roll d6 (+1 per 3 Strength & Willpower). 6+: undead & supernatural monsters retreat 1 square. 8+: one of them is also slain. Skeletons, Zombies, Ghouls, Skeletal Archers, Wights, Nosferatu, Imps, Summoned Shades only; not bosses.'],
        ['Smite', '2', 'Your attack this round gets +2H and +1D.'],
        ['Prayer', '0', 'Take no actions this round to restore 1 AP per 3 points of Strength & Willpower.']
      ]
    },
    barbarian: {
      name: 'Barbarian', tag: 'A combatant of heavy weapons and light armor who delivers devastating attacks',
      hp: 10, rec: ['str', 'agi'], spells: 0, scrolls: false,
      weapons: ['hammer', 'sword', 'bow', 'mace', 'dagger'],
      restrict: ['May not use spells or scrolls', 'Cloth, leather, and Mithril Armor only', 'May use all shields and weapons'],
      abilities: [
        ['Swath of Destruction', '0', 'With a Battle Axe, Warhammer, Pike or Dwarven Axehammer: +1A per 3 Agility.'],
        ['Mighty Blow', '0', 'With a Strength weapon: +1D per 3 Strength.'],
        ['Fury', '1', 'Your attack(s) this round get +2H. Needs a Strength weapon.'],
        ['Berzerker', '0', 'Sacrifice HP: +1 Strength and +1 Agility per HP. Attributes return to normal after combat; the HP stay lost until healed.'],
        ['Back Swing', '2', 'With any R1 weapon, make a second attack on the same target (new combat roll).'],
        ['Bash', '1', 'Roll d6 (+1 per 3 Strength). Open a locked door or chest on 5+.']
      ]
    },
    monk: {
      name: 'Monk', tag: 'An unarmed warrior who uses Ki abilities to defend and attack with great effect',
      hp: 8, rec: ['str', 'agi', 'wil'], spells: 0, scrolls: true,
      weapons: [],
      restrict: ['May not use spells, but may use scrolls', 'Cloth and Mithril Armor only', 'May not use shields or weapons'],
      abilities: [
        ['Ki Defense', '0', '+1A per 3 points of Agility & Willpower while wearing only cloth armor (Mithril dispels it).'],
        ['Unarmed Combat', '0', 'One unarmed attack per round (R1 H1 D1); attack skill is the greater of Agility or Strength.'],
        ['Ki Strike', '0', 'Unarmed: +1H and +1D per 3 points of Strength & Willpower.'],
        ['Ki Speed', '1', '+2 Movement for 1 round.'],
        ['Serpent\u2019s Stance', '4', 'Double your Agility for the rest of the turn.'],
        ['Mountain Stance', '4', 'Double your Strength for the rest of the turn.'],
        ['Fist and Foot', '4', 'Unarmed/Ki Strike attack against each adjacent monster (a roll for each).']
      ]
    }
  };
  var PROF_ORDER = ['warrior', 'thief', 'wizard', 'ranger', 'cleric', 'barbarian', 'monk'];

  // Starting weapons. need = minimum Strength.
  var WEAPONS = {
    hammer: { name: 'Hammer', r: 1, d: 2, h: 0, hnd: 1, skill: 'str', need: 3 },
    sword:  { name: 'Sword',  r: 1, d: 2, h: 0, hnd: 1, skill: 'str', need: 3 },
    bow:    { name: 'Bow',    r: 4, d: 2, h: 0, hnd: 2, skill: 'agi', need: 0 },
    mace:   { name: 'Mace',   r: 1, d: 2, h: 0, hnd: 1, skill: 'str', need: 3 },
    dagger: { name: 'Dagger', r: 1, d: 1, h: 1, hnd: 1, skill: 'agi', need: 0 }
  };
  var WEAPON_ORDER = ['hammer', 'sword', 'bow', 'mace', 'dagger'];

  // [name, cost, rdh-or-null, description]
  var SPELLS = [
    ['Blink', '3 AP', null, 'Hero is teleported to the most recently explored room.'],
    ['Enchant Weapon', '2 AP', null, 'Equipped weapon gains +2H, +2D, or +1H +1D until the end of combat. Stacks.'],
    ['Enfeeble', '2 AP', [2, 0, 0], 'Target monster deals 1 less damage for the rest of combat. Stacks.'],
    ['Enwizen', 'varies', null, '+1 Willpower per 1 AP spent (no extra AP) until the end of the turn.'],
    ['Fear', '2 AP', [2, 0, 0], 'Target monster moves away from you for 3 rounds.'],
    ['Fireball', '3 AP', [2, 4, 0], 'Targets the highest-Def enemy in a square; a hit damages every monster in that square.'],
    ['Frost Bolt', '2 AP', [4, 2, 0], 'Attacks all monsters in a straight line to range 4. Roll against the highest Def.'],
    ['Haste', '3 AP', null, '+2 Movement for 1 turn. Cast in combat: take 3 actions next round.'],
    ['Knock', '1 AP', null, 'Roll d6 (+1 per 3 Willpower). On 5+, open any 1 locked door or chest.'],
    ['Life Drain', 'varies', [1, 1, 0], 'Drain 1 HP from a monster and heal 1 HP per 2 AP spent. Bonus Rating raises D, not healing.'],
    ['Magic Missile', '1 AP', [5, 1, 1], 'Two missiles at the same or two monsters; a combat roll for each.'],
    ['Quicken', 'varies', null, '+1 Agility per 1 AP spent until the end of the turn.'],
    ['Shocking Grasp', '1 AP', [1, 3, 0], 'Electrical damage to a single adjacent monster.'],
    ['Strengthen', 'varies', null, '+1 Strength per 1 AP spent until the end of the turn.'],
    ['Tangle', '2 AP', [4, 0, 0], 'Holds 1 target monster in place; it cannot move for 3 rounds.']
  ];

  // Monster: [name, def, hp, r, m, att, d, special]
  var PACKAGES = [
    { tier: 1, name: 'Humanoids', m: [
      ['Kobolds', 9, 3, 1, 2, '1-2', 2], ['Goblins', 10, 4, 1, 1, '1-2', 3], ['Hobgoblins', 11, 6, 1, 1, '1-2', 4],
      ['Ragnar the Ogre', 13, 12, 1, 2, '1-2', 5, 'Att roll 3-4: boulder throw (R3 D6).']] },
    { tier: 1, name: 'Undead', m: [
      ['Skeletons', 9, 3, 1, 2, '1-2', 2], ['Zombies', 10, 4, 1, 1, '1-2', 3], ['Ghouls', 11, 6, 1, 1, '1-2', 4],
      ['Arkanos the Lich', 12, 12, 3, 1, '1-2', 5, 'Att roll 3-4: summons an undead minion adjacent (d6: 1-2 Skeleton, 3-4 Zombie, 5-6 Ghoul).']] },
    { tier: 1, name: 'Cult', m: [
      ['Cultists', 9, 3, 1, 1, '1-2', 2], ['Fanatics', 10, 4, 1, 2, '1-2', 3], ['Dread Priests', 11, 6, 1, 1, '1-2', 4],
      ['Mozozar the Summoner', 12, 12, 3, 1, '1-2', 5, 'Att roll 3-4: summons an Imp adjacent (Imp: Def10 HP5 R1 M3 Att1-3 D3).']] },
    { tier: 1, name: 'Beast', m: [
      ['Giant Rats', 9, 3, 1, 2, '1-2', 2],
      ['Acidic Slimes', 2, 8, 1, 1, '1-3', 1, 'Att roll 4: splits into 2 slimes, each with \u00bd HP (round up). Slimes ignore the adjacency stacking rule.'],
      ['Owl Bears', 11, 6, 1, 1, '1-2', 4],
      ['Water Elemental', 13, 12, 2, 1, '1-2', 5, 'Att roll 3-4: ice bolt at the hero (R4 D6).']] },
    { tier: 1, name: 'Plumbing the Depths', m: [
      ['Darklings', 9, 3, 1, 2, '1-2', 2], ['Drow', 10, 4, 1, 1, '1-2', 3], ['Drow Lords', 11, 6, 1, 1, '1-2', 4],
      ['Lieutenant Stythe', 13, 12, 1, 1, '1-2', 5, 'Att roll 3-4: hurls a poisoned obsidian blade (R3 D6).']] },
    { tier: 2, name: 'Humanoids', m: [
      ['Kobold Skirmishers', 11, 6, 1, 2, '1-2', 4, '+2 to any # Monsters result of 1 or more.'],
      ['Orcs', 12, 8, 1, 1, '1-2', 5], ['Orc Archers', 13, 8, 4, 2, '1-2', 4],
      ['Murke the Troll', 16, 18, 1, 2, '1-3 ×2', '5 ×2', 'Two claw attacks. Regenerates d6÷2 (round up) HP before each round.']] },
    { tier: 2, name: 'Undead', m: [
      ['Skeletal Archers', 11, 6, 4, 2, '1-2', 4],
      ['Wights', 12, 8, 1, 1, '1-2', 5, 'Hit: Death\u2019s Chill \u2014 hero cannot heal HP until combat ends.'],
      ['Nosferatu', 13, 8, 1, 2, '1-2', 6, '+2 to any # Monsters result of 1 or more.'],
      ['Straud the Vampire', 16, 18, 1, 2, '1-3', 4, 'Each hit drains +1 more HP than the last and heals Straud that much.']] },
    { tier: 2, name: 'Cult', m: [
      ['Cursed Fanatics', 11, 6, 1, 2, '1-2', 4, '+2 to any # Monsters result of 1 or more.'],
      ['Shadow Priests', 12, 8, 3, 1, '1-2', 5],
      ['Summoners', 13, 8, 3, 1, '1-2', 6, 'Round 1, after the hero acts: summons an Imp adjacent (Def10 HP5 R1 M3 Att1-3 D3).'],
      ['Magus the Archdaemyn', 16, 18, 1, 4, '1-3 ×3', '4, 4, 6', 'Two fist attacks (D4) and a tail attack (D6).']] },
    { tier: 2, name: 'Beast', m: [
      ['Giant Spiders', 11, 6, 1, 2, '1-2', 4, 'Att roll 3: poison, 1 HP (ignores armor).'],
      ['Gelatinous Cubes', 2, 10, 1, 1, '1-3', 5, 'Att roll 4: hero is stunned, no actions next round.'],
      ['Basilisks', 13, 8, 1, 2, '1-2', 6, 'Att roll 3: stun (no actions next round). Att roll 4: poison, 1 HP (ignores armor).'],
      ['Fire Elemental', 16, 16, 2, 1, '1-3', 6, 'Att roll 4-5: hurls a fireball (R4 D8).']] },
    { tier: 2, name: 'Plumbing the Depths', m: [
      ['Drow Infiltrators', 11, 6, 1, 2, '1-2', 4, '+2 to any # Monsters result of 1 or more.'],
      ['Arachnid Mounts', 12, 8, 1, 3, '1-2', 5, 'Att roll 3: poison, 1 HP (ignores armor).'],
      ['Drow Archers', 13, 8, 4, 2, '1-2', 4, 'Att roll 3: poison, 1 HP (ignores armor).'],
      ['Drathe the Spiderkeeper', 16, 18, 1, 1, '1-2', 6, 'Att roll 3-4: summons an Arachnid Mount adjacent.']] },
    { tier: 3, name: 'Epic Archmage', m: [
      ['Constructs', 17, 10, 1, 1, '1-3', 6, 'Att roll 4: heals to full HP.'],
      ['Dark Apprentices', 17, 12, 4, 1, '1-3', 6, 'Att roll 4: summons a Construct adjacent.'],
      ['Pyromancers', 17, 14, 4, 1, '1-3', 6, 'Att roll 4: fireball at the hero (R4 D9).'],
      ['Archmage Gravitus', 19, 20, 6, 1, '1-3', 8, 'Att 4: fireball (R4 D12). Att 5: summons a Construct. Att 6: Blinks the hero to the previous room and heals +6 HP.']] },
    { tier: 3, name: 'Epic Dragon', m: [
      ['Empowered Kobolds', 17, 10, 1, 2, '1-3', 6, 'Att roll 4: detonates, slaying itself and dealing 8 damage to the hero.'],
      ['Summoned Shades', 17, 12, 1, 3, '1-3', 6, 'Att roll 4: Drain Life \u2014 1 HP to the hero (ignores armor), heals itself +1.'],
      ['Hatchlings', 17, 14, 3, 1, '1-3', 6, 'Att roll 4: fire breath (R3 D9).'],
      ['Tyrranus the Red Dragon', 19, 30, 2, 2, 'see ↓', 'see ↓', 'Claw, claw (Att1-2 D6); mouth, tail (Att1-3 D6); fire breath (Att1 D10).']] },
    { tier: 3, name: 'Epic Depths', m: [
      ['Drow Priests', 17, 10, 4, 1, '1-3', 6, 'Att roll 4: heals herself to full HP.'],
      ['Mind Flayers', 17, 12, 1, 1, '1-3', 6, 'Att roll 4: psychic attack (R3 D2) ignoring armor.'],
      ['Monstrous Arachnoids', 17, 14, 1, 1, '1-3', 6, 'Att roll 4: webbing \u2014 no move, weapon or spell actions next round.'],
      ['Spiderqueen Lolth', 19, 20, 6, 1, '1-3', 8, 'Att 4: Venom (R4 D4) ignoring armor. Att 5: summons a Drow Priest. Att 6: heals +10 HP.']] }
  ];
  // Expansions (js/pocket-dungeon-expansions.js): quests join PACKAGES as tier 0.
  var EXP = global.PocketDungeonExpansions || { QUESTS: [], TOME: null };
  EXP.QUESTS.forEach(function (q) { PACKAGES.push({ tier: 0, name: q.code + ' ' + q.name + (q.tier ? ' (Tier ' + q.tier + ' hero)' : ''), m: q.m, quest: q }); });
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

  // Dungeon length: standard 30 rooms, or the PocketMod's short 22-room dungeon.
  // Quests always use 30 rooms (their points of interest are keyed to room numbers).
  var LENGTHS = {
    std:   { rooms: 30, bands: ['1\u20139', '10\u201319', '20\u201329', '30'] },
    short: { rooms: 22, bands: ['1\u20137', '8\u201314', '15\u201321', '22'] }
  };
  function lengthFor(pkgIdx) {
    return LENGTHS[PACKAGES[pkgIdx] && PACKAGES[pkgIdx].quest ? 'std' : (state.length === 'short' ? 'short' : 'std')];
  }

  // DUN-GEN + treasure tables: [title, die, rows[[roll, result]], note]
  var DUNGEN = [
    ['Room Size', 'd6', [['1-2', '4 sq'], ['3', '5 sq'], ['4', '6 sq'], ['5', '7 sq'], ['6', '8 sq']], 'Any shape you like'],
    ['# Doors', 'd6', [['1-2', '1'], ['3-5', '2'], ['6', '3']], 'Not counting the way in'],
    ['# Monsters', 'd8', [['1', '0'], ['2-3', '1'], ['4-5', '2'], ['6-7', '3'], ['8', '4']], 'Room 30: the boss alone'],
    ['# Chests', 'd8', [['1-2', '0'], ['3-5', '1'], ['6-7', '2'], ['8', 'SR']], 'SR = Special Room'],
    ['Locks & Traps', 'd6', [['1-3', 'Unlocked'], ['4-5', 'Locked'], ['6', 'Trapped']], 'Each chest, and each door after the first'],
    ['Loot Check', 'd6', [['\u2264 #M', '1 treasure'], ['> #M', 'nothing']], '#M = monsters slain here'],
    ['Treasure Type', 'd8', [['1-2', 'Weapon (W)'], ['3', 'Exotic (XW)'], ['4-5', 'Armor (A)'], ['6', 'Potion (P)'], ['7', 'Scroll (S)'], ['8', 'Magic Item (MI)']], 'Per loot check & chest']
  ];
  var SPECIAL_ROOMS = [
    ['1', 'Healing Font', 'After combat, drink to restore HP to max. Return to use again (3 uses total).'],
    ['2', 'Altar of Blessing', 'After combat, use once for +1 Bonus Rating.'],
    ['3', 'Armory', 'After combat, roll once each on the W, A and XW tables.'],
    ['4', 'Alchemy Lab', 'After combat, roll 3 times on the Potion table.'],
    ['5', 'Library', 'After combat, roll 3 times on the Scroll table.'],
    ['6', 'Arcane Forge', 'After combat, roll twice on the Magic Item table.']
  ];
  var TREASURE = [
    ['Weapon (W)', 'd8', [
      ['1', 'Hammer', 'R1 D2 H0 · 1H · STR · needs 3 STR'], ['2', 'Sword', 'R1 D2 H0 · 1H · STR · needs 3 STR'],
      ['3', 'Dagger', 'R1 D1 H1 · 1H · AGI'], ['4', 'Battle Axe', 'R1 D3 H0 · 2H · STR · needs 5 STR'],
      ['5', 'Bow', 'R4 D2 H0 · 2H · AGI'], ['6', 'Mace', 'R1 D2 H0 · 1H · STR · needs 3 STR'],
      ['7', 'Warhammer', 'R1 D3 H0 · 2H · STR · needs 5 STR'], ['8', 'Pike', 'R2 D2 H0 · 2H · STR · needs 5 STR']]],
    ['Exotic Weapon (XW)', 'd6', [
      ['1', 'Bladed Bracers', 'R1 D1 H1 · 2H · AGI · attack twice; if both hit, +1D each'],
      ['2', 'Double Glaive', 'R1 D1 H1 · 2H · STR · needs 3 STR · attack twice; if both hit, +1D each'],
      ['3', 'Whip', 'R2 D1 H0 · 1H · STR · needs 3 STR'], ['4', 'Elven Bow', 'R4 D3 H1 · 2H · AGI'],
      ['5', 'Dwarven Axehammer', 'R1 D3 H2 · 2H · STR · needs 5 STR'], ['6', 'Wand', 'R3 D1 H1 · 1H · WIL']]],
    ['Armor & Shield (A)', 'd6', [
      ['1', 'Cloth Armor', '0A'], ['2', 'Leather Armor', '1A · needs 3 STR'], ['3', 'Platemail Armor', '2A · needs 5 STR'],
      ['4', 'Buckler Shield', '0A'], ['5', 'Heater Shield', '1A · needs 3 STR'], ['6', 'Tower Shield', '2A · needs 5 STR']]],
    ['Potion (P)', 'd8', [
      ['1-2', 'Potion of Healing', 'Heal 4 HP'], ['3-4', 'Potion of Restoration', 'Restore AP to max'],
      ['5', 'Vial of Acid', 'Open any 1 locked door or chest'], ['6', 'Potion of Ignite', 'Throw R3: automatic D3 to one enemy'],
      ['7', 'Potion of Explodify', 'Throw R3: automatic D3 to the target square, D2 to each adjacent creature (hero too!)'],
      ['8', 'Unstable Potion', 'Quaff, roll d6: 1 +1 STR, 2 +1 AGI, 3 +1 WIL, 4 +3 Max HP, 5 nothing, 6 −1 highest attribute']]],
    ['Scroll (S)', 'd8', [
      ['1', 'Innervate', '+1 STR, AGI and WIL for 5 turns'], ['2', 'Stoneskin', '+1A and +3 Max HP for 5 turns'],
      ['3', 'Healing', 'Restore up to 8 HP'], ['4-5', 'Spell Scroll', 'Add any spell to your spell book'],
      ['6', 'Dark Energy', 'All monsters in a line (R5 D4), hits automatically'],
      ['7', 'Arcane Blast', 'All monsters in the room (D3), hits automatically'],
      ['8', 'Ball Lightning', '1 monster (R1 D5), hits automatically']]],
    ['Magic Item (MI)', 'd8', [
      ['1', 'Mithril Armor', '2A · any profession, no STR needed'],
      ['2', 'Lucky Coin', 'Roll d6 to adjust any roll: 4-6 = ±1. Once per roll; 5 uses'],
      ['3', 'Spell Book Page', 'Add any 2 spells to your spell book'],
      ['4', 'Archmage\u2019s Staff', 'R1 D1 H1 · 2H · WIL · +1 memorized spell'],
      ['5', 'Boots of Striding', '+1 Movement'], ['6', 'Blinking Stone', 'As Blink; 3 uses'],
      ['7', 'Skeleton Key', 'Open 1 locked door or chest per use; 5 uses'],
      ['8', 'Amulet of Shielding', 'Absorbs damage armor doesn\u2019t stop; vanishes after 5 HP']]]
  ];
  var ASPECTS = [
    ['Bear\u2019s Might', '+1 Strength'], ['Cat\u2019s Nimbleness', '+1 Agility'], ['Owl\u2019s Knowledge', '+1 Willpower'],
    ['True Striking', '+1H to all combat rolls'], ['Mountain\u2019s Endurance', '+3 Max HP'],
    ['Youth\u2019s Vigor', '+4 Max AP'], ['Stag\u2019s Speed', '+1 Movement']
  ];

  // Rules summary: [heading, [items]] — items are HTML.
  var RULES = [
    ['Setup', [
      'You need this booklet, a pencil, a d6 and a d8.',
      'On the first map page, the dungeon entrance (a door in a wall) is drawn at the bottom centre.',
      'Copy your monster package onto the Dungeon Log: rooms 1\u20139, 10\u201319, 20\u201329, and the boss in room 30.',
      'On the Hero page, the small box in the corner of each stat holds its <b>starting</b> value (blank = starts at 0). Write the current value in the big space and update it as you play.']],
    ['Each turn', [
      '<b>Equip</b> items from your inventory (one weapon, armor and shield; no shield with a 2-handed weapon). Memorize spells up to your limit.',
      '<b>Open a door</b> to unexplored space and roll the DUN-GEN tables: size, doors, locks & traps, monsters, chests (and their locks & traps).',
      'Draw the room any shape. Place monsters anywhere, spread evenly; only 1 monster in each square next to the hero.',
      'The door you came in and one other door are always unlocked; roll Locks & Traps for the rest.',
      'If there are monsters, fight. Otherwise finish the turn.']],
    ['Combat round', [
      'The hero starts just inside the door and acts first: <b>Move</b> (up to Movement), <b>Attack</b>, or read a <b>Scroll</b>.',
      'Potions, abilities and trinkets may be used as well, each kind once per round. Abilities and spells cost AP.',
      '<b>Attack:</b> target within range (R) and line of sight. Roll d6 + attack skill + H. Hit on \u2265 the monster\u2019s Def; it loses D HP.',
      '<b>Monsters</b> then attack if in range, otherwise move up to M toward you. Each rolls d6: within its Att range = hit for D.',
      'Add up all hits, subtract your total armor (A) once per round, and lose the rest as HP.',
      'Combat ends when all monsters are slain, you flee, or you fall.']],
    ['Finish the turn', [
      '<b>Loot check:</b> roll d6; \u2264 monsters slain here = 1 treasure.',
      'Open chests (locked needs an ability, spell or item; trapped deals 1 unblockable damage). Roll Treasure Type, then the item table.',
      'Restore AP equal to Willpower (never above Max AP).',
      'Tick monsters slain and rooms explored. Every 5 slain = 1 Fudge Point; every 5 rooms = 1 Bonus Rating.',
      'Pick an unopened door to go on (trapped doors deal 1 unblockable damage).']],
    ['Fleeing', [
      'Moving out of the room flees. Monsters with M greater than your Movement pursue (bosses never leave their room).',
      'A fled room is not explored: no AP, loot or chests. Slain monsters stay dead; survivors heal and wait for you.']],
    ['Fudge Points', [
      '1 FP: adjust any die roll by \u00b11.',
      '3 FP: permanent +1 Strength, Agility or Willpower.',
      '3 FP: permanent +3 Max HP.']],
    ['Bonus Rating', [
      'Never spent; applied to each new weapon, armor, shield or combat spell you find.',
      '<b>Weapons:</b> add BR to D and/or H, split as you like.',
      '<b>Armor & shields:</b> +1A per 3 BR, or one aspect per 2 BR (each aspect once per item).',
      '<b>Combat spells:</b> +1 to R, D or H per BR.']],
    ['Victory', [
      'Room 30 holds the boss. Slay it and explore its room to win. At 0 HP your hero dies.',
      'You may flee the boss and keep exploring, but new rooms add no new doors and hold room 20\u201329 monsters.']],
    ['Next dungeon', [
      '<b>Sell</b> unwanted gear: weapon = R+D+H gold (+5 exotic), armor/shield = 3\u00d7A (+2 per aspect), potion 1, scroll 3, trinket 2, magic item +10.',
      'Copy your hero to fresh sheets and go up one tier. Gain 1 Potion of Healing plus 1 Healing or Restoration per tier.',
      '<b>Upgrade:</b> 10 gold per Bonus Rating added to an item, up to your current BR.']]
  ];

  // ================= State =================
  var DEFAULTS = {
    name: '', race: 'human', raceBonus: 'agi', prof: 'warrior',
    str: 5, agi: 2, wil: 2, hpDie: '', kit: 'sword', spell1: 'Magic Missile', spell2: 'Shocking Grasp',
    tier: 1, pkg: 0, gold: 0, blank: false, maps: 2, logs: 'one', length: 'std', dice: 0, tome: false,
    notes: 0, dots: 0, grid: 0, draw: 0, filler: 'dice',
    gen: { code: '' },
    pages: { hero: true, gear: true, log: true, dungen: true, prof: true, spells: true, treasure: true, rules: true, book: false, tracker: true }
  };
  var STORE_KEY = 'pocket-dungeon-hero';
  var state = load();

  function load() {
    var s = JSON.parse(JSON.stringify(DEFAULTS));
    try {
      var saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (saved) Object.keys(DEFAULTS).forEach(function (k) {
        if (k === 'pages' && saved.pages) Object.keys(s.pages).forEach(function (p) { if (p in saved.pages) s.pages[p] = !!saved.pages[p]; });
        else if (k in saved) s[k] = saved[k];
      });
    } catch (e) { /* ignore corrupt storage */ }
    return s;
  }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } }

  // ================= Derived hero =================
  function raceMods(st) {
    var r = RACES[st.race], m = { str: 0, agi: 0, wil: 0 };
    ATTRS.forEach(function (a) { m[a] = r.mods[a] || 0; });
    if (r.choice) m[st.raceBonus === 'wil' ? 'wil' : 'agi'] += 1;
    return m;
  }
  function hero(st) {
    st = st || state;
    var mods = raceMods(st), prof = PROFS[st.prof], race = RACES[st.race];
    var h = { mods: mods, errors: [], spent: 0 };
    ATTRS.forEach(function (a) {
      var pts = parseInt(st[a], 10) || 0;
      h.spent += pts;
      h[a] = pts + mods[a];
      if (pts < 0 || pts > 5) h.errors.push(ATTR_NAME[a] + ': assign 0\u20135 points.');
      if (h[a] < 0) h.errors.push(ATTR_NAME[a] + ' is below 0 after the ' + race.name + ' modifier; assign more points.');
    });
    if (h.spent !== 9) h.errors.push((9 - h.spent > 0 ? (9 - h.spent) + ' point' + (9 - h.spent === 1 ? '' : 's') + ' left to assign.' : 'Over by ' + (h.spent - 9) + ' point' + (h.spent - 9 === 1 ? '' : 's') + '.'));
    h.move = Math.max(1, Math.ceil(h.agi / 2));
    h.maxAP = 2 * h.wil;
    var die = parseInt(st.hpDie, 10);
    h.die = die >= 1 && die <= 6 ? die : null;
    h.maxHP = h.die ? prof.hp + h.die + race.hp : null;
    var w = WEAPONS[st.kit];
    if (w) {
      if (prof.weapons.indexOf(st.kit) === -1) h.errors.push(prof.name + 's cannot start with a ' + w.name.toLowerCase() + '.');
      else if (h.str < w.need) h.errors.push('A ' + w.name.toLowerCase() + ' needs ' + w.need + ' Strength.');
    }
    if (st.kit === 'spells' && !prof.spells) h.errors.push(prof.name + 's cannot cast spells.');
    return h;
  }

  // Unbiased random integer in [0, n): crypto source with rejection sampling, so no face
  // is favoured by modulo rounding. Falls back to Math.random where crypto is missing.
  var _rbuf = new Uint32Array(1);
  function randInt(n) {
    var c = global.crypto;
    if (!c || !c.getRandomValues) return Math.floor(Math.random() * n);
    var limit = 4294967296 - (4294967296 % n), x;
    do { c.getRandomValues(_rbuf); x = _rbuf[0]; } while (x >= limit);
    return x % n;
  }
  function d6() { return 1 + randInt(6); }
  function d8() { return 1 + randInt(8); }
  function pick(arr) { return arr[randInt(arr.length)]; }
  function shuffle(a) {   // Fisher-Yates, in place
    for (var i = a.length - 1; i > 0; i--) { var j = randInt(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // A fair dice-table page: n cells of [d6, d8]. Whole sets of all 48 combinations are
  // shuffled together, so every d6 face and every d8 face appears equally often (and the
  // two stay independent); leftover cells are balanced to within one of each face.
  function balancedCells(n) {
    var cells = [], a, b;
    for (var k = 0; k < Math.floor(n / 48); k++)
      for (a = 1; a <= 6; a++) for (b = 1; b <= 8; b++) cells.push([a, b]);
    var r = n % 48;
    if (r) {
      var six = [], eight = [];
      while (six.length < r) six = six.concat(shuffle([1, 2, 3, 4, 5, 6]));
      while (eight.length < r) eight = eight.concat(shuffle([1, 2, 3, 4, 5, 6, 7, 8]));
      six = shuffle(six.slice(0, r)); eight = shuffle(eight.slice(0, r));
      for (var i = 0; i < r; i++) cells.push([six[i], eight[i]]);
    }
    return shuffle(cells);
  }

  // Legal starting weapons for the current profession + strength.
  function legalWeapons(st) {
    var h = hero(st), prof = PROFS[st.prof];
    return WEAPON_ORDER.filter(function (k) { return prof.weapons.indexOf(k) !== -1 && h.str >= WEAPONS[k].need; });
  }

  function randomHero() {
    var st = JSON.parse(JSON.stringify(state));
    st.race = pick(RACE_ORDER);
    st.prof = pick(PROF_ORDER);
    var prof = PROFS[st.prof];
    st.raceBonus = prof.rec.indexOf('wil') !== -1 && prof.rec.indexOf('agi') === -1 ? 'wil' : 'agi';
    var mods = raceMods(st);
    var pts = { str: 0, agi: 0, wil: 0 }, left = 9;
    ATTRS.forEach(function (a) { if (mods[a] < 0) { pts[a] = -mods[a]; left -= pts[a]; } });
    // Keep at least 1 Willpower so the hero has AP for abilities.
    if (pts.wil + mods.wil < 1) { left -= 1 - mods.wil - pts.wil; pts.wil = 1 - mods.wil; }
    // Pour points into recommended attributes (randomly ordered), then spread the rest.
    var order = shuffle(prof.rec.slice());
    ATTRS.forEach(function (a) { if (order.indexOf(a) === -1) order.push(a); });
    // Recommended attributes get up to 4 (3 for the balanced Monk); the rest is dealt
    // round-robin so no attribute (especially Willpower = AP) is starved.
    var cap = prof.rec.length === 3 ? 3 : 4;
    prof.rec.forEach(function (a) { var add = Math.min(cap - pts[a], left); if (add > 0) { pts[a] += add; left -= add; } });
    for (var i = 0; left > 0 && i < 50; i++) {
      var a = order[i % 3];
      if (pts[a] < 5) { pts[a]++; left--; }
    }
    ATTRS.forEach(function (a) { st[a] = pts[a]; });
    st.hpDie = Math.max(d6(), d6());
    if (prof.spells >= 3) {
      st.kit = 'spells';
      var combat = SPELLS.filter(function (s) { return s[2] && s[2][1] > 0; }).map(function (s) { return s[0]; });
      st.spell1 = pick(combat);
      do { st.spell2 = pick(SPELLS)[0]; } while (st.spell2 === st.spell1);
    } else {
      var legal = legalWeapons(st);
      var h = hero(st);
      // Prefer a weapon whose attack skill is the hero's best attribute.
      legal.sort(function (x, y) { return h[WEAPONS[y].skill] - h[WEAPONS[x].skill] || WEAPONS[y].d - WEAPONS[x].d; });
      st.kit = legal[0] || 'none';
    }
    st.name = pick(['Brannoc', 'Isolde', 'Tamsin', 'Garrick', 'Wren', 'Odessa', 'Fenwick', 'Maelis', 'Corvin', 'Hesper', 'Rook', 'Ysolde']);
    state = st;
  }

  // ================= Control panel =================
  var ui = {};
  function $(id) { return document.getElementById(id); }
  function opt(sel, value, text) { var o = document.createElement('option'); o.value = value; o.textContent = text; sel.appendChild(o); return o; }

  function fillSelects() {
    RACE_ORDER.forEach(function (k) { opt(ui.race, k, RACES[k].name); });
    PROF_ORDER.forEach(function (k) { opt(ui.prof, k, PROFS[k].name); });
    [ui.spell1, ui.spell2].forEach(function (sel) { SPELLS.forEach(function (s) { opt(sel, s[0], s[0]); }); });
  }
  function fillKit() {
    var prof = PROFS[state.prof], h = hero();
    ui.kit.innerHTML = '';
    WEAPON_ORDER.forEach(function (k) {
      if (prof.weapons.indexOf(k) === -1) return;
      var w = WEAPONS[k];
      var o = opt(ui.kit, k, w.name + ' (R' + w.r + ' D' + w.d + ' H' + w.h + ')' + (w.need ? ' \u2014 needs ' + w.need + ' STR' : ''));
      if (h.str < w.need) o.disabled = true;
    });
    if (prof.spells) opt(ui.kit, 'spells', 'Two spells instead of a weapon');
    opt(ui.kit, 'none', prof.weapons.length || prof.spells ? 'Choose later (leave blank)' : 'Unarmed (Monk)');
    var cur = ui.kit.querySelector('option[value="' + state.kit + '"]');
    if (!cur || cur.disabled) {
      var first = Array.prototype.filter.call(ui.kit.options, function (o) { return !o.disabled; })[0];
      state.kit = first ? first.value : 'none';
    }
    ui.kit.value = state.kit;
  }
  function fillPackages() {
    ui.pkg.innerHTML = '';
    PACKAGES.forEach(function (p, i) { if (p.tier === +state.tier) opt(ui.pkg, i, p.quest ? p.name : p.name + ' (boss: ' + p.m[3][0] + ')'); });
    if (!ui.pkg.options.length) { opt(ui.pkg, -1, GEN.error || 'Generating\u2026').disabled = true; return; }
    if (!PACKAGES[state.pkg] || PACKAGES[state.pkg].tier !== +state.tier) state.pkg = +ui.pkg.options[0].value;
    ui.pkg.value = state.pkg;
  }

  function toUI() {
    ui.name.value = state.name; ui.race.value = state.race; ui.prof.value = state.prof;
    ui.bonus.value = state.raceBonus;
    ATTRS.forEach(function (a) { ui[a].value = state[a]; });
    ui.die.value = state.hpDie; ui.tier.value = state.tier; ui.gold.value = state.gold;
    ui.spell1.value = state.spell1; ui.spell2.value = state.spell2;
    ui.blank.checked = state.blank; ui.maps.value = state.maps; ui.logs.value = state.logs;
    ui.length.value = state.length; ui.dice.value = state.dice; ui.tome.checked = state.tome;
    EXTRA_KEYS.forEach(function (k) { ui[k].value = state[k]; }); ui.filler.value = state.filler;
    Object.keys(state.pages).forEach(function (k) { var el = $('pd-pg-' + k); if (el) el.checked = state.pages[k]; });
    fillKit(); fillPackages(); summarize();
  }
  function fromUI() {
    state.name = ui.name.value; state.race = ui.race.value; state.prof = ui.prof.value;
    state.raceBonus = ui.bonus.value;
    ATTRS.forEach(function (a) { state[a] = parseInt(ui[a].value, 10) || 0; });
    state.hpDie = ui.die.value === '' ? '' : Math.max(1, Math.min(6, parseInt(ui.die.value, 10) || 1));
    state.tier = parseInt(ui.tier.value, 10); if (isNaN(state.tier)) state.tier = 1;
    state.gold = Math.max(0, parseInt(ui.gold.value, 10) || 0);
    state.kit = ui.kit.value; state.pkg = parseInt(ui.pkg.value, 10) || 0;
    state.spell1 = ui.spell1.value; state.spell2 = ui.spell2.value;
    state.length = ui.length.value; state.dice = Math.max(0, Math.min(20, parseInt(ui.dice.value, 10) || 0)); state.tome = ui.tome.checked;
    EXTRA_KEYS.forEach(function (k) { state[k] = Math.max(0, Math.min(20, parseInt(ui[k].value, 10) || 0)); });
    state.filler = ui.filler.value in FILLERS ? ui.filler.value : 'dice';
    state.logs = ui.logs.value; state.blank = ui.blank.checked; state.maps = Math.max(0, Math.min(20, parseInt(ui.maps.value, 10) || 0));
    Object.keys(state.pages).forEach(function (k) { var el = $('pd-pg-' + k); if (el) state.pages[k] = el.checked; });
  }

  function summarize() {
    var h = hero(), prof = PROFS[state.prof], race = RACES[state.race];
    ui.bonusWrap.hidden = !race.choice;
    ui.spellWrap.hidden = state.kit !== 'spells';
    var mods = ATTRS.filter(function (a) { return h.mods[a]; }).map(function (a) {
      return (h.mods[a] > 0 ? '+' : '') + h.mods[a] + ' ' + ATTR_NAME[a];
    });
    if (race.hp) mods.push((race.hp > 0 ? '+' : '') + race.hp + ' Max HP');
    ui.raceNote.textContent = race.name + ' (' + race.tag + '): ' + (mods.length ? mods.join(', ') : 'no modifiers') + (race.note ? '; ' + race.note : '') + '.';
    ui.profNote.textContent = prof.tag + '. Max HP ' + prof.hp + ' + die. Recommended: ' +
      prof.rec.map(function (a) { return ATTR_NAME[a]; }).join(' & ') + '. ' + prof.restrict.join('; ') + '.';
    ui.sum.innerHTML = 'Final: <b>STR ' + h.str + '</b> · <b>AGI ' + h.agi + '</b> · <b>WIL ' + h.wil + '</b> · Move <b>' + h.move +
      '</b> · Max AP <b>' + h.maxAP + '</b> · Max HP <b>' + (h.maxHP === null ? prof.hp + '+d' : h.maxHP) + '</b>';
    ui.msg.textContent = h.errors.join(' ');
    ui.msg.hidden = !h.errors.length;
  }

  var onChange = function () {};
  function init(rerun) {
    if (!$('pd-name')) return;
    onChange = rerun || onChange;
    ['name', 'race', 'prof', 'bonus', 'str', 'agi', 'wil', 'die', 'kit', 'spell1', 'spell2', 'tier', 'pkg', 'gold', 'blank', 'maps', 'logs', 'length', 'dice', 'tome', 'notes', 'dots', 'grid', 'draw', 'filler']
      .forEach(function (k) { ui[k] = $('pd-' + k); });
    ui.bonusWrap = $('pd-bonus-wrap'); ui.spellWrap = $('pd-spell-wrap');
    ui.raceNote = $('pd-race-note'); ui.profNote = $('pd-prof-note'); ui.sum = $('pd-sum'); ui.msg = $('pd-msg');
    fillSelects();
    toUI();
    var pane = document.querySelector('.tab-pane[data-pane="dungeon"]');
    var timer = null;
    var changed = function (e) {
      if (e && e.target.closest && e.target.closest('#pd-roller')) return;   // the dice roller doesn't change pages
      fromUI();
      if (e && (e.target === ui.prof || e.target === ui.race || e.target === ui.bonus || ATTRS.indexOf(e.target.id.slice(3)) !== -1)) fillKit();
      if (e && e.target === ui.tier) fillPackages();
      fromUI(); summarize(); save();
      // Typing in text/number boxes regenerates after a short pause; selects/checkboxes at once.
      clearTimeout(timer);
      timer = setTimeout(onChange, e && e.type === 'input' ? 400 : 0);
    };
    pane.addEventListener('change', changed);
    pane.addEventListener('input', function (e) { if (e.target.type === 'text' || e.target.type === 'number') changed(e); });
    $('pd-roll').addEventListener('click', function () {
      state.hpDie = Math.max(d6(), d6()); toUI(); save(); onChange();
    });
    $('pd-random').addEventListener('click', function () { randomHero(); toUI(); save(); onChange(); });
    initRoller();
    initGenerator();
  }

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

  // ================= Page building =================
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function page(title, cls) {
    var p = document.getElementById('tpl-pd').content.cloneNode(true).querySelector('.page');
    p.querySelector('.js-title').textContent = title;
    if (cls) p.classList.add(cls);
    // Booklets add a binding gutter (Field Notes); measure with it so text doesn't rewrap later.
    if (_gutter) p.classList.add('fn-recto');
    return p;
  }
  var _gutter = false;
  var _forceBlank = false;   // lets one page (the blank character sheet) render empty on its own
  function blankOn() { return state.blank || _forceBlank; }
  function v(x) { return blankOn() || x === null || x === undefined || x === '' ? '' : esc(x); }
  function field(label, value, cls) {
    return '<div class="pd-field' + (cls ? ' ' + cls : '') + '"><span class="pd-flabel">' + label + '</span><span class="pd-fval">' + value + '</span></div>';
  }
  // Stats change in play, so the printed number is the starting value in a small corner
  // "base" box; the big area is left for the current value. A start of 0 stays blank.
  function baseVal(x) { return blankOn() || x === 0 || x === null || x === undefined || x === '' ? '' : esc(x); }
  function baseTag(x) { return '<span class="pd-start" title="starting value"><b>' + baseVal(x) + '</b></span>'; }
  function statBox(label, base, sub) {
    return '<div class="pd-stat"><span class="pd-slabel">' + label + '</span>' + baseTag(base) +
      (sub ? '<span class="pd-ssub">' + sub + '</span>' : '') + '</div>';
  }
  function vital(label, max) {
    return '<div class="pd-vital"><span class="pd-slabel">' + label + '</span>' +
      '<div class="pd-vbox"><span class="pd-vcap">Max</span>' + baseTag(max) + '</div>' +
      '<div class="pd-vbox pd-vcur"><span class="pd-vcap">Current</span></div></div>';
  }
  function baseField(label, base) {
    return '<div class="pd-field"><span class="pd-flabel">' + label + '</span>' + baseTag(base) + '<span class="pd-fval"></span></div>';
  }

  function heroPage() {
    var h = hero(), prof = PROFS[state.prof], race = RACES[state.race];
    var p = page('Hero', 'pd-hero');
    var notes = [race.note, prof.spells ? 'Memorize up to ' + prof.spells + ' spell' + (prof.spells > 1 ? 's' : '') : '',
      'Move \u00bd AGI (round up, min 1) · Max AP 2\u00d7WIL'].filter(Boolean);
    p.querySelector('.pd-body').innerHTML =
      '<div class="pd-fields">' +
        field('Name', v(state.name)) + field('Race', v(race.name)) + field('Profession', v(prof.name)) +
        '<div class="pd-pair">' + baseField('Tier', +state.tier ? state.tier : 'Q') + baseField('Gold', state.gold) + '</div>' +
      '</div>' +
      '<h4 class="label">Attributes</h4>' +
      '<div class="pd-stats">' +
        statBox('Strength', h.str, 'melee') + statBox('Agility', h.agi, 'ranged') +
        statBox('Willpower', h.wil, 'spells') + statBox('Movement', h.move, 'squares') +
      '</div>' +
      '<div class="pd-vitals">' + vital('Hit Points', h.maxHP) + vital('Action Points', h.maxAP) + '</div>' +
      '<div class="pd-pair pd-pts">' + statBox('Fudge Points', '', '1 per 5 slain') + statBox('Bonus Rating', '', '1 per 5 rooms') + '</div>' +
      '<div class="pd-note">' + esc(blankOn() ? 'Move \u00bd AGI (round up, min 1) · Max AP 2\u00d7WIL' : notes.join(' · ')) + '</div>';
    return p;
  }

  // A fill-in character sheet for the rulebook, independent of the global blank-sheets flag.
  function blankHeroPage() {
    _forceBlank = true;
    var p;
    try { p = heroPage(); } finally { _forceBlank = false; }
    p.querySelector('.js-title').textContent = 'Blank Character Page';
    return p;
  }

  function lines(n, prefill) {
    var html = '';
    for (var i = 0; i < n; i++) html += '<div class="pd-line"><span>' + (prefill && prefill[i] ? prefill[i] : '') + '</span></div>';
    return html;
  }
  function rdh(label, vals) {
    vals = vals || ['', '', ''];
    return '<span class="pd-rdh">' + ['R', 'D', 'H'].map(function (k, i) { return '<i>' + k + '</i><b>' + vals[i] + '</b>'; }).join('') + '</span>';
  }
  function spellBy(name) { return SPELLS.filter(function (s) { return s[0] === name; })[0]; }

  function gearPage() {
    var prof = PROFS[state.prof];
    var p = page('Trappings', 'pd-gear');
    var w = !state.blank && WEAPONS[state.kit];
    var monk = !state.blank && state.prof === 'monk';
    var wName = w ? w.name : (monk ? 'Unarmed' : '');
    var wVals = w ? [w.r, w.d, w.h] : (monk ? [1, 1, 1] : null);
    var hnd = w ? w.hnd + 'H' : '';
    var html =
      '<h4 class="label">Equipped</h4>' +
      '<div class="pd-eq"><span class="pd-eqk">Weapon</span><span class="pd-eqn">' + esc(wName) + '</span>' + rdh('', wVals) +
        '<span class="pd-hnd"><i>Hnd</i><b>' + hnd + '</b></span></div>' +
      '<div class="pd-eq"><span class="pd-eqk">Armor</span><span class="pd-eqn">' + (state.blank ? '' : 'Cloth Armor') + '</span>' +
        '<span class="pd-a"><i>A</i><b>' + (state.blank ? '' : '0') + '</b></span></div>' +
      '<div class="pd-asp">Aspects</div>' +
      '<div class="pd-eq"><span class="pd-eqk">Shield</span><span class="pd-eqn"></span><span class="pd-a"><i>A</i><b></b></span></div>' +
      '<div class="pd-asp">Aspects</div>' +
      '<div class="pd-eq"><span class="pd-eqk">Other</span><span class="pd-eqn"></span></div>';
    var castN = state.blank ? 3 : prof.spells;
    if (castN) {
      html += '<h4 class="label">Memorized spells</h4>';
      for (var i = 0; i < castN; i++) html += '<div class="pd-eq"><span class="pd-eqk">' + (i + 1) + '</span><span class="pd-eqn"></span>' + rdh('') + '</div>';
    }
    var inv = state.blank ? [] : ['Potion of Healing <small>(heal 4 HP)</small>', 'Potion of Healing <small>(heal 4 HP)</small>'];
    html += '<h4 class="label">Inventory</h4><div class="pd-lines">' + lines(castN ? 6 : 10, inv) + '</div>';
    if (castN) {
      var book = [];
      if (!state.blank && state.kit === 'spells') [state.spell1, state.spell2].forEach(function (n) {
        var s = spellBy(n);
        if (s) book.push(esc(s[0]) + ' <small>' + esc(s[1]) + (s[2] ? ' · R' + s[2][0] + ' D' + s[2][1] + ' H' + s[2][2] : '') + '</small>');
      });
      html += '<h4 class="label">Spell book</h4><div class="pd-lines">' + lines(5, book) + '</div>';
    } else {
      html += '<div class="pd-note">' + (state.blank ? '' : prof.name + ': ' + (prof.scrolls ? 'may read scrolls; no spells.' : 'no spells or scrolls.')) + '</div>';
    }
    p.querySelector('.pd-body').innerHTML = html;
    return p;
  }

  // blankMonsters: leave the monster table empty (only for a single blank log).
  function logPage(pkgIdx, blankMonsters) {
    var pkg = PACKAGES[pkgIdx], len = lengthFor(pkgIdx);
    var pois = {};
    if (pkg.quest) pkg.quest.pois.forEach(function (q) { pois[q[0]] = q[1].charAt(1) === ' ' ? q[1].charAt(0) : '\u2605'; });
    var p = page('Dungeon Log', 'pd-log');
    var html = '<div class="pd-pkg">' + (blankMonsters ? 'Tier ____ · Package ________' : (pkg.tier ? 'Tier ' + pkg.tier : 'Quest') + ' · ' + esc(pkg.name) + ' · ' + len.rooms + ' rooms') + '</div>' +
      '<div class="pd-mon pd-mon-head"><span>Rooms</span><span>Monster</span><span>Def</span><span>HP</span><span>R</span><span>M</span><span>Att</span><span>D</span></div>';
    pkg.m.forEach(function (m, i) {
      var b = blankMonsters;
      html += '<div class="pd-mon' + (i === 3 ? ' pd-boss' : '') + '"><span>' + len.bands[i] + '</span><span class="pd-mname">' + (b ? '' : esc(m[0])) + '</span>' +
        [1, 2, 3, 4, 5, 6].map(function (k) { return '<span>' + (b ? '' : esc(m[k])) + '</span>'; }).join('') + '</div>' +
        '<div class="pd-mspec">' + (b ? '' : esc(m[7] || '')) + '</div>';
    });
    html += '<h4 class="label">Monsters slain <small>· every 5th = +1 Fudge Point</small></h4><div class="pd-ticks">';
    for (var i = 1; i <= 50; i++) html += '<span class="' + (i % 5 ? '' : 'pd-fifth') + '"></span>';
    html += '</div><h4 class="label">Rooms explored <small>· every 5th = +1 Bonus Rating</small></h4><div class="pd-ticks pd-rooms">';
    for (var r = 1; r <= len.rooms; r++) {
      var boss = r === len.rooms, poi = !boss && pois[r];
      html += '<span class="' + (r % 5 ? '' : 'pd-fifth') + (boss ? ' pd-bossroom' : '') + (poi ? ' pd-poi' : '') + '">' + (boss ? '\u2620' : poi ? r + poi : r) + '</span>';
    }
    html += '</div>' + (pkg.quest ? '<div class="pd-note">Lettered rooms are quest points of interest; see the Quest page.</div>' : '');
    p.querySelector('.pd-body').innerHTML = html;
    return p;
  }

  function miniTable(t) {
    return '<div class="pd-tbl"><div class="pd-th"><span>' + esc(t[0]) + '</span><span>' + t[1] + '</span></div>' +
      t[2].map(function (r) { return '<div class="pd-tr"><span>' + esc(r[0]) + '</span><span>' + esc(r[1]) + '</span></div>'; }).join('') +
      (t[3] ? '<div class="pd-tn">' + esc(t[3]) + '</div>' : '') + '</div>';
  }

  // ---- Flow: pour HTML blocks into as many pages as needed (measured live). ----
  // blocks: [{html, keep (keep with next), wide (span both columns)}]
  function flow(mount, title, cls, blocks) {
    var out = [];
    // Build every block once, then pour: fill a page with all remaining blocks, lay it
    // out once, and carry the first block that crosses the bottom edge (and everything
    // after it, plus any keep-with-next headings before it) to a new page.
    var els = blocks.map(function (b) {
      var el = document.createElement('div');
      el.className = 'pd-blk' + (b.wide ? ' pd-wide' : '') + (b.cls ? ' ' + b.cls : '');
      el.innerHTML = b.html;
      if (b.keep) el.setAttribute('data-keep', '1');
      return el;
    });
    var rest = els;
    while (rest.length) {
      var cur = page(title + (out.length ? ' (cont.)' : ''), cls);
      var body = cur.querySelector('.pd-body');
      mount.appendChild(cur);
      out.push(cur);
      var frag = document.createDocumentFragment();
      rest.forEach(function (el) { frag.appendChild(el); });
      body.appendChild(frag);
      var limit = body.getBoundingClientRect().top + body.clientHeight + 1;
      var cut = -1;
      for (var i = 0; i < rest.length; i++) {
        if (rest[i].getBoundingClientRect().bottom > limit) { cut = i; break; }
      }
      if (cut === -1) break;
      if (cut === 0) cut = 1;                      // a block taller than a page stays (clipped)
      while (cut > 1 && rest[cut - 1].hasAttribute('data-keep')) cut--;
      var moved = rest.slice(cut);
      moved.forEach(function (el) { body.removeChild(el); });
      rest = moved;
    }
    return out;
  }

  function dungenBlocks() {
    var blocks = DUNGEN.map(function (t) { return { html: miniTable(t) }; });
    blocks.push({ html: '<h4 class="label">Special Room (SR) <small>· d6, each once per dungeon</small></h4>', keep: true, wide: true });
    SPECIAL_ROOMS.forEach(function (r) {
      blocks.push({ wide: true, html: '<div class="pd-row"><span class="pd-roll">' + r[0] + '</span><span><b>' + esc(r[1]) + '</b> \u2014 ' + esc(r[2]) + '</span></div>' });
    });
    return blocks;
  }
  function profBlocks(key) {
    var prof = PROFS[key || state.prof];
    var b = [{ html: '<div class="pd-tag">' + esc(prof.tag) + '</div><div class="pd-row"><span><b>Max HP</b> ' + prof.hp +
      ' + best of 2d6 · <b>Recommended</b> ' + prof.rec.map(function (a) { return ATTR_NAME[a]; }).join(' & ') + '</span></div>' }];
    b.push({ html: '<h4 class="label">Restrictions</h4>', keep: true });
    b.push({ html: '<ul class="pd-ul">' + prof.restrict.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' });
    b.push({ html: '<h4 class="label">Abilities <small>· deduct AP to use; each once per round</small></h4>', keep: true });
    prof.abilities.forEach(function (a) {
      b.push({ html: '<div class="pd-abil"><b>' + esc(a[0]) + '</b> <span class="pd-ap">' + esc(a[1]) + ' AP</span><div>' + esc(a[2]) + '</div></div>' });
    });
    return b;
  }
  function spellBlocks() {
    var known = !state.blank && state.kit === 'spells' ? [state.spell1, state.spell2] : [];
    var b = [{ html: '<div class="pd-note">Circle a spell when you learn it. Combat spells (R D H) use Willpower to hit; write upgraded values under \u201cnow\u201d.</div>' }];
    SPELLS.forEach(function (s) {
      var have = known.indexOf(s[0]) !== -1;
      b.push({ html: '<div class="pd-spell"><span class="pd-ring' + (have ? ' pd-have' : '') + '"></span><b>' + esc(s[0]) + '</b> <span class="pd-ap">' + esc(s[1]) + '</span>' +
        (s[2] ? ' <span class="pd-base">R' + s[2][0] + ' D' + s[2][1] + ' H' + s[2][2] + '</span> <span class="pd-now">now R__ D__ H__</span>' : '') +
        '<div>' + esc(s[3]) + '</div></div>' });
    });
    return b;
  }
  function treasureBlocks() {
    var b = [];
    TREASURE.forEach(function (t) {
      b.push({ html: '<h4 class="label">' + esc(t[0]) + ' <small>· ' + t[1] + '</small></h4>', keep: true });
      t[2].forEach(function (r) {
        b.push({ html: '<div class="pd-row"><span class="pd-roll">' + esc(r[0]) + '</span><span><b>' + esc(r[1]) + '</b> <small>' + esc(r[2]) + '</small></span></div>' });
      });
    });
    b.push({ html: '<h4 class="label">Aspects <small>· 1 per 2 Bonus Rating</small></h4>', keep: true });
    ASPECTS.forEach(function (a) { b.push({ html: '<div class="pd-row"><span><b>' + esc(a[0]) + '</b> <small>' + esc(a[1]) + ' while equipped</small></span></div>' }); });
    return b;
  }
  function ruleBlocks() {
    var b = [];
    var sections = RULES.slice();
    if (state.dice > 0) sections.push(['Dice Table (no dice needed)', DICE_HELP]);
    sections.forEach(function (sec) {
      b.push({ html: '<h4 class="label">' + esc(sec[0]) + '</h4>', keep: true });
      sec[1].forEach(function (it) { b.push({ html: '<div class="pd-li">' + it + '</div>' }); });
    });
    b.push({ html: '<h4 class="label">Races</h4>', keep: true });
    RACE_ORDER.forEach(function (k) {
      var r = RACES[k], m = [];
      ATTRS.forEach(function (a) { if (r.mods[a]) m.push((r.mods[a] > 0 ? '+' : '') + r.mods[a] + ' ' + ATTR_NAME[a].slice(0, 3).toUpperCase()); });
      if (r.choice) m.unshift('+1 AGI or WIL');
      if (r.hp) m.push((r.hp > 0 ? '+' : '') + r.hp + ' Max HP');
      if (r.note) m.push(r.note);
      b.push({ html: '<div class="pd-row"><span><b>' + r.name + '</b> <small>' + (m.join(', ') || 'no modifiers') + '</small></span></div>' });
    });
    b.push({ html: '<div class="pd-li">New hero: 9 points across STR/AGI/WIL (max 5 each), then race modifiers; no attribute below 0. Starts with 1 weapon (or 2 spells), 2 Potions of Healing and Cloth Armor.</div>' });
    b.push({ html: '<div class="pd-credit">Pocket Dungeon 2.0 \u2014 original game by Jonathan Gilmour; 2.0 revision by Matt Mason.</div>' });
    return b;
  }

  // Map pages: a square grid sized to whole cells; page 1 gets the entrance door.
  function mapPage(mount, idx, sub) {
    var p = page('Map' + (state.maps > 1 ? ' ' + (idx + 1) : ''), 'pd-map-page');
    var body = p.querySelector('.pd-body');
    body.innerHTML = (sub ? '<div class="pd-pkg">' + esc(sub) + '</div>' : '') + '<div class="pd-legend">\u25ad door · L locked · T trapped · TC chest · M monster · H hero · # room</div><div class="pd-map"></div>';
    mount.appendChild(p);
    var grid = body.querySelector('.pd-map');
    // Measure the CSS cell size (mm, varies with page size) in px.
    var probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--pd-cell);height:1px';
    grid.appendChild(probe);
    var cell = probe.getBoundingClientRect().width || 18.9;
    grid.removeChild(probe);
    var cols = Math.max(4, Math.floor((grid.clientWidth - 1) / cell));
    var rows = Math.max(4, Math.floor((grid.clientHeight - 1) / cell));
    grid.style.width = (cols * cell) + 'px';
    grid.style.height = (rows * cell) + 'px';
    grid.style.backgroundSize = cell + 'px ' + cell + 'px';
    grid.style.flex = '0 0 auto';
    if (idx === 0) {
      var door = document.createElement('div');
      door.className = 'pd-entry';
      door.style.left = (Math.floor(cols / 2) * cell) + 'px';
      door.style.width = cell + 'px';
      door.style.top = ((rows - 1) * cell) + 'px';
      door.style.height = cell + 'px';
      door.title = 'Entrance';
      grid.appendChild(door);
    }
    return p;
  }

  // ================= Quests, trackers, dice tables, Tome =================
  function rowsBlocks(t) {
    var b = [{ html: '<h4 class="label">' + esc(t[0]) + (t[1] ? ' <small>\u00b7 ' + esc(t[1]) + '</small>' : '') + '</h4>', keep: true }];
    t[2].forEach(function (r) {
      b.push({ html: '<div class="pd-row"><span class="pd-roll">' + esc(r[0]) + '</span><span><b>' + esc(r[1]) + '</b>' + (r[2] ? ' <small>' + esc(r[2]) + '</small>' : '') + '</span></div>' });
    });
    return b;
  }
  function questBlocks(q) {
    var b = [{ html: '<div class="pd-tag">' + esc(q.code) + (q.native
        ? (q.generated ? ' \u00b7 a generated quest \u00b7 Tier ' + q.tier + ' \u00b7 ' + q.difficulty : ' \u00b7 a Tavern Board quest for a Tier ' + q.tier + ' hero')
        : ' \u00b7 a premade quest for Pocket Dungeon by Jonathan Gilmour') + '</div>' },
      { html: '<p class="pd-p pd-intro">' + esc(q.intro) + '</p>' }, H('Before you start')];
    q.setup.forEach(function (s) { b.push(L(esc(s))); });
    b.push(H('Points of interest', 'triggered when you enter that room number'));
    q.pois.forEach(function (x) { b.push(ROW('Rm ' + x[0], '<b>' + esc(x[1]) + '</b> \u2014 ' + esc(x[2]))); });
    if (q.dungen.length) b.push(H('Quest DUN-GEN', 'use these instead of the matching standard tables'));
    q.dungen.forEach(function (t) {
      b.push({ html: '<div class="pd-row"><span><b>' + esc(t[0]) + '</b> <small>' + t[1] + '</small></span><span class="pd-qt">' +
        t[2].map(function (r) { return esc(r[0]) + ' = ' + esc(r[1]); }).join(' \u00b7 ') + '</span></div>' });
    });
    q.treasure.forEach(function (t) { b = b.concat(rowsBlocks(t)); });
    if (q.native) {
      b.push(L('Use the standard DUN-GEN tables and treasure (or the Tome of Equipment, if you play with it). Monsters are on the Dungeon Log.'));
      b.push({ html: '<div class="pd-credit">' + (q.generated
        ? 'Made by the planner\u2019s adventure generator. Enter code ' + esc(q.code.replace(/ #\d+$/, '')) + ' under Random quest to print it again.'
        : 'An original quest written for this planner in the style of the PDQ series, using Pocket Dungeon 2.0 stats.') +
        ' Points of interest trigger when you enter that room number.</div>' });
      return b;
    }
    b.push({ html: '<div class="pd-credit">Written for Pocket Dungeon 1.0; stats are as published (A = Def, H = Att; Dexterity = Agility, Wisdom = Willpower, Speed = Movement). Points of interest come from the quest\u2019s premade map, placed here by room number so the quest can be played in a generated dungeon.</div>' });
    return b;
  }

  // HP / AP strike-off boxes, plus charge and effect trackers (PocketMod / Player Aid style).
  function trackerPage() {
    var h = hero();
    var p = page('Trackers', 'pd-tracker');
    function boxes(max, fallback) {
      var n = max ? Math.max(20, Math.ceil((max + 6) / 10) * 10) : fallback, html = '';
      for (var i = 1; i <= n; i++) html += '<span class="' + (i % 5 ? '' : 'pd-fifth') + (max && i > max ? ' pd-extra' : '') + '">' + i + '</span>';
      return '<div class="pd-ticks">' + html + '</div>';
    }
    var maxHP = state.blank ? null : h.maxHP, maxAP = state.blank ? null : h.maxAP;
    var html = '<h4 class="label">Hit points <small>\u00b7 strike a box per point lost, erase to heal</small></h4>' + boxes(maxHP, 30) +
      '<h4 class="label">Action points <small>\u00b7 strike when spent, erase when restored</small></h4>' + boxes(maxAP, 20) +
      '<h4 class="label">Charges <small>\u00b7 coin, key, stone, amulet, font\u2026</small></h4>';
    for (var c = 0; c < 5; c++) html += '<div class="pd-charge"><span class="pd-cname"></span>' + repeatStr('<i></i>', 5) + '</div>';
    html += '<h4 class="label">Timed effects <small>\u00b7 tick each turn/round</small></h4>';
    for (var t = 0; t < 3; t++) html += '<div class="pd-charge"><span class="pd-cname"></span>' + repeatStr('<i class="pd-sq"></i>', 5) + '</div>';
    p.querySelector('.pd-body').innerHTML = html;
    return p;
  }
  function repeatStr(s, n) { return new Array(n + 1).join(s); }

  // Dice-free play: a page of pre-rolled results. Tap blindly with a pencil and read the
  // big number as a d6 or the small one as a d8. Freshly rolled every time you generate.
  // How to use a dice table: shown on the first dice page and in How to Play.
  var DICE_HELP = [
    '<b>Blind tap:</b> shut your eyes and touch the grid with your pencil tip. Use the cell it lands on.',
    '<b>Read it:</b> the <b>big</b> number is a d6 roll, the <i>small</i> one a d8. Need both at once? Take both from the same cell.',
    '<b>More dice:</b> one roll per monster? Keep reading from that cell, left to right, row by row.',
    '<b>On a line?</b> Take the cell above-left of the pencil tip.',
    '<b>Other dice:</b> d4 = d8 halved (round up); d3 = d6 halved (round up); coin flip = d6 odd or even.',
    '<b>No peeking:</b> the cell decides, just like a die would. A pencil dot in each used cell keeps the page fresh for longer.'
  ];

  var _diceHelped = false;   // the first dice page of a book carries the how-to
  function dicePage(mount, idx) {
    var p = page('Dice Table' + (idx !== null && state.dice > 1 ? ' ' + (idx + 1) : ''), 'pd-dice-page');
    var body = p.querySelector('.pd-body');
    var help = !_diceHelped; _diceHelped = true;
    body.innerHTML = (help
      ? '<div class="pd-dice-help"><b>Rolling without dice</b><ol>' + DICE_HELP.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol></div>'
      : '<div class="pd-legend"><b>big</b> = d6 \u00b7 <i>small</i> = d8 \u00b7 see the first Dice Table page</div>') + '<div class="pd-dice"></div>';
    mount.appendChild(p);
    var grid = body.querySelector('.pd-dice');
    // Dense like a PocketMod dice sheet: short, wide cells (size scales with --pd-cell).
    var probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;width:calc(var(--pd-cell) * 1.4);height:calc(var(--pd-cell) * 0.82)';
    grid.appendChild(probe);
    var box = probe.getBoundingClientRect();
    grid.removeChild(probe);
    var cw = box.width || 21, ch = box.height || 12;
    var cols = Math.max(4, Math.floor(grid.clientWidth / cw)), rows = Math.max(4, Math.floor(grid.clientHeight / ch));
    grid.style.gridTemplateColumns = 'repeat(' + cols + ', 1fr)';
    grid.style.gridAutoRows = ch + 'px';
    var html = '', cells = balancedCells(rows * cols), k = 0;
    for (var r = 0; r < rows; r++) {
      // Shade alternate bands of 5 rows so the eye can keep its place.
      var z = Math.floor(r / 5) % 2 ? 'pd-z' : '';
      for (var c = 0; c < cols; c++) html += '<span class="' + z + ((c + 1) % 4 === 0 && c < cols - 1 ? ' pd-sep' : '') + '"><b>' + cells[k][0] + '</b><i>' + cells[k++][1] + '</i></span>';
    }
    grid.innerHTML = html;
    grid.style.flex = '0 0 auto';
    return p;
  }

  // Blank writing pages: Notes (ruled), Dot grid, Grid, Drawing (titled frame).
  var EXTRA_KEYS = ['notes', 'dots', 'grid', 'draw'];
  var FILLERS = { dice: 'Dice Table', notes: 'Notes', dots: 'Dot Grid', grid: 'Grid', draw: 'Drawing', blank: '' };
  function extraPage(mount, kind) {
    if (kind === 'dice') return dicePage(mount, null);
    var p;
    if (kind === 'blank') { p = document.createElement('div'); p.className = 'page blank-page'; }
    else {
      p = page(FILLERS[kind], 'pd-extra-page');
      p.querySelector('.pd-body').innerHTML = kind === 'draw'
        ? '<div class="pd-draw-title"><span>Title</span></div><div class="pd-draw"></div>'
        : '<div class="pd-' + kind + '"></div>';
    }
    mount.appendChild(p);
    return p;
  }

  function tomeBlocks() {
    var T = EXP.TOME, b = [];
    if (!T) return b;
    b.push({ html: '<div class="pd-tag">Pocket Tome of Equipment by Jonathan Gilmour \u2014 an optional loot expansion. Use it in place of the standard treasure tables.</div>' });
    T.rules.forEach(function (r) { b.push(L('<b>' + esc(r[0]) + '.</b> ' + esc(r[1]))); });
    b = b.concat(rowsBlocks(['Tome table', 'd8, for each treasure found', T.index.map(function (r) { return [r[0], r[1], '']; })]));
    T.sections.forEach(function (sec) {
      b.push({ html: '<h4 class="label pd-h-prof">' + esc(sec[0]) + ' <small>\u00b7 ' + esc(sec[1]) + '</small></h4>', keep: true });
      b.push({ html: '<div class="pd-note">' + esc(sec[2]) + '</div>', keep: true });
      sec[3].forEach(function (t) { b = b.concat(rowsBlocks(t)); });
    });
    b.push({ html: '<div class="pd-credit">Written for Pocket Dungeon 1.0: armor values and item strengths are as published. Dexterity = Agility, Wisdom = Willpower.</div>' });
    return b;
  }

  // ================= On-screen dice & room roller =================
  function dieSize(s) { var m = /d(\d+)/.exec(s || ''); return m ? +m[1] : 6; }
  function inRange(spec, n) {
    var m = /^(\d+)(?:-(\d+))?$/.exec(String(spec).trim());
    return m && n >= +m[1] && n <= +(m[2] || m[1]);
  }
  function rollOn(t) {
    var n = 1 + randInt(dieSize(t[1]));
    var row = t[2].filter(function (r) { return inRange(r[0], n); })[0];
    return { n: n, row: row, text: row ? row[1] : '?' };
  }
  function tablesFor(pkg) {
    var map = {};
    DUNGEN.forEach(function (t) { map[t[0]] = t; });
    if (pkg && pkg.quest) pkg.quest.dungen.forEach(function (t) {
      map[t[0] === 'Locks' ? 'Locks & Traps' : t[0] === 'Treasure' ? 'Treasure Type' : t[0]] = t;
    });
    return map;
  }
  function rollTreasure(pkg) {
    var q = pkg && pkg.quest, T = EXP.TOME;
    if ((!q || q.native) && state.tome && T) {
      var idx = rollOn(['', 'd8', T.index]);
      var secNo = { '1-3': 0, '4-5': 1, '6': 2, '7': 3, '8': 4 }[idx.row[0]], sec = T.sections[secNo];
      var subs = sec[3], sub;
      if (secNo === 0) sub = subs[d6() - 1];
      else if (secNo === 3) sub = subs[randInt(2)];
      else if (secNo === 4) sub = subs[randInt(4)];
      else sub = subs[Math.floor((d6() - 1) / 2)];
      var it = rollOn(sub);
      return 'Tome d8 ' + idx.n + ' \u2192 ' + sec[0] + ' / ' + sub[0].replace(/^[\d-]+ \u00b7 /, '') + ' (' + sub[1] + ' ' + it.n + '): <b>' + esc(it.row[1]) + '</b> <small>' + esc(it.row[2]) + '</small>';
    }
    var type = rollOn(tablesFor(pkg)['Treasure Type']);
    var custom = q && !q.native, tables = custom ? q.treasure : TREASURE, code;
    if (custom) {
      code = /^Weapon/.test(type.text) ? 'W' : /^Armor/.test(type.text) ? 'A' : /^Magic/.test(type.text) ? 'MI' : (d6() <= 3 ? 'S' : 'P');
    } else code = (/\((\w+)\)/.exec(type.text) || [])[1];
    var tbl = tables.filter(function (t) { return t[0].indexOf('(' + code + ')') !== -1; })[0];
    if (!tbl) return 'Treasure type ' + type.n + ': ' + esc(type.text);
    var item = rollOn(tbl);
    return 'Type ' + type.n + ' \u2192 ' + esc(tbl[0]) + ' ' + item.n + ': <b>' + esc(item.row[1]) + '</b> <small>' + esc(item.row[2]) + '</small>';
  }
  function rollRoom(room) {
    var pkg = PACKAGES[state.pkg], len = lengthFor(state.pkg), T = tablesFor(pkg);
    var out = [], size = rollOn(T['Room Size']), doors = rollOn(T['# Doors']);
    out.push('<b>Room ' + room + '</b>: ' + size.text + ' (' + size.n + ')');
    var nd = parseInt(doors.text, 10) || 1, dd = [];
    for (var i = 0; i < nd; i++) {
      var lock = i === 0 ? 'open' : rollOn(T['Locks & Traps']).text;
      var face = T['Door facing'] ? rollOn(T['Door facing']).text + ' ' : '';
      dd.push(face + lock);
    }
    out.push(nd + ' door' + (nd > 1 ? 's' : '') + ' (' + doors.n + '): ' + dd.join(', '));
    var band = room >= len.rooms ? 3 : Math.min(2, len.rooms === 22 ? Math.floor((room - 1) / 7) : Math.floor(room / 10));
    if (band === 3) out.push('Boss: <b>' + esc(pkg.m[3][0]) + '</b>');
    else {
      var mon = rollOn(T['# Monsters']);
      out.push('Monsters (' + mon.n + '): <b>' + mon.text + ' \u00d7 ' + esc(pkg.m[band][0]) + '</b>' + (pkg.m[band][7] ? ' <small>' + esc(pkg.m[band][7]) + '</small>' : ''));
    }
    var ch = rollOn(T['# Chests']);
    if (ch.text === 'SR') {
      var sr = SPECIAL_ROOMS[d6() - 1];
      out.push('Special Room: <b>' + esc(sr[1]) + '</b> <small>' + esc(sr[2]) + '</small>');
    } else {
      var nc = parseInt(ch.text, 10) || 0, cl = [];
      for (var c = 0; c < nc; c++) cl.push(rollOn(T['Locks & Traps']).text);
      out.push('Chests (' + ch.n + '): ' + (nc ? nc + ' \u2014 ' + cl.join(', ') : 'none'));
    }
    if (pkg.quest) pkg.quest.pois.forEach(function (x) { if (+x[0] === room) out.push('\u2605 <b>' + esc(x[1]) + '</b> <small>' + esc(x[2]) + '</small>'); });
    return out.join('<br>');
  }
  function initRoller() {
    var log = $('pd-roll-log'), roomEl = $('pd-r-room');
    if (!log) return;
    function say(html) {
      var d = document.createElement('div');
      d.innerHTML = html;
      log.insertBefore(d, log.firstChild);
      while (log.children.length > 12) log.removeChild(log.lastChild);
    }
    $('pd-r-d6').addEventListener('click', function () { say('d6: <b>' + d6() + '</b>'); });
    $('pd-r-d8').addEventListener('click', function () { say('d8: <b>' + d8() + '</b>'); });
    $('pd-r-gen').addEventListener('click', function () {
      var r = Math.max(1, parseInt(roomEl.value, 10) || 1);
      say(rollRoom(r));
      roomEl.value = Math.min(r + 1, lengthFor(state.pkg).rooms);
    });
    $('pd-r-loot').addEventListener('click', function () { say(rollTreasure(PACKAGES[state.pkg])); });
    $('pd-r-clear').addEventListener('click', function () { log.innerHTML = ''; });
  }

  // ================= Adventures =================
  // Package indexes to print a Dungeon Log (+ maps) for.
  function adventureList() {
    if (+state.tier === 9) return PACKAGES.map(function (p, i) { return p.tier === 9 ? i : -1; }).filter(function (i) { return i >= 0; });
    if (state.logs === 'all') return PACKAGES.map(function (p, i) { return p.tier > 0 && p.tier < 9 ? i : -1; }).filter(function (i) { return i >= 0; });
    if (state.logs === 'tier') return PACKAGES.map(function (p, i) { return p.tier === +state.tier ? i : -1; }).filter(function (i) { return i >= 0; });
    return [state.pkg];
  }
  function pathBlocks(list) {
    var b = [{ html: '<div class="pd-note">Clear each dungeon, then carry your hero to the next (see \u201cA Hero\u2019s Career\u201d). Tick a box when the boss falls.</div>' }];
    var tier = 0;
    list.forEach(function (i) {
      var p = PACKAGES[i];
      if (p.tier !== tier) { tier = p.tier; b.push({ html: '<h4 class="label">' + (tier === 9 ? (GEN.chainTitle || 'Generated quests') : tier ? 'Tier ' + tier : 'Quest series') + '</h4>', keep: true }); }
      b.push({ html: '<div class="pd-row pd-path-row"><span class="pd-ring"></span><span><b>' + esc(p.name) + '</b> <small>' +
        esc(p.m.slice(0, 3).map(function (m) { return m[0]; }).join(' \u2192 ')) + ' \u2192 boss <b>' + esc(p.m[3][0]) + '</b></small></span></div>' });
    });
    return b;
  }

  // ================= Full rulebook =================
  // Written as a complete restatement of the Pocket Dungeon 2.0 rules; every table is
  // rendered from the data above so the book and the reference pages never disagree.
  function H(t, sub) { return { html: '<h4 class="label">' + t + (sub ? ' <small>\u00b7 ' + sub + '</small>' : '') + '</h4>', keep: true }; }
  function P(t) { return { html: '<p class="pd-p">' + t + '</p>' }; }
  function L(t) { return { html: '<div class="pd-li">' + t + '</div>' }; }
  function EX(t) { return { html: '<div class="pd-ex"><b>Example.</b> ' + t + '</div>' }; }
  function ROW(a, b) { return { html: '<div class="pd-row"><span class="pd-roll">' + a + '</span><span>' + b + '</span></div>' }; }

  function bookChapters() {
    var ch = [];
    var credit = { html: '<div class="pd-credit">Pocket Dungeon 2.0 \u2014 a solitaire dungeon crawl. Original game by Jonathan Gilmour; 2.0 revision and expansion by Matt Mason. Rules restated for this booklet.</div>' };

    ch.push(['Rulebook \u00b7 Getting Started', [
      H('The game'),
      P('Pocket Dungeon is a solo dungeon crawl. You create a hero and explore a dungeon that is generated one room at a time as you play. Your goal is to fight through the monsters living there, find the boss in the 30th room, and defeat it.'),
      H('You will need'),
      L('This booklet: the Hero, Trappings and Dungeon Log pages, plus map pages.'),
      L('A pencil and an eraser.'),
      L('One six-sided die (d6) and one eight-sided die (d8).'),
      L('Optional: the profession, treasure and spell reference pages, so you don\u2019t have to look things up in the rulebook.'),
      H('Setting up'),
      P('On your first map page, the dungeon entrance is a door in a wall at the bottom centre of the grid. Your hero enters through it.'),
      P('Next, choose the monsters for this dungeon. For your first game, pick any <b>Tier 1</b> package from the Monster Manual at the back of this book. Copy it onto the Dungeon Log: the 1st monster in the rooms 1\u20139 row, the 2nd in 10\u201319, the 3rd in 20\u201329, and the boss in room 30. (The Dungeon Log pages in this booklet come already filled in.)'),
      P('<b>Short dungeon (optional).</b> For a quicker game, use 22 rooms instead of 30: monster bands 1\u20137, 8\u201314 and 15\u201321, with the boss in room 22.'),
      P('<b>Quests (optional).</b> A quest replaces the monster package with a fixed one and adds points of interest on set rooms, plus a goal (and often a bonus) to play for. The two PDQ quests also bring their own tables and treasure; the ten Tavern Board quests (TB1\u2013TB10) use the standard tables and name the hero tier they suit. Random quest makes a new one from a code: the same code always prints the same quest. See each Quest page.'),
      P('Then create your hero.'),
      credit
    ]]);

    var raceRows = RACE_ORDER.map(function (k) {
      var r = RACES[k], m = [];
      if (r.choice) m.push('+1 Agility or Willpower');
      ATTRS.forEach(function (a) { if (r.mods[a]) m.push((r.mods[a] > 0 ? '+' : '') + r.mods[a] + ' ' + ATTR_NAME[a]); });
      if (r.hp) m.push((r.hp > 0 ? '+' : '') + r.hp + ' Max HP');
      if (r.note) m.push(r.note);
      return ROW('', '<b>' + r.name + '</b> <small>(' + r.tag + ')</small><br>' + (m.join(', ') || 'No modifiers'));
    });
    ch.push(['Rulebook \u00b7 Creating a Hero', [
      H('1. Name'),
      P('Write your hero\u2019s name on the Hero page.'),
      H('2. Race', 'adjusts your attributes')].concat(raceRows, [
      H('3. Attributes'),
      P('Every hero has three attributes. <b>Strength</b> is physical power. It is the attack skill for most melee weapons, and it decides what you can wear and wield:'),
      ROW('0\u20132', 'Cloth Armor, Mithril Armor, buckler shields; dagger, Bladed Bracers, Archmage\u2019s Staff, wand, bow, Elven Bow.'),
      ROW('3\u20134', 'Everything above, plus leather armor and heater shields; all 1-handed weapons and the Double Glaive.'),
      ROW('5+', 'Everything above, plus platemail and tower shields; all 2-handed weapons.'),
      P('<b>Agility</b> is speed and dexterity, and the attack skill for most ranged weapons. <b>Movement = half your Agility, rounded up</b>, and never less than 1.'),
      P('<b>Willpower</b> is intellect and nerve, and the attack skill for combat spells. <b>Max Action Points (AP) = 2 \u00d7 Willpower.</b>'),
      H('Assigning points'),
      P('Share <b>9 points</b> between Strength, Agility and Willpower, with no more than 5 in any one. Then apply your race\u2019s modifiers. No attribute may end up below 0, so put points into any attribute your race lowers.'),
      EX('A Halfling takes \u22121 Strength and +1 Agility. Putting 5 points in Agility, 3 in Willpower and 1 in Strength gives Strength 0, Agility 6 and Willpower 3: Movement 3, Max AP 6.'),
      P('Write down your final attributes, your Movement and your Max AP.'),
      H('4. Profession'),
      P('Choose one of the seven professions in the next chapter. Pick one that suits your attributes and the way you like to play. Each has its own HP formula, restrictions and abilities.'),
      H('5. Hit Points'),
      P('Roll a d6 twice and keep the higher result. Add it to your profession\u2019s base HP, then apply any race HP modifier. That is your Max HP.'),
      H('6. Starting trappings'),
      P('Every hero begins with <b>2 Potions of Healing</b> (heal 4 HP each), worn <b>Cloth Armor (0A)</b>, and <b>either one weapon or two spells</b>. Spells are only possible if your profession can cast them. Check your Strength and profession before choosing a weapon.')
    ], WEAPON_ORDER.map(function (k) {
      var w = WEAPONS[k];
      return ROW('', '<b>' + w.name + '</b> <small>R' + w.r + ' D' + w.d + ' H' + w.h + ' \u00b7 ' + w.hnd + '-handed \u00b7 attack skill ' + ATTR_NAME[w.skill] + (w.need ? ' \u00b7 needs ' + w.need + ' Strength' : '') + '</small>');
    }), [P('Spells you choose go in your spell book. Circle them on the Spells page.')])]);

    var profs = [P('Abilities cost Action Points (AP). Subtract the cost from your current AP when you use one. Each ability can be used once per combat round.')];
    PROF_ORDER.forEach(function (k) {
      var pr = PROFS[k];
      profs.push({ html: '<h4 class="label pd-h-prof">' + pr.name + '</h4>', keep: true });
      profBlocks(k).forEach(function (b) { profs.push(b); });
    });
    ch.push(['Rulebook \u00b7 Professions', profs]);

    ch.push(['Rulebook \u00b7 Playing a Turn', [
      H('Overview'),
      P('Each turn your hero explores one new room. You roll on the DUN-GEN tables to build the room and its contents and draw it on the map. If there are monsters, you fight them. Afterwards you collect treasure, recover, and choose the next door.'),
      H('1. Equip'),
      P('At the start of the turn you may change equipment. You can have one weapon, one armor and one shield equipped, but no shield with a 2-handed weapon. Everything else stays in your inventory. Spellcasters also choose which spellbook spells to memorize, up to their profession\u2019s limit. Only memorized spells can be cast this turn.'),
      H('2. Generate the room'),
      P('Walk freely through rooms you have already explored until you open a door into unexplored space. Then roll:'),
      ROW('a', '<b>Size</b> (d6). Draw a room with exactly that many squares, in any shape. Try not to leave walled-off pockets of unused map.'),
      ROW('b', '<b># Doors</b> (d6). These are new doors, not counting the one you came through. Put them on any walls.'),
      ROW('c', '<b>Locks & Traps</b> (d6). Roll for every new door except one. The door you entered and one other door are always unlocked.'),
      ROW('d', '<b># Monsters</b> (d8). The monster type depends on how many rooms you have explored (see the Dungeon Log). Place them anywhere, spread as evenly as you can, with no more than one monster in each square next to the hero. <b>Room 30</b> skips this roll: it always holds the boss, alone.'),
      ROW('e', '<b># Chests</b> (d8). Place them anywhere; they don\u2019t take up monster space. A result of <b>SR</b> makes this a Special Room. Roll on the Special Room table and label the room.'),
      ROW('f', '<b>Locks & Traps</b> (d6) for each chest.'),
      P('If monsters are present, combat starts at once, with the hero in the square just inside the door. If not, go straight to Finishing the Turn.'),
      EX('A 6-square room, 2 \u00d7 3, gets 3 new doors. One of them rolls 4 and is marked <b>L</b> (locked). You also place one chest (<b>TC</b>) and two monsters (<b>M</b>). Draw the hero (<b>H</b>) just inside the entrance. Use any symbols you like, and track movement and kills on the map as you go.')
    ]]);

    ch.push(['Rulebook \u00b7 Combat', [
      P('Combat is fought in rounds, and a turn may take several. In each round the hero acts first, then every surviving monster acts.'),
      H('Hero action', 'choose one'),
      ROW('1', '<b>Move</b> up to your Movement in squares. You can\u2019t pass locked doors or squares with monsters in them. Moving out of the room means fleeing.'),
      ROW('2', '<b>Attack</b> with your equipped weapon or a memorized spell.'),
      ROW('3', '<b>Scroll:</b> read one scroll from your inventory, if your profession allows it. It is used up.'),
      H('Making an attack'),
      P('Choose a target within your range (R) that you can see. Line of sight is a straight line from the centre of your square to the centre of the target\u2019s square that isn\u2019t blocked by a door or a corner. Chests and other monsters don\u2019t block it. You can\u2019t attack into another room, even through an open door, although monsters can attack you through one.'),
      P('<b>Combat roll = d6 + attack skill + H.</b> The attack skill is the attribute named by your weapon, or Willpower for a combat spell. If the total <b>equals or beats</b> the monster\u2019s Defense (Def), you hit, and it loses HP equal to your damage (D).'),
      EX('A warrior with Strength 6 swings a sword (R1 D2 H1) at a Goblin (Def 10) and rolls a 3. 3 + 6 + 1 = 10, just enough to hit. The Goblin loses 2 HP.'),
      H('Free actions'),
      P('In addition to your action, you may use any potions, profession abilities and trinkets you have, but <b>each kind only once per round</b>. A Healing potion and an Explodify potion in the same round is fine; two Healing potions is not.'),
      H('Action Points'),
      P('Spells and abilities cost AP, which you subtract from current AP. You can\u2019t use something you can\u2019t pay for. Current AP never goes below 0 or above Max AP.'),
      H('Monster action', 'each monster, one of'),
      ROW('1', '<b>Attack</b> if the hero is within its range.'),
      ROW('2', '<b>Move</b> up to M squares toward the hero until it is in range. Only one monster may stand in each square next to the hero; any number can share other squares.'),
      P('A monster attacks by rolling a d6. A result within its Attack (Att) range hits for its D damage. Add up the damage from every hit in the round, then subtract your total armor and shield value (A) <b>once</b>, not once per hit. Take what\u2019s left off your HP.'),
      EX('Three Goblins (Att 1\u20132, D3) roll 2, 6 and 1, so two of them hit for 6 damage. The hero\u2019s platemail (2A) and heater shield (1A) absorb 3, and the hero loses 3 HP.'),
      P('Monster specials are triggered by the number rolled on the attack die, as listed in the Monster Manual.'),
      H('End of combat'),
      P('Combat ends when every monster is slain, when the hero flees, or when the hero dies.')
    ]]);

    ch.push(['Rulebook \u00b7 Finishing the Turn', [
      H('Loot check'),
      P('If monsters were slain in this room, roll a d6. If it is <b>at or under</b> the number slain, you find one treasure. Skip this if the room had no monsters.'),
      H('Chests & Special Rooms'),
      P('Open any chests. A locked chest needs an ability, spell or item to open. A trapped one deals 1 damage that armor can\u2019t stop. In a Special Room, take its benefit now.'),
      P('For each loot find and each opened chest, roll on the <b>Treasure Type</b> table, then on the matching item table.'),
      H('Restore AP'),
      P('Gain AP equal to your Willpower, up to your Max AP. You only regain AP after fully exploring a room, never after fleeing.'),
      H('Record progress'),
      L('Tick each monster slain. Every 5 = <b>1 Fudge Point</b>.'),
      L('Tick the room as explored and number it on the map. Every 5 rooms = <b>+1 Bonus Rating</b>. Your room count decides which monster appears next.'),
      H('Moving on'),
      P('Choose an unopened door. Locked doors need an ability, spell or item; trapped doors deal 1 damage that armor can\u2019t stop. Opening a door into unexplored space starts the next turn.'),
      H('Key rules'),
      L('<b>Adjacent</b> means the four squares up, down, left and right. Diagonals don\u2019t count.'),
      L('You may walk back through explored rooms to open chests you skipped or to revisit a Healing Font. This doesn\u2019t count as a turn and doesn\u2019t restore AP.'),
      L('One monster at most in each square next to the hero; other squares can hold any number.'),
      L('You start each fight just inside the door.'),
      H('Fleeing'),
      P('Using a move to leave the room means fleeing. Monsters whose M is <b>greater</b> than your Movement chase you; bosses never leave their room. If nothing chases you, combat ends. The room counts as unexplored: no AP, no loot check, no chests.'),
      P('Monsters you killed stay dead, so erase them and tick them as slain. Survivors heal to full and stay put. If you return and win, the room becomes explored and you get the loot check, chests and AP as normal.')
    ]]);

    ch.push(['Rulebook \u00b7 Growing Stronger', [
      H('Fudge Points', '1 per 5 monsters slain'),
      ROW('1 FP', 'Change any die roll by +1 or \u22121.'),
      ROW('3 FP', 'Permanent +1 to Strength, Agility or Willpower.'),
      ROW('3 FP', 'Permanent +3 Max HP.'),
      P('Spent Fudge Points are gone. They represent the hero learning from battle.'),
      H('Bonus Rating', '1 per 5 rooms explored'),
      P('Bonus Rating is never spent. It shows that treasure gets better the deeper you go. Apply it to <b>each</b> weapon, armor, shield or combat spell you <b>find</b>, never to things you already own.'),
      L('<b>Weapons</b> (W, XW or MI): add your full rating to D and/or H, split however you like. With BR 2, a found sword (D2 H0) can become D3 H1, D4 H0 or D2 H2.'),
      L('<b>Armor & shields</b>: +1A for every 3 BR. Every 2 BR not used on A can buy one magical aspect instead. Each aspect can only be added once to an item, but one item can have several.'),
      L('<b>Combat spells</b> (with R D H values): +1 to R, D or H for each point of BR. With BR 1, Magic Missile (R5 D1 H1) can become R6, D2 or H2.')
    ].concat(ASPECTS.map(function (a) { return ROW('', '<b>' + a[0] + '</b> <small>' + a[1] + ' while equipped</small>'); }), [
      H('Ending the adventure'),
      P('Entering room 30 means facing the boss. Kill it and explore its room to win. If your HP ever drops to 0 or below, your hero dies and the game is lost.'),
      P('You can flee the boss and keep exploring. If you do, you may only open doors that already exist, new rooms get no new doors, and they hold the rooms 20\u201329 monster plus chests as usual. The game ends when you go back and kill the boss.')
    ])]);

    ch.push(['Rulebook \u00b7 A Hero\u2019s Career', [
      P('A hero who survives can go on to the next dungeon.'),
      H('Selling gear', 'after a dungeon'),
      P('Keep whatever you like and sell the rest. Spells can\u2019t be sold. Record your total gold on the Hero page.'),
      ROW('Weapon', 'gold = R + D + H (+5 if exotic)'),
      ROW('Armor/Shield', 'gold = 3 \u00d7 A (+2 per aspect)'),
      ROW('Potion', '1 gold'),
      ROW('Scroll', '3 gold'),
      ROW('Trinket', '2 gold'),
      ROW('Magic Item', '+10 gold on top of its value'),
      H('A new dungeon'),
      P('Start fresh sheets and copy over: name, race, profession and gold; Strength, Agility, Willpower and Max HP (with any permanent gains); remaining Fudge Points; Bonus Rating; trappings; and your spell book. Recalculate Max AP (2 \u00d7 Willpower) and Movement (half Agility, rounded up).'),
      H('Dungeon tier'),
      P('Your tier is the number of dungeons you have completed plus one. A new hero starts at tier 1. Write your tier on the Hero page and pick your next monster package from that tier of the Monster Manual.'),
      H('Restock'),
      P('Before each new dungeon, gain 1 Potion of Healing, plus 1 Potion of Healing or Restoration for each tier of that dungeon.'),
      H('Upgrades'),
      P('Spend <b>10 gold per point</b> of Bonus Rating to add it to a weapon, armor, shield or combat spell you own. An item can never have more total Bonus Rating than your current rating.'),
      EX('A hero with BR 6 has a sword that already has 3 BR on it. They can pay 10, 20 or 30 gold to add 1, 2 or 3 more.')
    ]]);

    var tables = [];
    DUNGEN.forEach(function (t) {
      tables.push(H(t[0], t[1] + (t[3] ? ' \u00b7 ' + t[3] : '')));
      t[2].forEach(function (r) { tables.push(ROW(esc(r[0]), esc(r[1]))); });
    });
    tables.push(H('Special Room (SR)', 'd6 \u00b7 each appears once per dungeon; reroll repeats'));
    SPECIAL_ROOMS.forEach(function (r) { tables.push(ROW(r[0], '<b>' + esc(r[1]) + '</b> \u2014 ' + esc(r[2]))); });
    ch.push(['Rulebook \u00b7 Tables', tables.concat(treasureBlocks())]);

    ch.push(['Rulebook \u00b7 Spells', [
      L('Only professions that can cast may memorize spells, up to their limit.'),
      L('Choose which spellbook spells to memorize before entering an unexplored room. Only memorized spells can be cast.'),
      L('Casting costs the listed AP. Combat spells (with R D H values) need a combat roll, using Willpower as the attack skill.')
    ].concat(spellBlocks().slice(1))]);

    var mm = [
      P('Each package is one dungeon: three monster types for the rooms 1\u20139, 10\u201319 and 20\u201329 bands, and a boss in room 30. Choose a package from your hero\u2019s tier.'),
      ROW('Def', 'Defense: your combat roll must equal or beat it'),
      ROW('HP', 'hit points'),
      ROW('R', 'range of its attack; 1 = adjacent'),
      ROW('M', 'squares it moves per round'),
      ROW('Att', 'd6 results that hit you'),
      ROW('D', 'damage per hit'),
      ROW('Special', 'what happens on particular attack rolls')
    ];
    var tierSeen = 0;
    PACKAGES.forEach(function (pk) {
      if (pk.tier !== tierSeen) { tierSeen = pk.tier; mm.push({ html: '<h4 class="label pd-h-prof">Tier ' + pk.tier + '</h4>', keep: true }); }
      mm.push({ html: '<div class="pd-pk-name">' + esc(pk.name) + ' package</div>', keep: true });
      pk.m.forEach(function (m, i) {
        mm.push({ html: '<div class="pd-mm"><span class="pd-roll">' + (i === 3 ? 'Boss' : i + 1) + '</span><span><b>' + esc(m[0]) + '</b> <small>Def' + m[1] + ' HP' + m[2] + ' R' + m[3] + ' M' + m[4] + ' Att' + esc(m[5]) + ' D' + esc(m[6]) + '</small>' +
          (m[7] ? '<br><i>' + esc(m[7]) + '</i>' : '') + '</span></div>' });
      });
    });
    mm.push(credit);
    ch.push(['Rulebook \u00b7 Monster Manual', mm]);
    return ch;
  }

  // Four stapled booklets, in the order the book is meant to be used: Introduction,
  // Rulebook, Rulebook - cont, Character & Quest Stuff. Each group is one booklet and
  // is never split by the sheets-per-booklet setting.
  var PD_GROUPS = [
    { key: 'intro', label: 'Introduction' },
    { key: 'rulebook', label: 'Rulebook' },
    { key: 'rulebook2', label: 'Rulebook - cont' },
    { key: 'kit', label: 'Character & Quest Stuff' }
  ];

  function generate(mount, layout, setStatus) {
    mount.innerHTML = '';
    _diceHelped = false;
    _gutter = /^booklet/.test(($('tile') || {}).value || '');
    document.body.classList.toggle('booklet-mode', _gutter);   // measure with the booklet margins (no punch strip)
    var pg = state.pages, prof = PROFS[state.prof];
    var units = { intro: [], rulebook: [], rulebook2: [], kit: [] };
    function unit(group, label, pages) {
      if (!pages || !pages.length) return;
      pages.forEach(function (p) { mount.appendChild(p); });
      units[group].push({ label: label, pages: pages });
    }
    function one(group, label, p) { unit(group, label, [p]); }
    var chapters = pg.book ? bookChapters() : [];
    function chapter(group, title) {
      var ch = chapters.filter(function (c) { return c[0] === title; })[0];
      if (ch) unit(group, ch[0], flow(mount, ch[0], 'pd-book', ch[1]));
    }

    // 1. Introduction — the short rules; About this Book is added by layoutPages().
    if (pg.rules) unit('intro', 'How to Play', flow(mount, 'How to Play', 'pd-rules', ruleBlocks()));

    // 2. Rulebook — the learning chapters, then a fresh sheet to build a hero on.
    chapter('rulebook', 'Rulebook \u00b7 Getting Started');
    chapter('rulebook', 'Rulebook \u00b7 Creating a Hero');
    one('rulebook', 'Blank Character Page', blankHeroPage());
    chapter('rulebook', 'Rulebook \u00b7 Professions');
    if (pg.prof) unit('rulebook', 'Professions', flow(mount, state.blank ? 'Profession' : prof.name, 'pd-prof', profBlocks()));
    chapter('rulebook', 'Rulebook \u00b7 Spells');
    if (pg.spells && (state.blank || prof.spells)) unit('rulebook', 'Spells', flow(mount, 'Spells', 'pd-spells', spellBlocks()));
    chapter('rulebook', 'Rulebook \u00b7 Playing a Turn');
    chapter('rulebook', 'Rulebook \u00b7 Combat');
    chapter('rulebook', 'Rulebook \u00b7 Finishing the Turn');
    chapter('rulebook', 'Rulebook \u00b7 Growing Stronger');
    chapter('rulebook', 'Rulebook \u00b7 A Hero\u2019s Career');

    // 3. Rulebook - cont — the first dice page carries the rolling instructions.
    if (state.dice > 0) one('rulebook2', 'Dice Table with instructions', dicePage(mount, 0));
    if (pg.dungen) unit('rulebook2', 'Tables', flow(mount, 'DUN-GEN Tables', 'pd-dungen', dungenBlocks()));
    chapter('rulebook2', 'Rulebook \u00b7 Tables');
    chapter('rulebook2', 'Rulebook \u00b7 Monster Manual');
    if (pg.treasure) unit('rulebook2', 'Treasure', flow(mount, 'Treasure', 'pd-treasure', treasureBlocks()));
    if (state.tome && EXP.TOME) unit('rulebook2', 'Tome of Equipment', flow(mount, 'Tome of Equipment', 'pd-tome', tomeBlocks()));

    // 4. Character & Quest Stuff — everything used at the table, in play order.
    var dungeons = adventureList();
    if (dungeons.length > 1) unit('kit', 'Adventure Path', flow(mount, 'Adventure Path', 'pd-path', pathBlocks(dungeons)));
    var quests = [], logs = [], maps = [];
    dungeons.forEach(function (di) {
      var sub = dungeons.length > 1 ? (PACKAGES[di].tier && PACKAGES[di].tier !== 9 ? 'Tier ' + PACKAGES[di].tier : 'Quest') + ' \u00b7 ' + PACKAGES[di].name : '';
      if (PACKAGES[di].quest) quests = quests.concat(flow(mount, 'Quest \u00b7 ' + PACKAGES[di].quest.name, 'pd-quest', questBlocks(PACKAGES[di].quest)));
      if (pg.log) logs.push(logPage(di, state.blank && dungeons.length === 1));
      for (var i = 0; i < state.maps; i++) maps.push(mapPage(mount, i, sub));
    });
    unit('kit', 'Quest', quests);
    unit('kit', 'Dungeon Log', logs);
    if (pg.hero) one('kit', 'Hero', heroPage());
    if (pg.gear) one('kit', 'Trappings', gearPage());
    if (pg.tracker) one('kit', 'Trackers', trackerPage());
    for (var di0 = 1; di0 < state.dice; di0++) one('kit', 'Dice Table', dicePage(mount, di0));
    unit('kit', 'Dungeon Map(s)', maps);
    EXTRA_KEYS.forEach(function (k) { for (var i = 0; i < state[k]; i++) one('kit', FILLERS[k], extraPage(mount, k)); });

    var pages = [], plan = [];
    PD_GROUPS.forEach(function (g) {
      var from = pages.length;
      units[g.key].forEach(function (u) { u.pages.forEach(function (p) { pages.push(p); }); });
      plan.push({ key: g.key, label: g.label, units: units[g.key], from: from, to: pages.length });
    });
    if (!pages.length) { mount.innerHTML = ''; setStatus('Pick at least one Pocket Dungeon page.'); return; }
    var n = pages.length;
    // Leftover slots on the last sheet get the chosen filler (dice tables by default).
    var how = layout(pages, function () { var f = extraPage(mount, state.filler); f.setAttribute('data-filler', '1'); return f; }, plan);
    var h = hero();
    setStatus('Pocket Dungeon: ' + n + ' page' + (n > 1 ? 's' : '') + ' \u2192 ' + how + '.' +
      (h.errors.length && !state.blank ? ' Hero check: ' + h.errors.join(' ') : '') + ' Use Print to save as PDF.');
  }

  global.PocketDungeon = {
    init: init, generate: generate,
    // exposed for tests / console use
    _hero: hero, _state: function () { return state; }, _random: function () { randomHero(); return state; }, _balancedCells: balancedCells, _randInt: randInt, _data: { RACES: RACES, PROFS: PROFS, PACKAGES: PACKAGES, SPELLS: SPELLS }
  };
})(window);
