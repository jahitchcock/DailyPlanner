/* Pocket Dungeon expansions — data only, consumed by js/pocket-dungeon.js.
   - QUESTS: the "PDQ" premade quest series (Stonehands Dungeon, Cult of Mozozar) by
     Jonathan Gilmour, adapted to play in a generated dungeon: each point of interest
     is triggered on a fixed room number instead of a premade map.
   - Tavern Board quests (TB1-TB10): original quests written for this planner in the same
     format, with standard D&D-style themes. They are native PD 2.0 (`native: true`): stats
     follow the PD 2.0 tier lines and loot uses the standard treasure tables (`treasure: []`).
   - TOME: the Pocket Tome of Equipment loot expansion by Jonathan Gilmour.
   Both were written for Pocket Dungeon 1.0: monster stats are as published, with
   A (armor) shown as Def and H (hit range) shown as Att; Dexterity = Agility,
   Wisdom = Willpower, Speed = Movement. Descriptions are restated, not quoted. */
(function (global) {
  'use strict';

  // Monster rows use the PACKAGES format: [name, def, hp, r, m, att, d, special]
  // Treasure tables use the TREASURE format: [title, die, [[roll, name, detail]]]
  var QUESTS = [
    {
      id: 'pdq1', code: 'PDQ1', name: 'Stonehands Dungeon',
      intro: 'Stonehand, a particularly vicious giant, has terrorised your village for too long. The village elder sends you into his lair to kill him, with a Potion of Healing and a Potion of Restoration (AP) for the road. The moment you step inside, the entrance slams shut behind you. The only way out is through.',
      setup: [
        'For a new hero. Add 1 Potion of Healing and 1 Potion of Restoration to your inventory.',
        'The entrance door locks behind you; you cannot leave until Stonehand is dead.',
        'Keep your sheets when you win: the hero continues in PDQ2, Cult of Mozozar.'
      ],
      dungen: [
        ['Room Size', 'd6', [['1-2', '3 sq'], ['3-4', '4 sq'], ['5', '5 sq'], ['6', '6 sq']], 'Quest table'],
        ['# Doors', 'd6', [['1', '1'], ['2-5', '2'], ['6', '3']], 'Quest table'],
        ['Door facing', 'd4', [['1', 'North'], ['2', 'South'], ['3', 'East'], ['4', 'West']], 'Optional'],
        ['Locks', 'd6', [['1-4', 'Unlocked'], ['5-6', 'Locked']], 'No traps in this quest'],
        ['# Chests', 'd6', [['1-3', '0'], ['4-5', '1'], ['6', '2']], 'Quest table'],
        ['Treasure', 'd6', [['1-2', 'Weapon'], ['3-4', 'Armor'], ['5', 'Magic Item'], ['6', 'Scroll/Potion (d6: 1-3 S, 4-6 P)']], 'Roll on the quest tables']
      ],
      m: [
        ['Kobolds', 7, 3, 1, 1, '1-2', 2, '+2 kobolds in every room that has any.'],
        ['Goblins', 9, 6, 1, 1, '1-3', 3, 'With more than 2 in a room, half of them are archers with R3.'],
        ['Orcs', 10, 10, 1, 1, '1-4', 4],
        ['Stonehand the Giant', 12, 14, 1, 1, '1-5', 5, 'Before each round roll d6; on 6 he hurls a rock (R3 D3). If it hits, you cannot move for 2 rounds.']
      ],
      pois: [
        ['15', 'A \u00b7 Fountain of Rest', 'One use: drink to restore all HP and AP.'],
        ['20', 'Barracks', '+3 monsters in this room.'],
        ['28', 'Guard Post', 'Every monster in this room has +2 Def.'],
        ['29', 'B \u00b7 Rope Trap', 'Magic ropes bind you as you enter, and Stonehand hears it: this room counts as part of his lair and he comes for you. To break free, pick Strength, Agility or Willpower, then roll d6 + 2; you escape if the total is below that attribute (or by killing Stonehand). Try once per round.'],
        ['30', 'Stonehand\u2019s Lair', 'Treasure found here gets +2 Bonus Rating.']
      ],
      treasure: [
        ['Weapon (W)', 'd8', [
          ['1', 'Hand Axe', 'R1 D2 H0 \u00b7 1H \u00b7 STR'], ['2', 'Sword', 'R1 D2 H0 \u00b7 1H \u00b7 STR'],
          ['3', 'Dagger', 'R1 D1 H1 \u00b7 1H \u00b7 STR (Thief may use AGI)'],
          ['4', 'Pair of Daggers', 'R1 D1 H0 \u00b7 2H \u00b7 2 attacks; if both hit, +1D to one (Thief may use AGI)'],
          ['5', 'Battle Axe', 'R1 D3 H0 \u00b7 2H \u00b7 STR'],
          ['6', 'Iron Knuckles', 'R1 D1 H1 \u00b7 2H \u00b7 STR \u00b7 2 attacks; if both hit, +1D to each'],
          ['7', 'Bow', 'R3 D2 H0 \u00b7 2H \u00b7 AGI'], ['8', 'Wand', 'R3 D1 H1 \u00b7 WIL']]],
        ['Armor (A)', 'd6', [
          ['1', 'Cloth', '1A'], ['2', 'Leather', '2A'], ['3', 'Platemail', '3A'],
          ['4', 'Buckler', '1A'], ['5', 'Heater Shield', '2A'], ['6', 'Tower Shield', '3A']]],
        ['Potion (P)', 'd6', [
          ['1', 'Healing', 'Heal 4 HP'], ['2', 'Restoration', 'Restore all AP'],
          ['3', 'Explodify', 'Throw R3: D4 to the target square, D2 to adjacent squares'],
          ['4', 'Invisibility', 'Pass through one room unseen (not by the boss); you may open its chests'],
          ['5', 'Fire Breathing', 'D2 to every monster in a 4-square line'],
          ['6', 'Unstable', '+1 to a random attribute (1-2 STR, 3-4 AGI, 5-6 WIL)']]],
        ['Scroll (S)', 'd6', [
          ['1', 'Strength', '+1 STR for 5 rounds'], ['2', 'Agility', '+1 AGI for 5 rounds'], ['3', 'Willpower', '+1 WIL for 5 rounds'],
          ['4', 'Vigor', '+2 HP for 5 rounds'], ['5', 'Healing', 'Heal 8 HP'],
          ['6', 'Mapping', 'Reveal every room (contents too) connected to this one']]],
        ['Magic Item (MI)', 'd8', [
          ['1', 'Ring of Invisibility', '4 uses \u00b7 pass through rooms unseen; no chests or attacks while invisible'],
          ['2', 'Lucky Coin', '5 uses \u00b7 roll d6, 5-6: adjust a non-combat roll by \u00b11'],
          ['3', 'Pocket Thief', '5 uses \u00b7 unlock a door or chest'], ['4', 'Mithril Armor', '4A'],
          ['5', 'Ring of Teleport', '3 uses \u00b7 jump to any explored room'],
          ['6', 'Cartographer\u2019s Glasses', '8 uses \u00b7 see into an adjacent room without opening the door'],
          ['7', 'Bag of Items', '5 uses \u00b7 pull out a random item with 5 Bonus Rating; it vanishes when you leave the room'],
          ['8', 'Spellbook', 'Learn one spell from the quest spell list']]],
        ['Quest Spells', 'all need an attack roll', [
          ['', 'Fireball', 'R2 D4 H0 \u00b7 3 AP'], ['', 'Magic Missile', 'R5 D1 H1 \u00b7 1 AP \u00b7 two missiles, rolled separately'],
          ['', 'Heal', '2 AP \u00b7 heal 4 HP on d6 3-6 (no attack roll)'], ['', 'Fire Breath', 'R4 D2 H0 \u00b7 2 AP \u00b7 all monsters in a line'],
          ['', 'Grip of Terror', 'R4 D0 H0 \u00b7 2 AP \u00b7 target cannot move for 3 rounds'], ['', 'Fear', 'R2 D0 H0 \u00b7 2 AP \u00b7 target flees for 3 rounds'],
          ['', 'Shocking Grasp', 'R1 D3 H0 \u00b7 1 AP'], ['', 'Knock', 'R1 \u00b7 1 AP \u00b7 unlock a door or chest'],
          ['', 'Blink', '3 AP \u00b7 teleport to the last empty room you visited']]]
      ]
    },
    {
      id: 'pdq2', code: 'PDQ2', name: 'Cult of Mozozar',
      intro: 'Having somehow survived Stonehand, you are summoned by the elders: the king will reward whoever brings back proof that the cult leader nearby is dead. They have never had anyone this expendable to send. Several of them laugh as you leave.',
      setup: [
        'Not for a new hero: copy over your hero from Stonehands Dungeon.',
        'Keep only what you can equip. Everything else is sold for 2 Potions of Healing, 1 Potion of Restoration and a Lucky Coin.',
        'Use the standard Room Size and # Doors tables with the quest tables below.'
      ],
      dungen: [
        ['# Monsters', 'd8', [['1', '0'], ['2-3', '1'], ['4-5', '2'], ['6-7', '3'], ['8', '4']], 'Quest table'],
        ['Door facing', 'd4', [['1', 'North'], ['2', 'South'], ['3', 'East'], ['4', 'West']], 'Optional'],
        ['Locks', 'd6', [['1-4', 'Unlocked'], ['5-6', 'Locked']], 'No traps in this quest'],
        ['Treasure', 'd6', [['1-2', 'Weapon'], ['3-4', 'Armor'], ['5', 'Magic Item'], ['6', 'Scroll/Potion (d6: 1-3 S, 4-6 P)']], 'Roll on the quest tables']
      ],
      m: [
        ['Cultists', 13, 9, 1, 1, '1-2', 4, '+1 cultist per room; the extra one is a caster with R3.'],
        ['Fanatics', 15, 12, 1, 1, '1-3', 6],
        ['Priests', 17, 14, 3, 1, '1-4', 7],
        ['Mozozar', 18, 19, 1, 1, '1-5', '7*', 'Each round on d6 5-6 he summons an Imp adjacent (Imp: Def16 HP9 R1 M3 Att1-3 D5). *Damage is printed as \u201cD79\u201d; use 7 (or 9 for a harder fight).']
      ],
      pois: [
        ['8', 'A \u00b7 Treasure Store', '+2 monsters in this room.'],
        ['12', 'B \u00b7 Alchemy Lab', 'After combat, try to brew a potion of your choice: d6 6 succeeds (+1 if WIL is above 4), 1-5 deals 6 damage. Supplies for 5 attempts; you may come back.'],
        ['18', 'A \u00b7 Treasure Store', '+2 monsters in this room.'],
        ['22', 'C \u00b7 Library', 'Roll d8: 1-3 nothing, 4-6 two random scrolls, 7-8 a Spellbook.'],
        ['30', 'D \u00b7 The Cathedral', 'A Priest waits on the dais with +1 to every stat. When he dies, Mozozar bursts out of his shell and every exit slams shut: fight Mozozar.']
      ],
      treasure: [
        ['Weapon (W)', 'd8', [
          ['1', 'Hand Axe', 'R1 D4 H4 \u00b7 1H \u00b7 STR'], ['2', 'Sword', 'R1 D4 H4 \u00b7 1H \u00b7 STR'],
          ['3', 'Dagger', 'R1 D3 H5 \u00b7 1H \u00b7 STR (Thief may use AGI)'],
          ['4', 'Pair of Daggers', 'R1 D3 H4 \u00b7 2H \u00b7 2 attacks; if both hit, +1D to one'],
          ['5', 'Battle Axe', 'R1 D5 H4 \u00b7 2H \u00b7 STR'],
          ['6', 'Iron Knuckles', 'R1 D3 H5 \u00b7 2H \u00b7 2 attacks; if both hit, +1D to each'],
          ['7', 'Bow', 'R3 D4 H4 \u00b7 2H \u00b7 AGI'], ['8', 'Wand', 'R3 D3 H5 \u00b7 WIL']]],
        ['Armor (A)', 'd6', [
          ['1', 'Cloth', '3A'], ['2', 'Leather', '4A'], ['3', 'Platemail', '5A'],
          ['4', 'Buckler', '3A'], ['5', 'Heater Shield', '4A'], ['6', 'Tower Shield', '5A']]],
        ['Potion (P)', 'd6', [
          ['1', 'Healing', 'Heal 8 HP'], ['2', 'Restoration', 'Restore all AP'],
          ['3', 'Explodify', 'Throw R3: D6 to the target square, D4 to adjacent squares'],
          ['4', 'Invisibility', 'Pass through one room unseen (not by the boss); you may open its chests'],
          ['5', 'Fire Breathing', 'D4 to every monster in a 4-square line'],
          ['6', 'Unstable', '+1 to a random attribute (1-2 STR, 3-4 AGI, 5-6 WIL)']]],
        ['Scroll (S)', 'd6', [
          ['1', 'Strength', '+1 STR for 5 rounds'], ['2', 'Agility', '+1 AGI for 5 rounds'], ['3', 'Willpower', '+1 WIL for 5 rounds'],
          ['4', 'Vigor', '+2 HP for 5 rounds'], ['5', 'Healing', 'Heal 12 HP'],
          ['6', 'Mapping', 'Reveal every room (contents too) connected to this one']]],
        ['Magic Item (MI)', 'd8', [
          ['1', 'Ring of Invisibility', '4 uses \u00b7 pass through rooms unseen; no chests or attacks while invisible'],
          ['2', 'Lucky Coin', '5 uses \u00b7 roll d6, 5-6: adjust a non-combat roll by \u00b11'],
          ['3', 'Pocket Thief', '5 uses \u00b7 unlock a door or chest'], ['4', 'Mithril Armor', '6A \u00b7 any profession, no STR needed'],
          ['5', 'Ring of Teleport', '3 uses \u00b7 jump to any explored room'],
          ['6', 'Cartographer\u2019s Glasses', '8 uses \u00b7 see into an adjacent room without opening the door'],
          ['7', 'Bag of Items', '5 uses \u00b7 pull out a random item with 5 Bonus Rating; it vanishes when you leave the room'],
          ['8', 'Spellbook', 'Learn one spell from the quest spell list']]],
        ['Quest Spells', 'all need an attack roll', [
          ['', 'Fireball', 'R2 D6 H4 \u00b7 3 AP'], ['', 'Magic Missile', 'R5 D3 H5 \u00b7 1 AP \u00b7 two missiles, rolled separately'],
          ['', 'Heal', '2 AP \u00b7 heal 7 HP on d6 3-6 (no attack roll)'], ['', 'Fire Breath', 'R4 D4 H4 \u00b7 2 AP \u00b7 all monsters in a line'],
          ['', 'Grip of Terror', 'R4 D0 H4 \u00b7 2 AP \u00b7 target cannot move for 3 rounds'], ['', 'Fear', 'R2 D0 H4 \u00b7 2 AP \u00b7 target flees for 3 rounds'],
          ['', 'Shocking Grasp', 'R1 D5 H4 \u00b7 1 AP'], ['', 'Knock', 'R1 \u00b7 1 AP \u00b7 unlock a door or chest'],
          ['', 'Blink', '3 AP \u00b7 teleport to the last empty room you visited']]]
      ]
    },
    // ---- Tavern Board quests (TB1-TB10): written for this planner, native PD 2.0 ----
    // Stats follow the PD 2.0 tier stat lines, so they use the standard treasure tables.
    {
      id: 'tb1', code: 'TB1', name: 'The Goblin Warrens', native: true, tier: 1,
      intro: 'Goblins raided the hamlet of Millbrook at moonrise and dragged three villagers back to their warrens in the hill. The miller offers everything in his strongbox to whoever brings his family home.',
      setup: [
        'For a Tier 1 hero. Goal: kill Grishnak. Bonus: bring the three villagers out alive.',
        'A freed villager follows you: after you move, place them in any empty square next to you. They have 4 HP, no armor and no attacks.',
        'While a villager is with you, any monster attack roll of 1 hits the nearest villager instead of you.',
        'At the end, each surviving villager is worth 10 gold from the miller\u2019s strongbox.'
      ],
      dungen: [],
      m: [
        ['Goblin Sneaks', 9, 3, 1, 2, '1-2', 2, '+1 to any # Monsters result of 1 or more.'],
        ['Goblin Archers', 10, 4, 3, 1, '1-2', 3],
        ['Worg Riders', 11, 6, 1, 3, '1-2', 4],
        ['Grishnak the Goblin Chief', 12, 12, 1, 1, '1-2', 5, 'Att roll 3-4: blows his war horn; a Goblin Sneak arrives adjacent to him.']
      ],
      pois: [
        ['9', 'A \u00b7 Slave Pen', 'The first villager is tied up here. Free them after combat.'],
        ['17', 'Worg Kennels', '+2 monsters in this room (Worg Riders without riders: same stats).'],
        ['19', 'A \u00b7 Slave Pen', 'The second villager. One door out of this room is locked.'],
        ['26', 'A \u00b7 The Cookpot', 'The third villager is in the pot. Kill every monster within 3 rounds or the villager is lost.'],
        ['30', 'Throne of Bones', 'Grishnak and 2 Goblin Archers. Treasure found here gets +1 Bonus Rating.']
      ],
      treasure: []
    },
    {
      id: 'tb2', code: 'TB2', name: 'Crypt of the Forgotten King', native: true, tier: 1,
      intro: 'Beneath the ruined chapel lies King Aldric, buried with his crown and a curse. Since the new moon his dead have been walking out of the crypt. The abbess asks you to rekindle the old wards and lay him to rest.',
      setup: [
        'For a Tier 1 hero. Goal: destroy the Forgotten King.',
        'Three warding shrines stand in the crypt. Lighting a shrine takes your whole turn in its room with no monsters left.',
        'The King has +2 Def for each shrine left unlit when you reach room 30.',
        'Bonus: light all three and the abbess gives you a Potion of Healing and a scroll (roll on S).'
      ],
      dungen: [],
      m: [
        ['Skeletons', 9, 3, 1, 2, '1-2', 2],
        ['Crypt Zombies', 10, 4, 1, 1, '1-2', 3, 'Att roll 3: grabs you; you cannot move next round.'],
        ['Barrow Wights', 11, 6, 1, 1, '1-2', 4, 'Hit: Grave Chill \u2014 you cannot heal HP until combat ends.'],
        ['The Forgotten King', 13, 12, 1, 1, '1-2', 5, 'Att roll 3-4: raises a Skeleton adjacent to him.']
      ],
      pois: [
        ['7', 'A \u00b7 Shrine of Dawn', 'A warding shrine. Light it after combat.'],
        ['16', 'A \u00b7 Shrine of Noon', 'A warding shrine. Light it after combat.'],
        ['21', 'Ossuary', 'Bones rise as you enter: +2 Skeletons in this room.'],
        ['24', 'A \u00b7 Shrine of Dusk', 'A warding shrine. Light it after combat.'],
        ['30', 'The Royal Tomb', 'The Forgotten King. Treasure found here gets +1 Bonus Rating.']
      ],
      treasure: []
    },
    {
      id: 'tb3', code: 'TB3', name: 'The Sunken Temple', native: true, tier: 1,
      intro: 'The marsh has swallowed the old temple of the frog god, and its lizardfolk keepers have started taking fishermen from the reeds. A sage will pay well for the temple\u2019s jade idol, and the fishing village will pay better to see the raids stop.',
      setup: [
        'For a Tier 1 hero. Goal: kill the Swamp Hag and take the Jade Idol.',
        'From room 20 onward the temple is flooded knee-deep: Movement \u22121 (minimum 1) for you and for every monster without the Swim note.',
        'Bonus: carry the Jade Idol out (it fills one inventory slot) for 30 gold from the sage.'
      ],
      dungen: [],
      m: [
        ['Giant Frogs', 9, 3, 1, 2, '1-2', 2, 'Swim. Att roll 3: tongue pulls you 1 square toward it.'],
        ['Lizardfolk', 10, 4, 1, 1, '1-2', 3, 'Swim.'],
        ['Lizardfolk Shamans', 11, 6, 3, 1, '1-2', 4, 'Swim. Att roll 3: heals another monster in the room +3 HP.'],
        ['The Swamp Hag', 13, 12, 3, 1, '1-2', 5, 'Swim. Att roll 3-4: curse \u2014 \u22121 to your next attack roll\u2019s damage.']
      ],
      pois: [
        ['10', 'Collapsed Bridge', 'Cross by testing Agility (roll d6 \u2264 AGI) or take 2 damage (ignores armor).'],
        ['15', 'A \u00b7 Air Pocket', 'A dry ledge above the water: once, rest here to recover 4 HP and all AP.'],
        ['23', 'Leech Pool', 'You lose 1 HP at the start of each round while you stand in this room.'],
        ['30', 'Altar of the Frog God', 'The Swamp Hag and the Jade Idol. Treasure found here gets +1 Bonus Rating.']
      ],
      treasure: []
    },
    {
      id: 'tb4', code: 'TB4', name: 'The Bandit King\u2019s Hideout', native: true, tier: 1,
      intro: 'The tax wagon never reached the city. The magistrate has traced the bandits to a cave fort in the Greywood and wants the strongbox back before word spreads. Quietly, if possible.',
      setup: [
        'For a Tier 1 hero. Goal: defeat the Bandit King and recover the strongbox.',
        'Stealth: until the alarm is raised, roll # Monsters as normal but subtract 1 (minimum 0).',
        'The alarm is raised when you enter room 15, or earlier if you fail a trap. After the alarm, add 1 to every # Monsters result of 1 or more.',
        'Bonus: reach room 30 before the alarm is raised and the King fights alone, without his guard.'
      ],
      dungen: [],
      m: [
        ['Cutpurses', 9, 3, 1, 2, '1-2', 2],
        ['Bandit Archers', 10, 4, 3, 1, '1-2', 3],
        ['Bandit Bruisers', 11, 6, 1, 1, '1-2', 4],
        ['Red Hallard, Bandit King', 13, 12, 1, 2, '1-2', 5, 'Att roll 3-4: throws a knife (R3 D4) and steps back 1 square.']
      ],
      pois: [
        ['6', 'Sentry Post', '+1 Cutpurse, asleep at its post. Kill it in your first round or the alarm is raised.'],
        ['15', 'A \u00b7 The Alarm Bell', 'The alarm is raised. +1 monster in this room.'],
        ['22', 'Stolen Goods', 'After combat, roll twice on the Loot Check, keeping the better result.'],
        ['30', 'The Strongbox Vault', 'Red Hallard and 2 Bandit Bruisers (alone if the alarm never sounded). Treasure found here gets +1 Bonus Rating.']
      ],
      treasure: []
    },
    {
      id: 'tb5', code: 'TB5', name: 'The Haunted Mine', native: true, tier: 2,
      intro: 'Something woke in the deep seam of the Coppergate mine and the dead miners have been walking up the shafts ever since. The guild wants the seam sealed for good, and has handed you a keg of blasting powder to do it.',
      setup: [
        'For a Tier 2 hero. Goal: destroy the Pit Fiend\u2019s Shade, then blow the seam and get out.',
        'You carry the powder keg. It fills one inventory slot and you cannot use a 2-handed weapon while carrying it.',
        'If a fire attack hits you while you carry the keg, roll d6: on 1 it explodes for 8 damage and the quest fails.',
        'After the boss dies, light the fuse: you must move back through 3 explored rooms. Each round, roll d6: on 1, falling rock deals 3 damage (ignores armor).'
      ],
      dungen: [],
      m: [
        ['Kobold Tunnelers', 11, 6, 1, 2, '1-2', 4, '+2 to any # Monsters result of 1 or more.'],
        ['Dead Miners', 12, 8, 1, 1, '1-2', 5, 'Att roll 3: pickaxe sunder \u2014 your armor counts as 1 lower until you rest.'],
        ['Mine Specters', 13, 8, 1, 2, '1-2', 6, 'Pass through walls: ignore doors when moving.'],
        ['The Pit Fiend\u2019s Shade', 16, 18, 1, 2, '1-3', 6, 'Att roll 4-5: hurls a gout of hellfire (R4 D8). Fire attack.']
      ],
      pois: [
        ['8', 'Foreman\u2019s Office', 'A ledger and a key: the next locked door you meet opens freely.'],
        ['14', 'A \u00b7 Old Powder Store', 'Spare powder: you may throw 2 charges (R3, D6 to one square and D3 to adjacent squares).'],
        ['20', 'Cave-in', 'Test Strength (roll d6 \u2264 STR) to clear the rubble, or take 4 damage and try again next round.'],
        ['30', 'The Deep Seam', 'The Shade. After it falls, set the keg and run. Treasure found here gets +2 Bonus Rating.']
      ],
      treasure: []
    },
    {
      id: 'tb6', code: 'TB6', name: 'Spire of the Mad Wizard', native: true, tier: 2,
      intro: 'Thessaly the Bright went quiet thirty years ago. Last week her tower began to hum, and lightning has been striking the same field every night. The college of mages wants to know what she is building, and wants it stopped.',
      setup: [
        'For a Tier 2 hero. Goal: defeat Thessaly the Unbound.',
        'The door to room 30 is sealed by three runes. Collect all three rune keys before you can open it.',
        'Arcane locks: a locked door can be opened with Knock or a Pocket Thief, or by testing Willpower (roll d6 \u2264 WIL). A failed test deals 2 damage (ignores armor); you may try again.'
      ],
      dungen: [],
      m: [
        ['Animated Armor', 11, 6, 1, 2, '1-2', 4],
        ['Clockwork Guards', 12, 8, 1, 1, '1-2', 5, 'Att roll 3: repairs itself +3 HP.'],
        ['Bound Elementals', 13, 8, 2, 1, '1-2', 6, 'Att roll 3: lightning arc (R3 D4) at the hero.'],
        ['Thessaly the Unbound', 16, 18, 4, 1, '1-3', 6, 'Att roll 4: chain lightning (R4 D8). Att roll 5: teleports to any empty square in the room.']
      ],
      pois: [
        ['10', 'A \u00b7 Rune of Fire', 'A rune key, held by an extra Bound Elemental.'],
        ['18', 'A \u00b7 Rune of Frost', 'A rune key in a trapped chest (roll the trap).'],
        ['24', 'Library of Whispers', 'Roll d6: 1-2 a curse (\u22121 WIL until the end of the quest), 3-5 a random scroll, 6 learn one spell from the Spells page.'],
        ['26', 'A \u00b7 Rune of Storm', 'A rune key. +1 Clockwork Guard in this room.'],
        ['30', 'The Orrery', 'Thessaly, unless any rune key is missing. Treasure found here gets +2 Bonus Rating.']
      ],
      treasure: []
    },
    {
      id: 'tb7', code: 'TB7', name: 'The Wyrmling\u2019s Hoard', native: true, tier: 2,
      intro: 'A young green dragon has settled in the old dwarf hold above Fernmere, and the kobold tribes have flocked to worship it. The baron wants it gone before it grows any larger.',
      setup: [
        'For a Tier 2 hero. Goal: slay Viridax the green wyrmling.',
        'Poison mist fills rooms 20-29: at the start of each round there, roll d6. On 1 you lose 1 HP (ignores armor).',
        'Bonus: take the dragon egg in room 25 back to the baron for 40 gold. It fills one inventory slot.'
      ],
      dungen: [],
      m: [
        ['Kobold Zealots', 11, 6, 1, 2, '1-2', 4, '+2 to any # Monsters result of 1 or more.'],
        ['Kobold Trapmasters', 12, 8, 3, 1, '1-2', 5, 'Locked doors in rooms with Trapmasters are trapped instead.'],
        ['Drakes', 13, 8, 1, 2, '1-2', 6, 'Att roll 3: poison bite, 1 HP (ignores armor).'],
        ['Viridax the Green', 16, 18, 2, 2, '1-3 \u00d72', '5 \u00d72', 'Bite and claw. Att roll 4-5 on either: poison breath, D6 to you and every square next to you (ignores armor).']
      ],
      pois: [
        ['12', 'Dwarven Forge', 'After combat, spend 10 gold to give one weapon or armor +1 Bonus Rating (above your current BR).'],
        ['19', 'Shrine of Scales', 'The kobolds\u2019 altar: smash it (one action) and every Kobold in the dungeon has \u22121 Def.'],
        ['25', 'A \u00b7 The Clutch', 'The dragon egg, guarded by 2 Drakes.'],
        ['30', 'The Hoard', 'Viridax. Treasure found here gets +2 Bonus Rating; roll one extra treasure.']
      ],
      treasure: []
    },
    {
      id: 'tb8', code: 'TB8', name: 'Siege of Thornwall Keep', native: true, tier: 2,
      intro: 'An orc warband has Thornwall Keep surrounded and the walls will not hold another week. You are sent through the sally tunnels to break the siege from inside their camp, one war engine at a time.',
      setup: [
        'For a Tier 2 hero. Goal: kill the Warlord.',
        'Four war engines stand in the camp. Destroying one takes your whole turn in its room once its crew is dead.',
        'Each engine destroyed costs the Warlord 3 Max HP. Each engine still standing when you reach room 30 fires once at you as the fight begins (D4, ignores armor).',
        'Bonus: destroy all four and the keep\u2019s garrison rides out: the Warlord starts the fight at half HP.'
      ],
      dungen: [],
      m: [
        ['Orc Raiders', 11, 6, 1, 2, '1-2', 4, '+2 to any # Monsters result of 1 or more.'],
        ['Orc Archers', 12, 8, 4, 1, '1-2', 5],
        ['Ogre Siege-crew', 13, 8, 1, 1, '1-2', 6, 'Att roll 3: shoves you 2 squares away.'],
        ['Ghorza the Warlord', 16, 18, 1, 2, '1-3', 6, 'Att roll 4-5: war cry \u2014 an Orc Raider arrives at the nearest door.']
      ],
      pois: [
        ['8', 'A \u00b7 Catapult', 'A war engine with its crew.'],
        ['14', 'A \u00b7 Battering Ram', 'A war engine with its crew.'],
        ['17', 'Prisoner Cages', 'Free the captive soldiers: the next room\u2019s # Monsters is 0.'],
        ['21', 'A \u00b7 Siege Tower', 'A war engine with its crew.'],
        ['27', 'A \u00b7 Ballista', 'A war engine with its crew.'],
        ['30', 'The Warlord\u2019s Tent', 'Ghorza. Treasure found here gets +2 Bonus Rating.']
      ],
      treasure: []
    },
    {
      id: 'tb9', code: 'TB9', name: 'The Underdark Gate', native: true, tier: 3,
      intro: 'Far below the dwarf roads a gate has opened onto the Underdark, and drow raiders and worse are pouring up through it. The Deepking\u2019s last order before the halls fell silent: seal it, whatever it costs.',
      setup: [
        'For a Tier 3 hero. Goal: destroy the Elder Brain and seal the gate.',
        'Three anchor stones hold the gate open. Breaking one takes your whole turn in its room once no monsters remain.',
        'The Elder Brain heals 4 HP at the start of each round for every anchor stone still standing.',
        'Psychic static: whenever you spend AP in rooms 25-30, roll d6. On 1, the AP is spent with no effect.'
      ],
      dungen: [],
      m: [
        ['Drow Blademasters', 17, 10, 1, 2, '1-3', 6, 'Att roll 4: second strike (D4).'],
        ['Hook Horrors', 17, 12, 1, 1, '1-3', 6, 'Att roll 4: hooks you; you cannot move next round.'],
        ['Mind Flayers', 17, 14, 1, 1, '1-3', 6, 'Att roll 4: mind blast (R3 D3) ignoring armor.'],
        ['The Elder Brain', 19, 22, 6, 0, '1-3', 8, 'Never moves. Att 4: psychic lance (R6 D6, ignores armor). Att 5: dominates you \u2014 you lose your next action. Att 6: summons a Mind Flayer adjacent.']
      ],
      pois: [
        ['11', 'A \u00b7 Anchor Stone', 'One of the three stones holding the gate.'],
        ['16', 'Dwarven Waystation', 'Once, rest here: recover all HP and AP.'],
        ['20', 'A \u00b7 Anchor Stone', 'Guarded by an extra Hook Horror.'],
        ['27', 'A \u00b7 Anchor Stone', 'One of the three stones holding the gate.'],
        ['30', 'The Gate', 'The Elder Brain. Treasure found here gets +3 Bonus Rating.']
      ],
      treasure: []
    },
    {
      id: 'tb10', code: 'TB10', name: 'Lair of the Lich Queen', native: true, tier: 3,
      intro: 'Queen Morwen did not die when her kingdom did. Her soul is bound in a phylactery that her servants broke into three shards and hid in her necropolis. While any shard survives she cannot be destroyed for good. This is the last walk, hero.',
      setup: [
        'For a Tier 3 hero. Goal: destroy all three phylactery shards and the Lich Queen.',
        'Destroying a shard takes your whole turn in its room once no monsters remain.',
        'Each shard still intact when you reach room 30 gives Morwen +5 Max HP and +1 Def.',
        'If Morwen falls while any shard survives, she reforms in room 30 the next time you enter it, at full HP. Only with every shard destroyed is she gone.'
      ],
      dungen: [],
      m: [
        ['Death Knights', 17, 10, 1, 1, '1-3', 6, 'Att roll 4: unholy smite (+3 damage).'],
        ['Banshees', 17, 12, 2, 2, '1-3', 6, 'Pass through walls. Att roll 4: wail \u2014 lose 2 AP.'],
        ['Bone Golems', 17, 14, 1, 1, '1-3', 6, 'Immune to Fear and Grip of Terror.'],
        ['Morwen the Lich Queen', 19, 24, 6, 1, '1-3', 8, 'Att 4: finger of death (R6 D10). Att 5: raises a Death Knight adjacent. Att 6: drains 4 HP (ignores armor) and heals that much.']
      ],
      pois: [
        ['9', 'A \u00b7 First Shard', 'Held in a trapped reliquary (roll the trap before you can break it).'],
        ['15', 'Hall of the Fallen', 'Ghosts of the queen\u2019s victims: test Willpower (roll d6 \u2264 WIL). Pass: +1 Fudge Point. Fail: lose 3 HP (ignores armor).'],
        ['19', 'A \u00b7 Second Shard', 'Guarded by 2 Bone Golems.'],
        ['26', 'A \u00b7 Third Shard', '+2 Banshees in this room. One carries the shard: it breaks when the last Banshee here dies.'],
        ['30', 'The Throne of Ages', 'Morwen. Treasure found here gets +3 Bonus Rating.']
      ],
      treasure: []
    }
  ];

  // ---- Pocket Tome of Equipment ----
  // sections: [title, roll on the d8 Tome table, intro, subtables[[name, die, [[roll, name, detail]]]]]
  var TOME = {
    rules: [
      ['How to roll', 'Roll d8 on the Tome table for the kind of loot, then roll for the sub-table, then for the item.'],
      ['Scaling values', '\u201c1 per 3 HP\u201d and similar mean a third of that number, rounded down. For example, healing of 1 HP per 3 Max HP heals 5 if your Max HP is 15\u201317.'],
      ['Starting weapons', 'A new hero may only start with a Sword, Hand Axe, Wand or Bow. Everything else has to be found.'],
      ['Blessed & Cursed items', 'When you find a weapon you may spend 3 Bonus Rating to mark it with *. When you first equip it, roll d6: 1-4 it is Blessed, 5-6 Cursed; then roll on that table. A cursed item can\u2019t be taken off until the curse is removed or the item is destroyed.'],
      ['Learning spells', 'No spellbook needed: a Wizard pays 4 Fudge Points and a Ranger 5 to learn a spell. Memorized-spell limits still apply, and spells can only be swapped outside combat.'],
      ['Elements', 'Monsters may have an Elemental Strength and Weakness (roll d6: 1 Material, 2 Aether, 3 Fire, 4 Air, 5 Water, 6 Earth). Attacks of their strength do half damage to them; attacks of their weakness do +50%. Their own attacks count as their strength element.'],
      ['Throwing potions', 'Throwing a potion is your combat action: R3, hits on d6 1-4. Drinking one is a free action.']
    ],
    index: [['1-3', 'Weapons & Armor (Mundane)'], ['4-5', 'Potions'], ['6', 'Scrolls'], ['7', 'Magic Weapons & Armor'], ['8', 'Magic Items']],
    sections: [
      ['Mundane Equipment', 'd8 1-3', 'Roll d6 for the type.', [
        ['1 \u00b7 Melee Weapons', 'd8', [
          ['1', 'Hand Axe', 'R1 D2 H0 \u00b7 1H'], ['2', 'Sword', 'R1 D2 H0 \u00b7 1H'], ['3', 'Battle Axe', 'R1 D3 H0 \u00b7 2H'],
          ['4', 'Mace', 'R1 D3 H0 \u00b7 1H'], ['5', 'War Hammer', 'R1 D3 H1 \u00b7 2H'], ['6', 'Polearm', 'R2 D2 H0 \u00b7 2H'],
          ['7', 'Glaive', 'R2 D3 H0 \u00b7 2H \u00b7 can only hit targets exactly 2 squares away'],
          ['8', 'Military Fork', 'R2 D2 H0 \u00b7 2H \u00b7 leave it in a target you hit to pin it in place; pick it up after combat']]],
        ['2 \u00b7 Small Weapons', 'd6', [
          ['1', 'Mercygiver', 'R1 D1 H2 \u00b7 1H'], ['2', 'Stiletto', 'R1 D2 H1 \u00b7 1H'],
          ['3', 'Dagger', 'R1 D1 H1 \u00b7 1H \u00b7 Thief may use AGI'],
          ['4', 'Pair of Daggers', 'R1 D1 H0 \u00b7 2H \u00b7 2 attacks; if both hit, +1D to one'],
          ['5', 'Iron Knuckles', 'R1 D1 H1 \u00b7 2H \u00b7 2 attacks; if both hit, +1D to each'], ['6', 'Cleaver', 'R1 D3 H0 \u00b7 1H']]],
        ['3 \u00b7 Ranged Weapons', 'd6', [
          ['1', 'Bow', 'R4 D2 H0 \u00b7 2H \u00b7 AGI'], ['2', 'Crossbow', 'R4 D2 H1 \u00b7 1H \u00b7 AGI'], ['3', 'Sling', 'R4 D1 H2 \u00b7 1H \u00b7 AGI'],
          ['4', 'Longbow', 'R5 D3 H1 \u00b7 2H \u00b7 AGI'],
          ['5', 'Throwing Axe', 'R3 D2 H0 \u00b7 1H \u00b7 STR \u00b7 one throw per fight; recover it afterwards'],
          ['6', 'Bolo', 'R4 D1 H2 \u00b7 1H \u00b7 AGI \u00b7 one throw per fight; a hit pins the target']]],
        ['4 \u00b7 Exotic Weapons', 'd6', [
          ['1', 'Wand', 'R3 D1 H1 \u00b7 WIL'], ['2', 'Whip', 'R3 D1 H0 \u00b7 STR'],
          ['3', 'Short Spear', 'R1 D2 H0 \u00b7 STR \u00b7 can attack diagonally'],
          ['4', 'Sword Breaker', 'R1 D2 H1 \u00b7 skip your attack to gain +3A this round'],
          ['5', 'Spiked Glove', 'R1 D1 H1 \u00b7 can\u2019t be disarmed (can be destroyed)'],
          ['6', 'Greatbow', 'R5 D3 H2 \u00b7 AGI \u00b7 a hit halves the target\u2019s Move']]],
        ['5 \u00b7 Armor', 'd6', [
          ['1', 'Cloth', '1A'], ['2', 'Leather', '2A'], ['3', 'Plate Mail', '3A'],
          ['4', 'Buckler', '1A'], ['5', 'Heater Shield', '2A'], ['6', 'Tower Shield', '3A']]],
        ['6 \u00b7 Accessories', 'd6', [
          ['1', 'Helmet', ''], ['2', 'Gloves', ''], ['3', 'Boots', ''], ['4', 'Necklace', ''], ['5', 'Ring', ''],
          ['6', 'Belt', 'Accessories take only aspects or a Blessing/Curse from Bonus Rating']]]
      ]],
      ['Potions', 'd8 4-5', 'Roll d6 for the type.', [
        ['1-2 \u00b7 Offensive (thrown)', 'd6', [
          ['1', 'Explodify', 'D4 to the target square, D2 to adjacent squares'],
          ['2', 'Fire Breathing', 'D2 to every monster in a 4-square line'],
          ['3', 'Acid', 'Target takes 1 damage at the end of every round, or destroys 1 item'],
          ['4', 'Sticky Potion', 'Target can\u2019t move for 5 rounds'],
          ['5', 'Sunburst', 'On entering: all monsters stunned 1 round. In combat: each monster rolls d6, 4-6 loses its turn'],
          ['6', 'Monster Bait', 'Every monster in range attacks the target next round']]],
        ['3-4 \u00b7 Instant', 'd6', [
          ['1', 'Healing', 'Heal 1 HP per 3 Max HP'], ['2', 'Resting', 'Restore all AP'], ['3', 'Stoneskin', '+2A for 3 rounds'],
          ['4', 'Liquid Locksmith', 'Open one locked door or chest'],
          ['5', 'Unidentifiable', 'Drink, then roll on the potion tables and apply that effect'],
          ['6', 'Alchemist Fire', 'One square can\u2019t be entered for 3 turns']]],
        ['5-6 \u00b7 Augmentation', 'd8', [
          ['1', 'Invisibility', 'Pass through one room unseen (not by the boss); you may open its chests'],
          ['2', 'Regeneration', 'Regain 1 HP per round until combat ends'],
          ['3', 'Elemental Strength', 'Roll an element: its attacks do half damage to you'],
          ['4', 'Unstable', 'd6 1-4: +1 to a random attribute; 5-6: \u22121'],
          ['5', 'Growth', '+1R, +1 Move and +2 STR for 5 rounds'],
          ['6', 'Rejuvenation', '+2 AP and +2 HP each round for 5 rounds, or until a monster hits you'],
          ['7', 'Haste', 'One extra action per round for 5 rounds'],
          ['8', 'Liquefaction', 'Four floor squares turn liquid; nothing enters or leaves them for 3 turns']]]
      ]],
      ['Scrolls', 'd8 6', 'Roll d6 for the type (1-2 Offensive, 3-4 Instant, 5-6 Augmentation). Offensive scrolls use WIL to hit.', [
        ['Offensive', 'd6', [
          ['1', 'Lightning', 'R5 D1 H1 \u00b7 after a hit, attack again; repeat until you miss'],
          ['2', 'Decay', 'Attack every monster; each one hit deals half damage (round down) for 5 rounds'],
          ['3', 'Banishment', 'On a hit, send a monster to an adjacent room of your choice (it heals; fight it there later)'],
          ['4', 'Control', 'On a hit, you choose the monster\u2019s target next round (its kills don\u2019t count for you)'],
          ['5', 'Destruction', 'Roll d6: 1-3 you take half your Max HP (unblockable); 4-6 the chosen monster takes \u00be of its Max HP'],
          ['6', 'Fireball', 'R2 D4 H0']]],
        ['Instant', 'd6', [
          ['1', 'Healing', 'Heal 1 HP per 3 Max HP'],
          ['2', 'Mapping', 'Reveal every room (contents too) connected to this one'],
          ['3', 'Treasure Finding', 'Make 2 treasure rolls now'],
          ['4', 'Divination', 'Learn whether a * item is Blessed or Cursed before equipping it'],
          ['5', 'Disenchant', 'Remove a Blessing or Curse from an item'],
          ['6', 'Ruin', 'Destroy 1 item, or halve a monster\u2019s damage']]],
        ['Augmentation', 'd8', [
          ['1', 'Strength', '+1 STR for 5 rounds'], ['2', 'Agility', '+1 AGI for 5 rounds'], ['3', 'Willpower', '+1 WIL for 5 rounds'],
          ['4', 'Vigor', '+2 HP for 5 rounds'],
          ['5', 'Blessing', 'Lift a Curse, or bless an uncursed item'],
          ['6', 'Elemental Protection', 'Half damage from one element of your choice'],
          ['7', 'Empowerment', 'Double every stat of your spells for 5 rounds, or until a monster hits you'],
          ['8', 'Supremacy', 'Your armor becomes 10A until the room is cleared; take 1 unblockable damage each round']]]
      ]],
      ['Magic Weapons & Armor', 'd8 7', 'Roll d8: 1-4 weapon, 5-8 armor.', [
        ['Weapons', 'd8', [
          ['1', 'Blacksmith\u2019s Hammer', 'R1 D3 H0 \u00b7 1H \u00b7 sacrifice it to add 5 Bonus Rating to another item'],
          ['2', 'Dwarven Pickaxe', 'R1 D2 H1 \u00b7 2H \u00b7 dig an exit through an adjacent wall if a room fits beyond it'],
          ['3', 'Unmaker', 'R1 D2 H1 \u00b7 1H \u00b7 on each kill roll d8; on 8 store a soul. Spend a soul to slay a non-boss you hit'],
          ['4', 'Life Drinker', 'R1 D3 H0 \u00b7 1H \u00b7 heal 1 HP for every 4 damage dealt (carries between fights)'],
          ['5', 'Dagger of Blasting', 'R1 D1 H2 \u00b7 1H \u00b7 roll d6 on a hit; on 6, double damage'],
          ['6', 'Chaos Blade', 'R1 D2 H1 \u00b7 1H \u00b7 roll d6 on each hit: 1 you teleport to an adjacent room, 2 double damage, 3 its damage hits you, 4 an extra attack for 2 rounds, 5 a non-boss dies, 6 it becomes a plain sword'],
          ['7', 'Shifting Weapon', 'R0 D0 H0 + 3 points (and Bonus Rating) to split between R/D/H outside combat; 5 reshapes, then it breaks. No aspects or blessings'],
          ['8', 'Salvation Blade', 'R1 D2 H1 \u00b7 below \u215b of your HP it gains +2D (+\u00bc BR) and +3H (+\u215b BR)']]],
        ['Armor', 'd6', [
          ['1', 'Mithril Armor', '4A \u00b7 any profession, no STR needed'],
          ['2', 'Helmet of Blinding', '2A \u00b7 10 uses: \u22122 to a monster\u2019s attack roll'],
          ['3', 'Force Shield', '2A \u00b7 5 uses: negate every attack this round (you can\u2019t attack); then adjacent monsters are knocked back 3 squares'],
          ['4', 'Swift Armor', '2A \u00b7 any profession, no STR needed \u00b7 +1 to ranged attack rolls against you (they miss more)'],
          ['5', 'Deathbound Armor', '10A \u00b7 lose 2 HP per kill; can\u2019t be removed until the dungeon ends'],
          ['6', 'Arcane Helm', '1A \u00b7 recover 1 AP every other combat round']]]
      ]],
      ['Magic Items', 'd8 8', 'Roll d8 for the type (1-2 Trinkets, 3-4 Rings, 5-6 Accessories, 7-8 Enhancements).', [
        ['Trinkets', 'd8', [
          ['1', 'Lucky Coin', '5 uses \u00b7 roll d6, 5-6: adjust a non-combat roll by \u00b11'],
          ['2', 'Pocket Thief', '5 uses \u00b7 unlock a door or chest'],
          ['3', 'Alchemist\u2019s Flask', 'Pour in a potion, drink any time and roll d8: 1-3 heal \u00bd HP, 4-5 all AP, 6 +3 Move for 5 rounds, 7 lose \u215b HP, 8 sick: no move or attack for 2 rounds'],
          ['4', 'Coward\u2019s Horn', '3 uses \u00b7 monsters stop fighting and return to their room, ignoring you for 5 turns unless attacked'],
          ['5', 'Chaos Coin', '5 uses \u00b7 roll a new Blessing/Curse on any item'],
          ['6', 'Orb of Negation', '1 use \u00b7 monsters in the next room lose all specials and elements'],
          ['7', 'Flux Disc', '3 uses \u00b7 rearrange every monster in the room (normal placement rules)'],
          ['8', 'Wand of Blink', '10 uses \u00b7 swap places with any monster']]],
        ['Rings', 'd6', [
          ['1', 'Ring of Teleport', '3 uses \u00b7 jump to any explored room'],
          ['2', 'Phoenix Ring', '1 use \u00b7 at 0 HP, return to half HP'],
          ['3', 'Ring of Invisibility', '4 uses \u00b7 pass through rooms unseen; no chests or attacks while invisible'],
          ['4', 'Ring of Spell Storage', 'Store one spell and cast it as if memorized'],
          ['5', 'Ring of Fortitude', '3 uses \u00b7 +1A for 5 rounds or until hit'],
          ['6', 'Ring of Quick Action', 'One extra non-attack action each round']]],
        ['Accessories', 'd6', [
          ['1', 'Boots of Quickness', '+1 Movement'],
          ['2', 'Adventurer\u2019s Goggles', '6 uses \u00b7 roll treasure 3 times and keep one'],
          ['3', 'Cartographer\u2019s Glasses', '8 uses \u00b7 see into an adjacent room without opening the door'],
          ['4', 'Bag of Items', '5 uses \u00b7 a random item with 5 Bonus Rating; it vanishes when you leave the room'],
          ['5', 'Chaos Coin', '5 uses \u00b7 roll a new Blessing/Curse on any item'],
          ['6', 'Lens of Clarity', '5 uses \u00b7 +1 to an attack roll']]],
        ['Enhancements', 'd6', [
          ['1', 'Aspect Gem', 'Set into a weapon or armor to add one aspect (max 2 gems per item)'],
          ['2', 'Magical Whetstone', '+3D to a weapon for 5 rounds'], ['3', 'Oil of True Striking', '+3H to a weapon for 5 rounds'],
          ['4', 'Holy Water', 'Lift a Curse, or bless an uncursed item'], ['5', 'Powdered Wind', '+3R to a weapon for 10 rounds'],
          ['6', 'Hasteweed', 'One extra action per round for 3 rounds']]]
      ]],
      ['Blessings & Curses', '* items', 'Roll d6 when you first equip a * item: 1-4 roll a Blessing (d6), 5-6 roll a Curse (d8).', [
        ['Blessings', 'd6', [
          ['1', 'Vigor', 'Regain 1 AP every other combat round'],
          ['2', 'Vampiric', 'Weapons only: heal 1 HP per 4 damage dealt (armor: reroll)'],
          ['3', 'Quickened', 'Each round roll d6; on 5-6 take an extra action'],
          ['4', 'Sharpened', 'Weapons: roll d6 on each hit, 6 = double damage (useless on armor)'],
          ['5', 'Elemental', 'Weapon gains a rolled element; on armor/accessories, that element\u2019s damage to you drops by 1 per 4'],
          ['6', 'Troll\u2019s Blood', 'Regain 1 HP every other combat round']]],
        ['Curses', 'd8', [
          ['1', 'Weakness', 'Your highest attribute drops by 1 per 5 points'],
          ['2', 'Dull', 'The item loses half its base stats (rounded up): D and H, or A'],
          ['3', 'Slow', '\u22121 Movement; each round on d6 1 you can\u2019t move'],
          ['4', 'Elemental Weakness', 'A rolled element deals +1 damage per 4 to you'],
          ['5', 'Heavy', 'A 1H weapon becomes 2H; a 2H weapon or armor can only be carried (it can be removed)'],
          ['6', 'Draining', 'Lose 1 AP every other combat round'],
          ['7', 'Stagnation', 'After clearing a room, roll d6: on 1-5 you recover no AP'],
          ['8', 'Blinded', '\u22122 to your attack rolls']]],
        ['Aspects (2 BR each, stackable)', '', [
          ['', 'Bear\u2019s Strength', '+1 STR'], ['', 'Weasel\u2019s Quickness', '+1 AGI'], ['', 'Mountain\u2019s Knowledge', '+1 WIL'],
          ['', 'True Striking', '+1H'], ['', 'Hardiness', '+3 HP'], ['', 'Youth\u2019s Vigor', '+4 Max AP'], ['', 'Swift', '+1 Movement'],
          ['', 'Living (armor only)', 'Its A \u00d7 3 becomes armor HP; it takes all your damage instead of reducing it, and must come off at 0. Heal it like yourself']]]
      ]]
    ]
  };

  global.PocketDungeonExpansions = { QUESTS: QUESTS, TOME: TOME };
})(window);
