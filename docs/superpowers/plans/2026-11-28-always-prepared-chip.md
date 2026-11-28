# Plan: always-prepared spells, visible at a glance

Spec: `docs/superpowers/specs/2026-11-28-always-prepared-chip-design.md`.
Branch: `feat/brunella-alt`, which already holds the Brunella-Alt commits.
Run tests with `npx vitest run`, run `npm run build` once at the end, and
commit after each task.

## Task 1: data model, helper, character data (TDD)

1. `src/types/character.ts`: add the two fields to `Spell`, with doc comments
   that carry the spec's reasoning (explicit flag, not inferred from `source`):
   - `alwaysPrepared?: boolean`
   - `grantedBy?: string`
2. New `src/lib/alwaysPrepared.ts`, tested first in `src/lib/alwaysPrepared.test.ts`:
   - `isAlwaysPrepared(spell: Spell): boolean` returns `spell.alwaysPrepared === true`.
   - `formatSpellCount(spells: Spell[]): string | number` returns `"N + M"` when
     M > 0, else `spells.length`.
   - Tests: no flags gives the plain number; a mix gives `"3 + 1"`; only flagged
     spells gives `"0 + 1"`; an empty list gives `0`.
3. In `public/characters/brunella.json` and `public/characters/brunella-alt.json`,
   add `"alwaysPrepared": true, "grantedBy": "Lore 6"` to Moonbeam and Revivify.
   Then run `node scripts/stampLibrary.mjs`.
4. `src/lib/characterData.test.ts`:
   - Add a check inside the `describe.each(CHARACTERS)` block: every spellbook
     spell with `alwaysPrepared` is in `preparedSpells`.
   - Brunella and Brunella-Alt: `formatSpellCount` of the prepared levelled
     spells (`preparedNonRituals` from the store, or filter
     `spellbook ∩ preparedSpells`) equals `"10 + 2"`.
   - Moonbeam and Revivify have `grantedBy === "Lore 6"`.
5. Commit.

## Task 2: UI (chip + counts)

1. **Shared chip.** Create one component used by both views:
   `AlwaysPreparedChip` in `src/components/AlwaysPreparedChip.tsx`.
   - Text: `` `${spell.grantedBy ?? "Subclass"} · always` ``.
   - Tooltip: "Always prepared — doesn't count against your prepared spells".
   - Classes: copy the `Subclass` chip in `CompactCantripRow.tsx:49-56`
     (`shrink-0 chip text-[9px] px-1.5 py-0 border bg-primary/10 text-primary border-primary/30`).
   - `SpellCard` uses bigger chips (`chip ...` without `text-[9px]`). Give the
     component a `size` prop, or let it accept a `className`.
2. `CompactSpellRow.tsx`: render the chip after the ritual icon when
   `isAlwaysPrepared(spell)`.
3. `SpellCard.tsx`: render the chip in the top chip row, next to Concentration
   and Custom. If the file has a second chip row (around line 248, the ritual
   variant), add it there too.
4. **Encounter** (`src/views/Encounter.tsx`):
   - `SubHeader.count` widens to `number | string`.
   - The "Spells" / "Prepared Spells" header passes
     `formatSpellCount(preparedFiltered)`.
5. **Spellbook** (`src/views/Spellbook.tsx`):
   - Tab count: `prepared` → `formatSpellCount(prepared)`, `all` →
     `formatSpellCount(c.spellbook)`.
   - Level chips: keep `levelCounts` numeric so `empty` keeps working.
   - Compute the display string per level with `formatSpellCount` over that
     level's spells from `tabSource`.
6. **Component test** (new `src/components/encounter/CompactSpellRow.test.tsx`;
   follow `CompactRitualRow.test.tsx` for setup):
   - "Lore 6 · always" renders for a flagged spell.
   - No chip renders for a class spell.
   - The chip falls back to "Subclass · always" when `grantedBy` is absent.
7. Run the full `npx vitest run` and `npm run build`. Commit.

## Task 3: verify in the app (controller, not subagent)

Dev server on 5180. Load Brunella-Alt from the library in a clean profile
(sync off). Then check:

- Encounter shows "Spells" with "10 + 2", and the chips on Moonbeam and
  Revivify.
- The Spellbook tab count and the level chips read "3", "3 + 1", "4 + 1".
- At 375 px wide, the row still fits and the name truncates.
