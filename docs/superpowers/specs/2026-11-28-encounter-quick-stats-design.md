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
- Editing the library character JSONs. Variants are handled in the catalog
  (see below), so no revision digest changes and no "Ficha" update notice.

## Anti-goals

- A chip that states something the rules text doesn't say (e.g. an upcast chip
  on a fixed-level item cast, or ongoing damage shown as up-front damage).
- A filter that silently hides things it simply doesn't know about.
- A line so dense it's as slow to read as the description.

## Approaches considered

1. **Shared catalog keyed by name** (`src/data/quickStats.ts`) — **chosen**.
   One hand-authored entry per spell/feature name, reused across characters
   (Brunella and Brunella-Alt share most spells) and by imported characters
   with matching names. No persist migration, no character-JSON edits.
2. **Field on each spell in the character JSON.** Duplicates data across
   characters; changes library digests; rejected as the primary mechanism.
3. **Parse `desc` at runtime.** Fragile; rejected (see anti-goals).

An optional `quickStats?` override field is added to **`SpellBase`** (so
spells AND cantrips) and to `Resource`, for future custom/imported use. This
PR writes no overrides into library JSON. An absent optional field needs no
persist version bump / `migrate` (verified: the character object is replaced
whole on load; custom spells sync as whole objects, so the field rides along).

### Catalog rules

- **Spell-name entries are RAW only** (2024 PHB). Never author a spell-name
  entry from a variant's `desc`.
- **Variants are keyed by the resource name.** E.g. Brunella-Alt's Guardian
  Amulet casts Spirit Guardians as **Force** (fey spirits): the catalog entry
  `"Guardian Amulet"` carries the Force stats; `"Spirit Guardians"` stays RAW
  (Radiant or Necrotic). A test pins the Guardian Amulet row to Force.
- Homebrew names that exist nowhere in RAW (Astral Flood, Guiding Hand, Wild
  Cunning, Bardic Inspiration (DM variant)) are authored from their JSON `desc`.

## Data model

```ts
// src/types/character.ts
export interface QuickDamage {
  dice: string;            // "2d8"
  type: string;            // "Thunder"
  /** 2024 Cantrip Upgrade: this part's dice COUNT ×2/×3/×4 at char level 5/11/17. */
  scales?: boolean;
  /** When it lands, if not on cast: "start of its turn", "enter / end turn in area". */
  when?: string;
}

export interface QuickStats {
  /** Only damage the spell/feature ITSELF rolls. Modifiers to other rolls
   *  (Enlarge's +1d4 to weapon hits, Cutting Words' reduction) go in `effect`. */
  damage?: QuickDamage[];
  heal?: string;                                   // "2d4 + mod"
  attack?: "melee" | "ranged";                     // spell attack roll
  save?: { ability: Ability; onSuccess?: string }; // "half" | "none" | short text
  upcast?: string;                                 // "+1d8/slot"
  effect?: string;                                 // "Push 10 ft (fail)"
  area?: string;                                   // "15-ft Cube (Self)"
  note?: string;                                   // "Audible 300 ft"
}
```

**Deals damage** (Dmg filter) ⇔ `damage` non-empty. Healing does not count.

## Lookup — one resolver for UI and filter

`src/lib/quickStats.ts`:

- `lookupQuickStats(name)` → catalog by exact name, then a normalized match
  (lower-case, curly → straight apostrophes, collapsed whitespace), then an
  alias table (e.g. 2024 "Tiny Hut" ↔ "Leomund's Tiny Hut").
- `resolveQuickStats(c, row)` — the **single** function used by both the chips
  and the Dmg filter:
  - spell/cantrip: `row.quickStats ?? lookupQuickStats(row.name)`.
  - resource: `row.quickStats ?? lookupQuickStats(row.name)`; else, if it has
    `itemSpell`, the resolved spell's (`findSpell`) stats **with `upcast`
    removed** (item casts are at a fixed level, no slot).
- `dealsDamage(stats?)` → `!!stats?.damage?.length`.
- `resolveDice(part, characterLevel)` → multiplies the dice count by the tier
  (1; 2 at 5+; 3 at 11+; 4 at 17+) only when `part.scales`. Uses `c.level`
  (total character level — correct for multiclass under 2024 rules).

## UI

New component `src/components/encounter/QuickStatsLine.tsx`, rendered as the
first child of the expanded area in `CompactSpellRow`, `CompactCantripRow`,
`CompactRitualRow`, `CompactResourceRow`. Renders nothing when there are no
stats. Each row passes the result of `resolveQuickStats`; the line reads
`c.level` for cantrip dice.

Chip order and icons (Material Symbols, via the app's `Icon`):

| Kind | Icon | Example text |
|---|---|---|
| damage | `local_fire_department` | `2d8 Thunder`; with `when`: `1d6 Piercing · start of its turn` (one chip per part) |
| heal | `favorite` | `2d4 + mod` |
| attack | `my_location` | `Ranged spell atk` |
| save | `shield` | `CON save · ½` / `WIS save · none` |
| upcast | `keyboard_double_arrow_up` | `+1d8/slot` |
| effect | `auto_awesome` | `Push 10 ft (fail)` |
| area | `crop_square` | `15-ft Cube (Self)` |
| note | `info` | `Audible 300 ft` |

(`bolt` is avoided: it is already the Action filter / cast icon on this screen.)

Damage chips use the error/red tone, heal a green-ish tone (existing theme
tokens; must work in light theme), the rest neutral `surface-container-high`
with `on-surface` text. ~11px, bold for damage/heal, so it reads larger than
the italic desc below. `flex-wrap`.

English copy (Encounter page is English — UI-copy-language rule).

## Dmg filter

- `ActionFilterBar` gets a separate toggle chip **"Dmg"** (icon
  `local_fire_department`) after a small divider. Independent `dmgOnly`
  state; not persisted (like the action filter).
- Each list is filtered by action type **and**, if `dmgOnly`,
  `dealsDamage(resolveQuickStats(c, row))`.
- `filtering = filter !== "all" || dmgOnly` drives hiding empty sections,
  hiding the Rituals section, and `nothingMatches`. Update the comment above the
  Rituals section: under Dmg it hides because rituals aren't combat damage
  options (none of the current ones deal damage).
- Empty message combines both: "No damage options right now." / "No
  bonus-action damage options right now." / existing "No action options…".
- **Unknown rows aren't silently dropped:** under Dmg, a single line at the
  bottom says e.g. "3 options have no quick stats and aren't shown." (count of
  rows that passed the action filter but resolved to no stats; omitted when 0).
  Covers imported XML sheets, the sample wizard and custom spells.

## Catalog coverage

Entries for every spell, cantrip, innate spell and castable resource of the
three library characters (Brunella, Brunella-Alt, Lyari). Purely passive
features (Bonus Proficiencies, Improved Illusions, Magical Discoveries, Magic
Initiate (Cleric), Arcane Recovery) are on an explicit **no-stats list**.

A test walks **every list** (cantrips, spellbook, innateSpells, resources) of
every library character through `resolveQuickStats` and asserts each row has
stats or is on the no-stats list — so a newly added spell fails loudly.

## Builder's discretion

Exact spacing, chip tones within existing tokens, abbreviations, and test
structure.
