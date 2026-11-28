# Encounter quick-stats line + Dmg filter — design

## Intent

Mid-combat, reading a spell's full description in small print is slow. When a
row is expanded on the **Encounter** tab, the player wants **one scannable
line** of the combat-relevant stats (damage, save, scaling, rider effect, area,
notable side effects). The full description stays below it for rules disputes.

Example the user gave (Thunderwave):

> Dmg 2d8 (save for ½) (+1d8 per slot) + push 10 ft (on fail, or unsecured
> objects). Area: 15-ft cube, origin self. Audible 300 ft.

A second ask builds on the same data: a **"Dmg" quick filter** next to
All / Action / Bonus / Reaction that shows only things that deal damage.

## Goals

- Every castable row on Encounter (prepared spells, innate spells, cantrips,
  rituals, resources/item rows) shows a quick-stats line **at the top of the
  expanded area**, when data exists for it.
- The line is chips: one icon + short text per fact, color-coded by kind, so
  each fact is visually separate. Wraps to a second line rather than truncating.
- A **"Dmg" toggle** that **combines** with the action filter (user picked
  option A): e.g. Bonus + Dmg = "what bonus-action damage do I have".
- Data is accurate to the 2024 rules (D&D RAW first).

## Non-goals

- Spellbook page, Spells page cards (`SpellCard.tsx`) — Encounter only.
- Editing quick stats in the custom-spell form (can come later).
- Auto-parsing descriptions. Rejected: wrong stats mid-combat are worse than
  no stats.
- Weapons/attacks (not on the Encounter castable lists).
- Showing the numeric save DC / attack bonus in the chips (already shown in the
  Encounter header; item spells with their own DC already show it on their row).

## Anti-goals

- A chip that states something the rules text doesn't say.
- A line so dense it's as slow to read as the description.

## Approaches considered

1. **Shared catalog keyed by name** (`src/data/quickStats.ts`) — **chosen**.
   One hand-authored entry per spell/feature name, reused across characters
   (Brunella and Brunella-Alt share most spells) and by imported characters
   with matching names. No persist migration, no character-JSON edits.
2. **Field on each spell in the character JSON.** Duplicates data across
   characters; needs persisted-shape changes and re-imports.
3. **Parse `desc` at runtime.** Fragile; rejected (see anti-goals).

A per-spell override field on `Spell`/`Resource` (`quickStats?`) is supported
so homebrew/DM-variant entries that differ from the catalog can win — the
lookup is `item.quickStats ?? catalog[name]`. Adding an optional field does not
change the persisted shape in a way that needs a migration (old data just lacks
it), so no store version bump.

## Data model

```ts
// src/types/character.ts
export interface QuickStats {
  /** One or more damage parts, e.g. [{dice:"2d8", type:"Thunder"}]. */
  damage?: Array<{ dice: string; type: string }>;
  /**
   * Cantrip damage scaling (2024 PHB "Cantrip Upgrade"): dice COUNT multiplies
   * at character levels 5/11/17 (×2/×3/×4). The chip shows the dice for the
   * current character level, e.g. Vicious Mockery 1d6 → "2d6" at level 6.
   */
  cantripScaling?: boolean;
  /** Healing, free text: "2d4 + mod". */
  heal?: string;
  /** Spell attack roll instead of (or in addition to) a save. */
  attack?: "melee" | "ranged";
  save?: { ability: Ability; /** "half" | "none" | short text */ onSuccess?: string };
  /** Higher-level scaling, short: "+1d8/slot", "+1 target/slot". */
  upcast?: string;
  /** Rider / main effect, short: "Push 10 ft (fail)", "Prone", "Invisible". */
  effect?: string;
  /** Area or targets: "15-ft Cube (Self)", "1 creature", "5 targets". */
  area?: string;
  /** Anything else worth a glance: "Audible 300 ft", "Ends on attack". */
  note?: string;
}
```

`damage` present ⇒ the entry counts as **dealing damage** for the Dmg filter.

## Lookup

`src/lib/quickStats.ts`:

- `quickStatsFor(item: { name: string; quickStats?: QuickStats })` →
  `item.quickStats ?? QUICK_STATS[item.name]` (exact name; then a
  case-insensitive fallback).
- For a **resource with `itemSpell`**, use the resolved spell's stats (via the
  existing `findSpell`) unless the resource has its own entry/override.
- `dealsDamage(stats?)` → `!!stats?.damage?.length`.
- `resolveCantripDice(dice, characterLevel)` → multiply the count by the tier
  (1 / 2 at 5+ / 3 at 11+ / 4 at 17+). Pure, unit-tested.

## UI

New component `src/components/encounter/QuickStatsLine.tsx`, rendered as the
first child of the expanded area in `CompactSpellRow`, `CompactCantripRow`,
`CompactRitualRow`, `CompactResourceRow`. Renders nothing when there are no
stats.

Chip order and icons (Material Symbols, matching the app's `Icon`):

| Kind | Icon | Example text |
|---|---|---|
| damage | `local_fire_department` | `2d8 Thunder` (multiple parts joined by ` + `) |
| heal | `favorite` | `2d4 + mod` |
| attack | `my_location` | `Ranged spell atk` |
| save | `shield` | `CON save · ½` / `WIS save · none` |
| upcast | `keyboard_double_arrow_up` | `+1d8/slot` |
| effect | `bolt` | `Push 10 ft (fail)` |
| area | `crop_square` | `15-ft Cube (Self)` |
| note | `info` | `Audible 300 ft` |

Damage chips use the error/red tone, heal a green-ish tone (reuse existing
theme tokens; no new colors that break the light theme), the rest neutral
`surface-container-high` with `on-surface` text. Text ~11px, bold for
damage/heal, so it reads larger than the italic desc below it. `flex-wrap`.

English copy (Encounter page is English — see UI-copy-language rule).

## Dmg filter

- `ActionFilterBar` gets a separate toggle chip **"Dmg"** (icon
  `local_fire_department`) after a small divider. Independent state
  `dmgOnly: boolean`.
- Each list is filtered by action type **and** (if `dmgOnly`) `dealsDamage`.
- "Filtering" (hide empty sections, hide Rituals section, "nothing matches"
  message) is true when `filter !== "all" || dmgOnly`. The empty message reads
  e.g. "No bonus-action damage options right now." / "No damage options right
  now."
- Not persisted (resets on reload, like the action filter today).

## Catalog coverage

Entries for every spell, cantrip and castable resource of the three library
characters (Brunella, Brunella-Alt, Lyari). Purely passive features (Bonus
Proficiencies, Improved Illusions, Magical Discoveries, Magic Initiate, Arcane
Recovery) get no entry. Homebrew/custom entries (Astral Flood, Guiding Hand,
Wild Cunning, Guardian Amulet, Bardic Inspiration DM variant) are derived from
the `desc` in their character JSON. Standard spells are authored from the 2024
PHB text (the JSON `desc` carries it; verify against it). The sample wizard's
spells get entries only where the name already exists in the catalog.

A test asserts every library character's spells/cantrips are either in the
catalog or on an explicit "intentionally no stats" list — so a new spell added
later fails loudly instead of silently showing nothing.

## Builder's discretion

Exact spacing, chip tones within existing tokens, abbreviations, and test
structure.
