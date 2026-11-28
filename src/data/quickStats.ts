import type { QuickStats } from "@/types/character";

/**
 * Hand-authored combat quick stats, keyed by spell / feature / item name.
 * Spell-name entries are 2024 PHB RAW only; variants (e.g. an item that casts
 * a spell with a different damage type) are keyed by the RESOURCE name.
 * See docs/superpowers/specs/2026-11-28-encounter-quick-stats-design.md.
 */
export const QUICK_STATS: Record<string, QuickStats> = {};

/** Rows that genuinely have no combat stats (passive features). */
export const NO_QUICK_STATS: ReadonlySet<string> = new Set<string>();

/**
 * Alternate names → catalog key. Looked up in both directions, so either name
 * may be the one authored in the catalog.
 */
export const QUICK_STATS_ALIASES: Record<string, string> = {
  "Tiny Hut": "Leomund's Tiny Hut",
};
