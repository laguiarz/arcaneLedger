# Always-prepared spells, visible at a glance

## Problem

Brunella (Bard 6, College of Lore) has 12 entries in `preparedSpells`: her 10
Bard picks plus Moonbeam and Revivify from **Magical Discoveries** (Lore L6),
which the 2024 PHB says she "always has prepared". Always-prepared spells do
not count against the class's prepared-spell number.

The app only says so inside the expanded spell description and in the
"Magical Discoveries" row under Abilities & Items. Nothing marks them on the
spell rows, and the headers just say **12** ("Spells (12)" on Encounter, the
Spellbook tab count). The player read that as "she has two spells too many".
The level filter counts (3 / 4 / 5) have the same problem.

## Goal

Without expanding anything, a player sees (a) which spells are always prepared
and where they come from, and (b) that the count is "10 + 2", not 12.

## Design

### Data: an explicit flag

Add two optional fields to `Spell` (levelled spells only, `src/types/character.ts`):

- `alwaysPrepared?: boolean`: the spell is always prepared and does not count
  against the class's prepared-spell number. **This flag is the whole test.**
  It is deliberately not inferred from `source === "subclass"`. Some subclasses
  grant levelled spells that DO count: Eldritch Knight and Arcane Trickster get
  their whole Spellcasting feature from the subclass. The Wizard "Savant"
  features add free spellbook copies, not prepared spells. Reading meaning off
  `source` would mislabel them.
- `grantedBy?: string`: a short label for the granting feature, e.g. `"Lore 6"`.
  It is display only.

Both are optional, so there is no persist `version` bump and no `migrate`.
Stored characters lack them until the library-update notice brings the new
sheet.

Author `"alwaysPrepared": true, "grantedBy": "Lore 6"` on Moonbeam and Revivify
in `public/characters/brunella.json` and `brunella-alt.json`. Then re-stamp the
manifest with `node scripts/stampLibrary.mjs`.

An always-prepared spell must still be listed in `preparedSpells`. Encounter only
shows spellbook spells that are in that list. A data test enforces it for every
library character (see Tests). No store logic changes.

Helper in `src/lib/alwaysPrepared.ts`:

- `isAlwaysPrepared(spell: Spell): boolean`
- `formatSpellCount(spells: Spell[]): string | number`

`formatSpellCount` returns `"N + M"` when M (the always-prepared ones) is greater
than 0, and the plain length otherwise. It counts whatever list it is given: on
the Spellbook tab of a Wizard that means known spells. Nothing breaks there,
because the flag is only authored where it is true.

### Chip

On `CompactSpellRow` (Encounter) and `SpellCard` (Spellbook), when
`isAlwaysPrepared(spell)`:

- Text: `` `${spell.grantedBy ?? "Subclass"} · always` ``, which reads "Lore 6 · always".
- Tooltip: "Always prepared — doesn't count against your prepared spells".
- Style: the shape and `primary` colours of the existing `Subclass` cantrip chip.
  It is `shrink-0`, so the spell name truncates instead. Check at 375 px wide.

The copy is **English**. Both pages are in English, and the project rule is that
new copy matches the page it lands on. The brainstorm said "Lore 6 · siempre";
the page rule wins.

The tooltip does not show on phones. The visible chip text, together with the
"+ 2" next to it, carries the meaning.

### Counts: "10 + 2"

Use `formatSpellCount` wherever the app counts levelled prepared or known spells:

- **Encounter, `SubHeader`:** the "Spells" / "Prepared Spells" header counts
  `preparedFiltered`, the list actually shown after the action filter. Under a
  filter, "0 + 1" is possible and intended: it is accurate.
  `SubHeader.count` widens to `number | string`.
- **Spellbook page tab counts:** the `prepared` tab and the `spellbook` tab.
  The Cantrips and Rituals tabs are unchanged.
- **Spellbook level filter chips** (the "LEVEL 1 3 / 2 4 / 3 5" row,
  `levelCounts` in `Spellbook.tsx`): show "3", "3 + 1", "4 + 1". The chip still
  decides "empty" from the numeric total, not from the string.

## Out of scope

- The Fight Club XML import. It never sets `alwaysPrepared`, so an imported Lore
  Bard or Cleric still reads "12" with no chip. It can be added in the
  importer/registry later.
- Validating against the class prepared-spell limit: no "10/10" display and no
  warnings.
- Innate, item and racial spells, and cantrips. They already have their own
  section or chip.
- Lyari has no always-prepared spells and is unaffected.

## Tests

- **Unit:** `isAlwaysPrepared` and `formatSpellCount`. M = 0 gives a plain
  number, and "0 + 1" is allowed.
- **Real data** (`characterData.test.ts`):
  - For every library character, each `alwaysPrepared` spell is in
    `preparedSpells`.
  - Brunella and Brunella-Alt format as `"10 + 2"`.
  - Moonbeam and Revivify carry `grantedBy: "Lore 6"`.
- **Component:** `CompactSpellRow` renders "Lore 6 · always" for Moonbeam and no
  chip for a class spell. It falls back to "Subclass · always" when `grantedBy`
  is absent.
