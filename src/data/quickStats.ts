import type { QuickStats } from "@/types/character";

/**
 * Hand-authored combat quick stats, keyed by spell / feature / item name.
 * Spell-name entries are 2024 PHB RAW only; variants (e.g. an item that casts
 * a spell with a different damage type) are keyed by the RESOURCE name.
 * See docs/superpowers/specs/2026-11-28-encounter-quick-stats-design.md.
 *
 * Range, duration, concentration and ritual are already on the row, so they
 * are not repeated here. Texts are chip-sized (aim ≤ 28 chars).
 */
export const QUICK_STATS: Record<string, QuickStats> = {
  // ── Cantrips ────────────────────────────────────────────────────────────
  "Dancing Lights": {
    effect: "Up to 4 lights, Dim 10 ft",
    note: "Bonus Action: move 60 ft",
  },
  Elementalism: {
    effect: "Minor air/earth/fire/water",
    area: "5-ft Cube",
  },
  Guidance: {
    effect: "+1d4 to one skill's checks",
  },
  "Mage Hand": {
    effect: "Spectral hand, ≤ 10 lb",
    note: "Hand moves up to 30 ft",
  },
  Mending: {
    effect: "Repair 1 break ≤ 1 ft",
  },
  Message: {
    effect: "Whisper; target can reply",
    note: "Blocked by 1 ft stone/lead",
  },
  "Minor Illusion": {
    effect: "Illusory sound / image",
    area: "Image ≤ 5-ft Cube",
    note: "Investigation vs DC reveals",
  },
  Prestidigitation: {
    effect: "Minor magical trick",
    note: "Up to 3 effects active",
  },
  "Sacred Flame": {
    damage: [{ dice: "1d8", type: "Radiant", scales: true }],
    save: { ability: "dex", onSuccess: "none" },
    note: "Ignores Half/¾ Cover",
  },
  "Vicious Mockery": {
    damage: [{ dice: "1d6", type: "Psychic", scales: true }],
    save: { ability: "wis", onSuccess: "none" },
    effect: "Disadv. next attack (fail)",
    note: "Target must hear you",
  },

  // ── Level 1+ spells ─────────────────────────────────────────────────────
  "Alter Self": {
    effect: "Swim / disguise / 1d6 claws",
    note: "Magic action: switch option",
  },
  "Color Spray": {
    save: { ability: "con", onSuccess: "none" },
    effect: "Blinded to end of next turn",
    area: "15-ft Cone (Self)",
  },
  "Detect Magic": {
    effect: "Sense magic within 30 ft",
    note: "Magic action: see auras",
  },
  "Disguise Self": {
    effect: "Change your appearance",
    note: "Investigation vs DC reveals",
  },
  "Dispel Magic": {
    effect: "End spells of level ≤ 3",
    upcast: "Auto-end ≤ slot level",
    note: "Higher: check DC 10 + level",
  },
  "Dissonant Whispers": {
    damage: [{ dice: "3d6", type: "Psychic" }],
    save: { ability: "wis", onSuccess: "half" },
    upcast: "+1d6/slot",
    effect: "Flees w/ Reaction (fail)",
  },
  "Enlarge/Reduce": {
    save: { ability: "con", onSuccess: "none" },
    effect: "±1 size · ±1d4 weapon dmg",
    note: "Save only if unwilling",
  },
  "Ensnaring Strike": {
    damage: [{ dice: "1d6", type: "Piercing", when: "start of its turn" }],
    save: { ability: "str", onSuccess: "none" },
    upcast: "+1d6/slot",
    effect: "Restrained (fail)",
    note: "Large+ Adv · Athletics frees",
  },
  "Expeditious Retreat": {
    effect: "Dash now, then as Bonus",
  },
  "Faerie Fire": {
    save: { ability: "dex", onSuccess: "none" },
    effect: "Attacks vs it have Adv.",
    area: "20-ft Cube",
    note: "Negates Invisible",
  },
  "Feather Fall": {
    effect: "Fall 60 ft/round, no dmg",
    note: "Up to 5 creatures",
  },
  Haste: {
    effect: "2× Speed · +2 AC · +1 action",
    note: "On end: Incapacitated 1 rd",
  },
  "Healing Word": {
    heal: "2d4 + mod",
    upcast: "+1d4/slot",
    note: "No Undead / Constructs",
  },
  "Hypnotic Pattern": {
    save: { ability: "wis", onSuccess: "none" },
    effect: "Charmed · Incap. · Speed 0",
    area: "30-ft Cube",
    note: "Ends if damaged / shaken",
  },
  "Illusory Script": {
    effect: "Secret writing",
    note: "Truesight can read it",
  },
  Invisibility: {
    upcast: "+1 target/slot",
    effect: "Invisible",
    note: "Ends on attack, dmg, spell",
  },
  Jump: {
    upcast: "+1 target/slot",
    effect: "Jump 30 ft (costs 10 ft)",
    note: "Once on each of its turns",
  },
  Knock: {
    effect: "Open 1 lock / bar / stuck",
    note: "Audible 300 ft",
  },
  "Leomund's Tiny Hut": {
    effect: "Dome bars outsiders",
    area: "10-ft Emanation (Self)",
    note: "Blocks spells of level ≤ 3",
  },
  "Lesser Restoration": {
    effect: "End Blind/Deaf/Paral/Pois",
  },
  "Mass Healing Word": {
    heal: "2d4 + mod",
    upcast: "+1d4/slot",
    note: "Up to 6 · no Undead/Constr.",
  },
  "Mirror Image": {
    effect: "3 illusory duplicates",
    note: "Hit: d6 per dupe, 3+ → dupe",
  },
  "Misty Step": {
    effect: "Teleport 30 ft",
  },
  Moonbeam: {
    damage: [{ dice: "2d10", type: "Radiant", when: "on cast, enter, end turn" }],
    save: { ability: "con", onSuccess: "half" },
    upcast: "+1d10/slot",
    effect: "Shapechanger reverts (fail)",
    area: "5-ft-radius Cylinder",
    note: "Magic action: move 60 ft",
  },
  "Phantasmal Force": {
    damage: [{ dice: "2d8", type: "Psychic", when: "each of your turns" }],
    save: { ability: "int", onSuccess: "none" },
    effect: "Phantasm only target sees",
    note: "Investigation vs DC ends it",
  },
  "Phantom Steed": {
    effect: "Steed, Speed 100 ft",
    note: "Ends if steed takes dmg",
  },
  Polymorph: {
    save: { ability: "wis", onSuccess: "none" },
    effect: "Beast, CR ≤ target's CR/lvl",
    note: "Temp HP = beast's HP",
  },
  Revivify: {
    effect: "Dead ≤ 1 min → 1 HP",
    note: "Uses 300 gp diamond",
  },
  "Rope Trick": {
    effect: "Hidden space for 8",
    note: "Nothing passes in or out",
  },
  "Silent Image": {
    effect: "Visual-only illusion",
    area: "≤ 15-ft Cube",
    note: "Magic action: move image",
  },
  Slow: {
    save: { ability: "wis", onSuccess: "none" },
    effect: "½ Speed · −2 AC · no React.",
    area: "40-ft Cube, up to 6",
    note: "Re-save end of each turn",
  },
  "Spirit Guardians": {
    damage: [{ dice: "3d8", type: "Radiant/Necrotic", when: "enter / end turn in area" }],
    save: { ability: "wis", onSuccess: "half" },
    upcast: "+1d8/slot",
    effect: "Enemies' Speed halved",
    area: "15-ft Emanation (Self)",
    note: "Once per turn per creature",
  },
  Thunderwave: {
    damage: [{ dice: "2d8", type: "Thunder" }],
    save: { ability: "con", onSuccess: "half" },
    upcast: "+1d8/slot",
    effect: "Push 10 ft (fail)",
    area: "15-ft Cube (Self)",
    note: "Audible 300 ft",
  },

  // ── Homebrew / playtest spells (authored from their JSON desc) ──────────
  "Astral Flood": {
    damage: [{ dice: "4d10", type: "Cold or Radiant" }],
    save: { ability: "dex", onSuccess: "half" },
    upcast: "+1d10/slot",
    effect: "Cold: Disadv · Rad.: Blinded",
    area: "30-ft Cone (Self)",
  },
  "Guiding Hand": {
    effect: "Hand leads to a landmark",
  },
  "Wild Cunning": {
    effect: "Nature spirits aid camp",
    note: "Track/forage/water/shelter",
  },

  // ── Resources / features ────────────────────────────────────────────────
  "Bardic Inspiration": {
    effect: "Ally adds die to a D20 Test",
    note: "d6 · d8 L5 · d10 L10 · d12 L15",
  },
  "Bardic Inspiration (DM variant)": {
    effect: "+d6 to a failed D20 Test",
    note: "60 ft · lasts 1 hour",
  },
  Countercharm: {
    effect: "Reroll Charm/Fright save",
    note: "You or ally within 30 ft",
  },
  "Cutting Words": {
    effect: "−BI die: dmg or D20 success",
    note: "60 ft · spends 1 BI use",
  },
  // Variant: Brunella-Alt's amulet casts Spirit Guardians as FORCE (fey
  // spirits, fixed at attunement), at 3rd level with no slot → no upcast.
  "Guardian Amulet": {
    damage: [{ dice: "3d8", type: "Force", when: "enter / end turn in area" }],
    save: { ability: "wis", onSuccess: "half" },
    effect: "Enemies' Speed halved",
    area: "15-ft Emanation (Self)",
    note: "Once per turn per creature",
  },
  "Telekinetic Shove": {
    save: { ability: "str", onSuccess: "none" },
    effect: "Move 5 ft toward/away",
  },
};

/**
 * Rows that genuinely have no combat stats (passive features). Shown on the
 * resource list but nothing to roll or apply at the table.
 */
export const NO_QUICK_STATS: ReadonlySet<string> = new Set<string>([
  "Arcane Recovery", // short-rest slot recovery, never used in combat
  "Bonus Proficiencies", // passive skill proficiencies
  "Improved Illusions", // passive modifier to illusion spells
  "Magical Discoveries", // passive: grants always-prepared spells
  "Magic Initiate (Cleric)", // feat; its spells carry their own stats
]);

/**
 * Alternate names → catalog key. Looked up in both directions, so either name
 * may be the one authored in the catalog.
 */
export const QUICK_STATS_ALIASES: Record<string, string> = {
  "Tiny Hut": "Leomund's Tiny Hut",
};
