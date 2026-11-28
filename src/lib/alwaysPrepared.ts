import type { Spell } from "@/types/character";

/** The explicit flag is the whole test — never inferred from `source`. */
export function isAlwaysPrepared(spell: Spell): boolean {
  return spell.alwaysPrepared === true;
}

/**
 * Count a spell list, splitting out always-prepared spells: `"10 + 2"` when any
 * are flagged, the plain length otherwise. "0 + 1" is possible and intended.
 */
export function formatSpellCount(spells: Spell[]): string | number {
  const always = spells.filter(isAlwaysPrepared).length;
  if (always === 0) return spells.length;
  return `${spells.length - always} + ${always}`;
}
