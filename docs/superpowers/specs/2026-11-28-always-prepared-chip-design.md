# Always-prepared subclass spells, visible at a glance

## Problem

Brunella (Bard 6, College of Lore) has 12 entries in `preparedSpells`: her 10
Bard picks plus Moonbeam and Revivify from **Magical Discoveries** (Lore L6),
which the 2024 PHB says she "always has prepared" — and always-prepared spells
do not count against the class's prepared-spell number.

The app only says so inside the expanded spell description and in the
"Magical Discoveries" row under Abilities & Items. On the spell rows nothing
marks them, and the headers just say **12** ("Spells (12)" on Encounter, the
Spellbook tab count). The player read that as "she has two spells too many".

## Goal

Without expanding anything, a player sees (a) which spells are always prepared
and where they come from, and (b) that the count is "10 + 2", not 12.

## Design

### Data: `grantedBy`

Add an optional `grantedBy?: string` to `SpellBase` (`src/types/character.ts`):
a short label for the feature that grants the spell, e.g. `"Lore 6"`. Authored
in the character JSON, never derived. Optional, so no persist `version` bump
and no `migrate`: old stored characters simply lack it and fall back (below).

Author `"grantedBy": "Lore 6"` on Moonbeam and Revivify in
`public/characters/brunella.json` and `public/characters/brunella-alt.json`,
then re-stamp the manifest (`node scripts/stampLibrary.mjs`) so devices get
the library-update notice.

### Rule: what counts as "always prepared"

A **levelled** spell (in `spellbook`) with `source === "subclass"`. In the 2024
rules every subclass that grants levelled spells grants them always prepared
(Cleric domains, Paladin oaths, Lore's Magical Discoveries, …), so this is the
whole test. Put it in one helper, `isAlwaysPrepared(spell)`, in `src/lib/`.

Cantrips are out of scope: they already carry source chips (`Subclass`,
`Racial`, `Feat`) in `CompactCantripRow`, and the cantrip count was not the
confusion.

### Chip

On `CompactSpellRow` (Encounter) and `SpellCard` (Spellbook), when
`isAlwaysPrepared(spell)`:

- Text: `` `${spell.grantedBy ?? "Subclass"} · always` `` → "Lore 6 · always".
- Tooltip: "Always prepared — doesn't count against your prepared spells".
- Style: same chip shape and `primary` colours as the existing `Subclass`
  cantrip chip, so the families read alike.

Copy is **English**: both pages are English, and project rule is that new copy
matches the page it lands on (the brainstorm said "Lore 6 · siempre"; the page
rule wins).

### Count: "10 + 2"

Where a header counts prepared/known levelled spells, show `N + M` when M > 0,
where M = spells passing `isAlwaysPrepared` and N = the rest. M = 0 → plain
number, exactly as today.

- Encounter, "Spells"/"Prepared Spells" `SubHeader`: counts `preparedFiltered`
  (the list actually shown, after the action filter), so the split is of what is
  on screen. `SubHeader.count` widens to `number | string`.
- Spellbook page tab counts: the `prepared` tab and the `spellbook` tab (which is
  the only levelled-spell tab for a Bard). Cantrips and Rituals tabs unchanged.

A shared `formatPreparedCount(spells)` helper returns the string, so both pages
agree.

## Out of scope

- Validating against the class prepared-spell limit (no "10/10" or warnings).
- Innate Casting, item and racial spells — they are already in their own
  section or carry their own chip.
- Lyari: her only subclass spell is a cantrip; she is unaffected.

## Tests

- `isAlwaysPrepared` / `formatPreparedCount` unit tests (levelled subclass vs
  class; M = 0 gives a plain number).
- Real-data test (`characterData.test.ts`): Brunella and Brunella-Alt format as
  `"10 + 2"` and Moonbeam/Revivify carry `grantedBy: "Lore 6"`.
- Component test: `CompactSpellRow` renders "Lore 6 · always" for Moonbeam and
  no chip for a class spell; fallback "Subclass · always" when `grantedBy` is
  absent.
