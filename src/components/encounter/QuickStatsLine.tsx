import type { QuickStats } from "@/types/character";
import { resolveDice } from "@/lib/quickStats";
import Icon from "../ui/Icon";

type Tone = "damage" | "heal" | "neutral";

interface Chip {
  key: string;
  kind: string;
  icon: string;
  text: string;
  tone: Tone;
}

// Theme tokens only, so both the dark and the parchment theme get a pair with
// proper contrast (each *-container / on-*-container pair flips per theme).
const TONE_CLASS: Record<Tone, string> = {
  damage: "bg-error-container text-on-error-container border-error/40 font-bold",
  // No green token exists; secondary (indigo) keeps heal distinct from damage.
  heal: "bg-secondary-container text-on-secondary-container border-secondary/40 font-bold",
  neutral: "bg-surface-container-high text-on-surface border-outline-variant/50",
};

function saveText(stats: QuickStats): string | undefined {
  if (!stats.save) return undefined;
  const ability = stats.save.ability.toUpperCase();
  const on = stats.save.onSuccess;
  if (!on) return `${ability} save`;
  return `${ability} save · ${on === "half" ? "½" : on}`;
}

function buildChips(stats: QuickStats, level: number): Chip[] {
  const chips: Chip[] = [];
  stats.damage?.forEach((part, i) => {
    const base = `${resolveDice(part, level)} ${part.type}`;
    chips.push({
      key: `damage-${i}`,
      kind: "Damage",
      icon: "local_fire_department",
      text: part.when ? `${base} · ${part.when}` : base,
      tone: "damage",
    });
  });
  if (stats.heal) {
    chips.push({ key: "heal", kind: "Healing", icon: "favorite", text: stats.heal, tone: "heal" });
  }
  if (stats.attack) {
    chips.push({
      key: "attack",
      kind: "Spell attack",
      icon: "my_location",
      text: stats.attack === "ranged" ? "Ranged spell atk" : "Melee spell atk",
      tone: "neutral",
    });
  }
  const save = saveText(stats);
  if (save) chips.push({ key: "save", kind: "Save", icon: "shield", text: save, tone: "neutral" });
  if (stats.upcast) {
    chips.push({
      key: "upcast",
      kind: "Upcast",
      icon: "keyboard_double_arrow_up",
      text: stats.upcast,
      tone: "neutral",
    });
  }
  if (stats.effect) {
    chips.push({ key: "effect", kind: "Effect", icon: "auto_awesome", text: stats.effect, tone: "neutral" });
  }
  if (stats.area) {
    chips.push({ key: "area", kind: "Area", icon: "crop_square", text: stats.area, tone: "neutral" });
  }
  if (stats.note) {
    chips.push({ key: "note", kind: "Note", icon: "info", text: stats.note, tone: "neutral" });
  }
  return chips;
}

/**
 * The scannable combat line at the top of an expanded Encounter row. Renders
 * nothing when there are no stats — never a guess from the description.
 */
export default function QuickStatsLine({
  stats,
  level,
}: {
  stats?: QuickStats;
  level: number;
}) {
  if (!stats) return null;
  const chips = buildChips(stats, level);
  if (chips.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-1 mt-1 mb-1.5" aria-label="Quick stats">
      {chips.map((chip) => (
        <li
          key={chip.key}
          title={chip.kind}
          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] leading-tight ${TONE_CLASS[chip.tone]}`}
        >
          <Icon name={chip.icon} size={12} className="shrink-0" />
          <span>{chip.text}</span>
        </li>
      ))}
    </ul>
  );
}
