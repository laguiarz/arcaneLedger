import { describe, it, expect } from "vitest";
import brunella from "../../public/characters/brunella.json";
import brunellaAlt from "../../public/characters/brunella-alt.json";
import lyari from "../../public/characters/lyari.json";
import type { Character } from "@/types/character";
import { normalizeAbilities } from "./abilities";
import { weaponAttackBonus, weaponDamageLabel } from "./weapons";
import { formatSpellCount, isAlwaysPrepared } from "./alwaysPrepared";

/**
 * Tests against the REAL library JSON, not a fixture.
 *
 * A fixture can drift from the shipped file and stay green while the character
 * actually at the table is wrong — and these files are hand-edited, which is
 * exactly where a typo goes unnoticed. `loadCharacter` normalizes abilities on
 * the way in, so we do the same here.
 */
function load(raw: unknown): Character {
  const c = raw as Character;
  return { ...c, abilities: normalizeAbilities((raw as { abilities: unknown }).abilities) };
}

const CHARACTERS: Array<[string, Character]> = [
  ["brunella", load(brunella)],
  ["brunella-alt", load(brunellaAlt)],
  ["lyari", load(lyari)],
];

describe.each(CHARACTERS)("%s.json", (_name, c) => {
  it("references a real spell from every itemSpell", () => {
    for (const r of c.resources) {
      if (!r.itemSpell) continue;
      const found =
        c.spellbook.some((s) => s.name === r.itemSpell!.name) ||
        c.innateSpells.some((s) => s.name === r.itemSpell!.name);
      expect(found, `"${r.name}" points at a spell that does not exist`).toBe(true);
    }
  });

  it("names every resource uniquely", () => {
    // Every store action keys resources by name; two with the same name both
    // mutate on a single click.
    const names = c.resources.map((r) => r.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("lists every always-prepared spell in preparedSpells", () => {
    // Encounter only shows spellbook spells that are in preparedSpells, so a
    // flagged spell missing from the list would silently vanish from play.
    for (const s of c.spellbook.filter(isAlwaysPrepared)) {
      expect(c.preparedSpells, `${s.name} is always prepared but not listed`).toContain(s.name);
    }
  });
});

describe.each([
  // Bard 6 prepares 10, Bard 7 prepares 11; the "+ 2" is Magical Discoveries.
  ["brunella", load(brunella), "10 + 2"],
  ["brunella-alt", load(brunellaAlt), "11 + 2"],
] as Array<[string, Character, string]>)("%s's Magical Discoveries", (_name, c, count) => {
  it(`counts her prepared levelled spells as "${count}"`, () => {
    const prepared = c.spellbook.filter((s) => s.level > 0 && c.preparedSpells.includes(s.name));
    expect(formatSpellCount(prepared)).toBe(count);
  });

  it('flags Moonbeam and Revivify as always prepared, granted by "Lore 6"', () => {
    for (const name of ["Moonbeam", "Revivify"]) {
      const s = c.spellbook.find((x) => x.name === name);
      expect(s?.alwaysPrepared, `${name} is not flagged`).toBe(true);
      expect(s?.grantedBy).toBe("Lore 6");
    }
  });
});

describe("brunella's Enspelled Longbow", () => {
  const c = load(brunella);
  const bow = (c.weapons ?? []).find((w) => w.name === "Longbow +2");

  it("is on the sheet", () => {
    expect(bow).toBeDefined();
  });

  // A DM rule in this campaign gives every elf proficiency with the longbow and
  // the longsword, which a Bard would not otherwise have. It is a house rule, so
  // nothing in the class data implies it — pin it here or a future edit silently
  // drops 3 points off every shot.
  it("is proficient, per the campaign's elf weapon rule", () => {
    expect(bow!.proficient).toBe(true);
  });

  it("hits at +8 — Dex 17, proficiency +3, +2 magic", () => {
    expect(weaponAttackBonus(c, bow!)).toBe(8);
  });

  it("deals 1d8+5 piercing", () => {
    expect(weaponDamageLabel(c, bow!)).toBe("1d8+5 Piercing");
  });

  it("carries 6 charges that come back on a d6", () => {
    const r = c.resources.find((x) => x.itemSpell?.name === "Ensnaring Strike");
    expect(r?.max).toBe(6);
    expect(r?.rechargeDice).toBe("1d6");
    expect(r?.recharge).toBe("dawn");
  });
});

describe("brunella's Ritual-Grimoire", () => {
  const c = load(brunella);
  const rows = c.resources.filter((r) => r.source === "Ritual-Grimoire");

  it("has one row per ritual", () => {
    expect(rows.map((r) => r.name).sort()).toEqual(["Guiding Hand", "Wild Cunning"]);
  });

  it("carries no charges", () => {
    for (const r of rows) expect(r.max).toBe(0);
  });

  it("points at spells flagged as rituals", () => {
    for (const r of rows) {
      const s = c.innateSpells.find((x) => x.name === r.itemSpell!.name);
      expect(s?.ritual, `${r.name} is not flagged as a ritual`).toBe(true);
    }
  });

  it("keeps Guiding Hand's concentration and leaves Wild Cunning without it", () => {
    const gh = c.innateSpells.find((s) => s.name === "Guiding Hand");
    const wc = c.innateSpells.find((s) => s.name === "Wild Cunning");
    expect(gh?.concentration).toBe(true);
    expect(wc?.concentration).toBeUndefined();
  });

  it("authors no save DC, because neither spell has a saving throw", () => {
    for (const r of rows) expect(r.itemSpell?.saveDc).toBeUndefined();
  });
});

describe("brunella-alt's Guardian Amulet", () => {
  const c = load(brunellaAlt);
  const amulet = c.resources.find((r) => r.name === "Guardian Amulet");

  it("has no longbow and nothing left of it", () => {
    expect(c.weapons ?? []).toHaveLength(0);
    expect(c.innateSpells.some((s) => s.name === "Ensnaring Strike")).toBe(false);
    expect(c.resources.some((r) => r.name.includes("Longbow"))).toBe(false);
  });

  it("casts Spirit Guardians once per day, recharging at dawn", () => {
    expect(amulet?.itemSpell?.name).toBe("Spirit Guardians");
    expect(amulet?.max).toBe(1);
    expect(amulet?.recharge).toBe("dawn");
    expect(amulet?.rechargeDice).toBeUndefined();
  });

  // The amulet sets no DC of its own, so the spell uses hers.
  it("authors no item DC", () => {
    expect(amulet?.itemSpell?.saveDc).toBeUndefined();
  });

  it("grants a 3rd-level concentration spell", () => {
    const s = c.innateSpells.find((x) => x.name === "Spirit Guardians");
    expect(s?.level).toBe(3);
    expect(s?.concentration).toBe(true);
  });
});

describe("brunella-alt's spells", () => {
  const c = load(brunellaAlt);

  // DM-approved: Astral Flood (D&D Beyond Drops) in place of Slow.
  it("prepares Astral Flood instead of Slow", () => {
    expect(c.preparedSpells).toContain("Astral Flood");
    expect(c.preparedSpells).not.toContain("Slow");
    expect(c.spellbook.some((s) => s.name === "Slow")).toBe(false);
    expect(c.spellbook.find((s) => s.name === "Astral Flood")?.level).toBe(3);
  });

  // User's call: Rope Trick (L2) in place of Leomund's Tiny Hut (L3). Rope Trick
  // is Wizard-only in the 2024 PHB, so on a Bard it is a table allowance.
  it("prepares Rope Trick instead of Leomund's Tiny Hut", () => {
    expect(c.preparedSpells).toContain("Rope Trick");
    expect(c.preparedSpells).not.toContain("Leomund's Tiny Hut");
    expect(c.spellbook.some((s) => s.name === "Leomund's Tiny Hut")).toBe(false);
    expect(c.spellbook.find((s) => s.name === "Rope Trick")?.level).toBe(2);
  });

  // Bard 7: Prepared Spells column goes 10 -> 11, plus the two Magical
  // Discoveries that don't count against it.
  it("prepares 11 + 2", () => {
    expect(c.preparedSpells).toHaveLength(13);
  });

  // User's pick at Bard 7, over Phantasmal Killer.
  it("prepares Polymorph as her level-4 spell", () => {
    expect(c.preparedSpells).toContain("Polymorph");
    expect(c.spellbook.find((s) => s.name === "Polymorph")?.level).toBe(4);
  });

  it("keeps every prepared spell resolvable in the spellbook", () => {
    const known = new Set(c.spellbook.map((s) => s.name));
    for (const n of c.preparedSpells) expect(known, `${n} is prepared but unknown`).toContain(n);
  });
});

describe("brunella-alt at Bard 7", () => {
  const c = load(brunellaAlt);

  it("is level 7 with 38 HP and seven hit dice", () => {
    expect(c.level).toBe(7);
    expect(c.hp.max).toBe(38);
    expect(c.hitDice.max).toBe(7);
  });

  it("has 4/3/3/1 spell slots", () => {
    expect(c.spellSlotsMax).toEqual({ 1: 4, 2: 3, 3: 3, 4: 1 });
  });

  it("has Countercharm as a reaction", () => {
    expect(c.resources.find((r) => r.name === "Countercharm")?.actionType).toBe("reaction");
  });
});

describe("brunella at Bard 6", () => {
  const c = load(brunella);

  it("is level 6 with 33 HP and six hit dice", () => {
    expect(c.level).toBe(6);
    expect(c.hp.max).toBe(33);
    expect(c.hitDice.max).toBe(6);
  });

  it("has 4/3/3 spell slots", () => {
    expect(c.spellSlotsMax).toEqual({ 1: 4, 2: 3, 3: 3 });
  });

  // The Bard table gives 10 prepared spells at level 6. Magical Discoveries
  // (Lore L6) adds two more that are ALWAYS prepared and do NOT count against
  // that 10 — so the list is 12 long by design. Anyone "fixing" it back to 10
  // would be silently unpreparing a spell she is entitled to.
  it("prepares 10 bard spells plus the two Magical Discoveries", () => {
    const discoveries = c.spellbook.filter((s) => s.source === "subclass");
    expect(discoveries.map((s) => s.name).sort()).toEqual(["Moonbeam", "Revivify"]);
    expect(c.preparedSpells).toHaveLength(10 + discoveries.length);
    for (const s of discoveries) expect(c.preparedSpells).toContain(s.name);
  });

  it("keeps every prepared spell resolvable in the spellbook", () => {
    const known = new Set(c.spellbook.map((s) => s.name));
    for (const n of c.preparedSpells) expect(known, `${n} is prepared but unknown`).toContain(n);
  });
});
