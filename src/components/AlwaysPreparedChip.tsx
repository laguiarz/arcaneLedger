import type { Spell } from "@/types/character";

/**
 * Marks a spell the character always has prepared (e.g. Lore 6 Magical
 * Discoveries). Same shape and colours as the cantrip `Subclass` chip.
 * `compact` is the small Encounter-row size; SpellCard uses the full chip.
 */
export default function AlwaysPreparedChip({
  spell,
  compact = false,
}: {
  spell: Spell;
  compact?: boolean;
}) {
  return (
    <span
      title="Always prepared — doesn't count against your prepared spells"
      className={`shrink-0 chip border bg-primary/10 text-primary border-primary/30${
        compact ? " text-[9px] px-1.5 py-0" : ""
      }`}
    >
      {spell.grantedBy ?? "Subclass"} · always
    </span>
  );
}
