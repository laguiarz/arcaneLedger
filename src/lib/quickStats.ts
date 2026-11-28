import type {
  Cantrip,
  Character,
  QuickDamage,
  QuickStats,
  Resource,
  Spell,
} from "@/types/character";
import { QUICK_STATS, QUICK_STATS_ALIASES } from "@/data/quickStats";
import { findSpell } from "@/store/character";

type Catalog = Record<string, QuickStats>;
type Aliases = Record<string, string>;

/** Lower-case, curly → straight apostrophes, collapsed whitespace, trimmed. */
function normalize(name: string): string {
  return name
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function findNormalized(catalog: Catalog, name: string): QuickStats | undefined {
  const target = normalize(name);
  for (const key of Object.keys(catalog)) {
    if (normalize(key) === target) return catalog[key];
  }
  return undefined;
}

/**
 * Catalog lookup by name: exact, then normalized, then via the alias table
 * (in either direction — "Tiny Hut" ↔ "Leomund's Tiny Hut").
 */
export function lookupQuickStats(
  name: string,
  catalog: Catalog = QUICK_STATS,
  aliases: Aliases = QUICK_STATS_ALIASES,
): QuickStats | undefined {
  if (Object.hasOwn(catalog, name)) return catalog[name];
  const direct = findNormalized(catalog, name);
  if (direct) return direct;

  const target = normalize(name);
  for (const [alias, key] of Object.entries(aliases)) {
    const other =
      normalize(alias) === target ? key : normalize(key) === target ? alias : undefined;
    if (other === undefined) continue;
    const hit = findNormalized(catalog, other);
    if (hit) return hit;
  }
  return undefined;
}

function isResource(row: Spell | Cantrip | Resource): row is Resource {
  return "max" in row || "recharge" in row;
}

/**
 * The single resolver used by both the Encounter quick-stats chips and the
 * Dmg filter. Order: the row's own override → catalog by the row's name →
 * (resources only) the item spell's stats, minus `upcast` because an item
 * casts at a fixed level without a slot.
 */
export function resolveQuickStats(
  c: Character,
  row: Spell | Cantrip | Resource,
  catalog: Catalog = QUICK_STATS,
  aliases: Aliases = QUICK_STATS_ALIASES,
): QuickStats | undefined {
  const own = row.quickStats ?? lookupQuickStats(row.name, catalog, aliases);
  if (own || !isResource(row) || !row.itemSpell) return own;

  const spell = findSpell(c, row.itemSpell.name);
  if (!spell) return undefined;
  const stats = spell.quickStats ?? lookupQuickStats(spell.name, catalog, aliases);
  if (!stats) return undefined;
  // Copy without upcast — never mutate the catalog entry.
  const { upcast: _upcast, ...fixedLevel } = stats;
  return fixedLevel;
}

/** True when the stats include damage the spell/feature itself rolls. */
export function dealsDamage(stats?: QuickStats): boolean {
  return !!stats?.damage?.length;
}

/** 2024 Cantrip Upgrade tier: ×1, ×2 at 5+, ×3 at 11+, ×4 at 17+. */
function cantripTier(level: number): number {
  if (level >= 17) return 4;
  if (level >= 11) return 3;
  if (level >= 5) return 2;
  return 1;
}

/**
 * The dice to show for a damage part at the given (total) character level.
 * Only `scales` parts change; the leading `NdM` count is multiplied and any
 * suffix (" + mod") is kept.
 */
export function resolveDice(part: QuickDamage, characterLevel: number): string {
  if (!part.scales) return part.dice;
  const m = /^(\d+)d(\d+)(.*)$/.exec(part.dice);
  if (!m) return part.dice;
  const count = Number(m[1]) * cantripTier(characterLevel);
  return `${count}d${m[2]}${m[3]}`;
}
