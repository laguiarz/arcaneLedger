# Encounter quick-stats line + Dmg filter — implementation plan

Spec: `docs/superpowers/specs/2026-11-28-encounter-quick-stats-design.md` (read it
first; it is the source of truth). Branch: `feat/spell-quick-stats`.
Test: `npm test` (vitest). Typecheck: `npx tsc -b`. One command per shell call.

## Task 1 — Types + resolver lib (TDD)

Files: `src/types/character.ts`, `src/lib/quickStats.ts`,
`src/lib/quickStats.test.ts`, `src/data/quickStats.ts` (empty catalog
`export const QUICK_STATS: Record<string, QuickStats> = {}` plus
`NO_QUICK_STATS: ReadonlySet<string>` and `QUICK_STATS_ALIASES`).

- Add `QuickDamage`, `QuickStats` exactly as in the spec. Add optional
  `quickStats?: QuickStats` to `SpellBase` and `Resource`.
- `lookupQuickStats(name, catalog = QUICK_STATS)`: exact → normalized
  (lowercase, ’‘ → ', collapse whitespace, trim) → aliases (both directions).
- `resolveQuickStats(c, row)` where row is a spell/cantrip or a `Resource`
  (discriminate resource by `"max" in row` / `recharge`): override → own-name
  lookup → for resources with `itemSpell`, `findSpell(c, name)`'s stats with
  `upcast` stripped (return a copy; never mutate catalog).
- `dealsDamage`, `resolveDice(part, level)` (tiers 5/11/17; only if `scales`;
  parse `NdM` prefix, keep any suffix).
- Tests: normalization/apostrophes/alias; override wins; itemSpell fallback
  strips upcast and doesn't mutate; resource own entry beats itemSpell;
  resolveDice at levels 1/4/5/10/11/17/20 and non-scaling; dealsDamage false for
  heal-only and undefined.
- Commit.

## Task 2 — Catalog data (RAW research)

File: `src/data/quickStats.ts`, `src/data/quickStats.test.ts`.

- Author entries for every name listed below, per the spec's catalog rules:
  spell names = 2024 PHB RAW (cross-check the `desc` in
  `public/characters/*.json`, which carries the 2024 text — if it contradicts
  your memory, the JSON 2024 text wins for standard spells; flag any oddity in
  the report). Variants keyed by resource name. Homebrew from JSON `desc`.
  Keep each text short (chip-sized).
- Cantrips: Dancing Lights, Elementalism, Guidance, Mage Hand, Mending,
  Message, Minor Illusion, Prestidigitation, Sacred Flame (1d8 Radiant, DEX
  save none, scales), Vicious Mockery (1d6 Psychic, WIS save none, scales,
  effect: Disadv. next attack).
- Spells: Alter Self, Astral Flood, Color Spray, Detect Magic, Disguise Self,
  Dispel Magic, Dissonant Whispers, Enlarge/Reduce, Ensnaring Strike,
  Expeditious Retreat, Faerie Fire, Feather Fall, Guiding Hand, Haste, Healing
  Word, Hypnotic Pattern, Illusory Script, Invisibility, Jump, Knock, Leomund's
  Tiny Hut (alias Tiny Hut), Lesser Restoration, Mass Healing Word, Mirror
  Image, Misty Step, Moonbeam, Phantasmal Force, Phantom Steed, Revivify, Rope
  Trick, Silent Image, Slow, Spirit Guardians (RAW Radiant/Necrotic), Thunderwave
  (2d8 Thunder, CON half, +1d8/slot, push 10 ft on fail, 15-ft Cube (Self),
  Audible 300 ft), Wild Cunning.
- Resources: Bardic Inspiration, Bardic Inspiration (DM variant), Cutting Words
  (effect, NO damage), Guardian Amulet (Spirit Guardians as **Force**), Guiding
  Hand, Wild Cunning, Telekinetic Shove, Longbow +2 — Charges (falls through to
  Ensnaring Strike via itemSpell if it has one — check JSON; otherwise entry).
- `NO_QUICK_STATS`: Bonus Proficiencies, Improved Illusions, Magical
  Discoveries, Magic Initiate (Cleric), Arcane Recovery (+ anything genuinely
  stat-less; justify in report).
- Coverage test: load the three library JSONs, walk cantrips, spellbook,
  innateSpells, resources through `resolveQuickStats`; each row has stats or is
  in `NO_QUICK_STATS`. Pin: Guardian Amulet resolves to Force damage, no
  upcast; Spirit Guardians catalog entry is not Force; Cutting Words and
  Enlarge/Reduce do not `dealsDamage`.
- Commit.

## Task 3 — QuickStatsLine component + wire into the four rows

Files: `src/components/encounter/QuickStatsLine.tsx` (+ test),
`CompactSpellRow.tsx`, `CompactCantripRow.tsx`, `CompactRitualRow.tsx`,
`CompactResourceRow.tsx`.

- Component props `{ stats?: QuickStats; level: number }`; returns null when no
  stats/no chips. Chip order, icons, tones per spec table. `flex-wrap`, ~11px,
  bold damage/heal, theme tokens only (check light theme in `index.css`).
- Each row computes `resolveQuickStats(c, row)` and renders the line as the
  first child of its expanded area. Cantrip row reads the store for `c`.
- Tests: Thunderwave renders its chips; Vicious Mockery shows 2d6 at level 6;
  no line for unknown spell; Guardian Amulet row shows Force and no upcast chip.
- Commit.

## Task 4 — Dmg filter on Encounter

Files: `src/views/Encounter.tsx`, `src/lib/actionType.ts` if helpful,
tests (new `src/views/Encounter.test.tsx` or extend existing).

- `dmgOnly` state; toggle chip "Dmg" after a divider in `ActionFilterBar`
  (`aria-pressed`). Filter each list by action AND `dealsDamage(resolve…)`.
- `filtering = filter !== "all" || dmgOnly`; update Rituals comment;
  combined empty message; "N options have no quick stats and aren't shown."
  footnote under Dmg when N > 0.
- Tests: Dmg alone shows only damage rows; Bonus+Dmg intersection; empty
  message text; footnote count with an unknown spell.
- Commit.

## Task 5 — Verify locally

- `npm test`, `npx tsc -b`, `npm run build`.
- Run dev server on 5180 and check in a browser (Brunella, Brunella-Alt, Lyari):
  expand Thunderwave, a cantrip, Guardian Amulet; toggle Dmg with and without
  Bonus; light and dark theme; phone width. Screenshot evidence.
