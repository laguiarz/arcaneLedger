import { describe, it, expect } from "vitest";
import type {
  Cantrip,
  Character,
  QuickStats,
  Resource,
  Spell,
} from "@/types/character";
import {
  dealsDamage,
  lookupQuickStats,
  resolveDice,
  resolveQuickStats,
} from "./quickStats";

const THUNDERWAVE: QuickStats = {
  damage: [{ dice: "2d8", type: "Thunder" }],
  save: { ability: "con", onSuccess: "half" },
  upcast: "+1d8/slot",
  effect: "Push 10 ft (fail)",
  area: "15-ft Cube (Self)",
};

const catalog: Record<string, QuickStats> = {
  Thunderwave: THUNDERWAVE,
  "Leomund's Tiny Hut": { area: "10-ft Emanation", note: "8 hours" },
  "Bigby's Hand": { damage: [{ dice: "4d8", type: "Force" }] },
  "Ensnaring Strike": {
    damage: [{ dice: "1d6", type: "Piercing", when: "start of its turn" }],
    save: { ability: "str", onSuccess: "none" },
    upcast: "+1d6/slot",
  },
  "Longbow +2 — Charges": { effect: "Own entry wins" },
};
const aliases = { "Tiny Hut": "Leomund's Tiny Hut", Hand: "Bigby's Hand" };

const spell = (over: Partial<Spell>): Spell => ({
  name: "s",
  school: "Evocation",
  level: 1,
  ...over,
});
const res = (over: Partial<Resource>): Resource => ({
  name: "r",
  max: 1,
  used: 0,
  recharge: "manual",
  ...over,
});
const charWith = (spellbook: Spell[] = [], innateSpells: Spell[] = []): Character =>
  ({ spellbook, innateSpells, level: 6 }) as unknown as Character;

describe("lookupQuickStats", () => {
  it("finds an exact name", () => {
    expect(lookupQuickStats("Thunderwave", catalog, aliases)).toBe(THUNDERWAVE);
  });

  it("matches case-insensitively, trimming and collapsing whitespace", () => {
    expect(lookupQuickStats("  thunderWAVE ", catalog, aliases)).toBe(THUNDERWAVE);
    expect(lookupQuickStats("leomund's   tiny hut", catalog, aliases)).toBe(
      catalog["Leomund's Tiny Hut"],
    );
  });

  it("treats curly apostrophes as straight", () => {
    expect(lookupQuickStats("Leomund’s Tiny Hut", catalog, aliases)).toBe(
      catalog["Leomund's Tiny Hut"],
    );
    expect(lookupQuickStats("Leomund‘s Tiny Hut", catalog, aliases)).toBe(
      catalog["Leomund's Tiny Hut"],
    );
  });

  it("resolves an alias to its catalog key", () => {
    expect(lookupQuickStats("Tiny Hut", catalog, aliases)).toBe(
      catalog["Leomund's Tiny Hut"],
    );
    expect(lookupQuickStats("tiny  hut", catalog, aliases)).toBe(
      catalog["Leomund's Tiny Hut"],
    );
  });

  it("resolves an alias in the reverse direction", () => {
    const reverse = { "Tiny Hut": { note: "authored under the short name" } };
    expect(
      lookupQuickStats("Leomund’s Tiny Hut", reverse, aliases),
    ).toBe(reverse["Tiny Hut"]);
  });

  it("returns undefined for an unknown name", () => {
    expect(lookupQuickStats("Wish", catalog, aliases)).toBeUndefined();
  });

  it("defaults to the shared catalog", () => {
    expect(lookupQuickStats("No Such Spell Anywhere")).toBeUndefined();
  });
});

describe("resolveQuickStats", () => {
  it("uses the catalog entry for a spell by name", () => {
    const c = charWith();
    expect(resolveQuickStats(c, spell({ name: "Thunderwave" }), catalog, aliases)).toBe(
      THUNDERWAVE,
    );
  });

  it("works for a cantrip row", () => {
    const cantrip: Cantrip = { name: "thunderwave", school: "Evocation" };
    expect(resolveQuickStats(charWith(), cantrip, catalog, aliases)).toBe(THUNDERWAVE);
  });

  it("prefers a row's own override over the catalog", () => {
    const override: QuickStats = { effect: "custom" };
    expect(
      resolveQuickStats(
        charWith(),
        spell({ name: "Thunderwave", quickStats: override }),
        catalog,
        aliases,
      ),
    ).toBe(override);
    const r = res({ name: "Longbow +2 — Charges", quickStats: override });
    expect(resolveQuickStats(charWith(), r, catalog, aliases)).toBe(override);
  });

  it("returns undefined for an unknown spell", () => {
    expect(
      resolveQuickStats(charWith(), spell({ name: "Wish" }), catalog, aliases),
    ).toBeUndefined();
  });

  it("falls back to an item spell's stats with upcast stripped, without mutating", () => {
    const c = charWith([], [spell({ name: "Ensnaring Strike" })]);
    const r = res({ name: "Bow Charges", itemSpell: { name: "Ensnaring Strike" } });
    const got = resolveQuickStats(c, r, catalog, aliases);
    expect(got).toEqual({
      damage: [{ dice: "1d6", type: "Piercing", when: "start of its turn" }],
      save: { ability: "str", onSuccess: "none" },
    });
    expect(got).not.toHaveProperty("upcast");
    expect(catalog["Ensnaring Strike"].upcast).toBe("+1d6/slot");
  });

  it("uses the item spell's own override when the spell carries one", () => {
    const own: QuickStats = { effect: "spell-level override", upcast: "+1" };
    const c = charWith([spell({ name: "Ensnaring Strike", quickStats: own })]);
    const r = res({ name: "Bow Charges", itemSpell: { name: "Ensnaring Strike" } });
    expect(resolveQuickStats(c, r, catalog, aliases)).toEqual({
      effect: "spell-level override",
    });
    expect(own.upcast).toBe("+1");
  });

  it("prefers a resource's own catalog entry over its item spell", () => {
    const c = charWith([spell({ name: "Ensnaring Strike" })]);
    const r = res({
      name: "Longbow +2 — Charges",
      itemSpell: { name: "Ensnaring Strike" },
    });
    expect(resolveQuickStats(c, r, catalog, aliases)).toBe(
      catalog["Longbow +2 — Charges"],
    );
  });

  it("returns undefined when the item spell is missing from the character", () => {
    const r = res({ name: "Bow Charges", itemSpell: { name: "Ensnaring Strike" } });
    expect(resolveQuickStats(charWith(), r, catalog, aliases)).toBeUndefined();
  });

  it("returns undefined for a resource with no entry and no item spell", () => {
    expect(
      resolveQuickStats(charWith(), res({ name: "Mystery" }), catalog, aliases),
    ).toBeUndefined();
  });
});

describe("resolveDice", () => {
  const scaling = { dice: "1d8", type: "Radiant", scales: true };
  it.each([
    [1, "1d8"],
    [4, "1d8"],
    [5, "2d8"],
    [10, "2d8"],
    [11, "3d8"],
    [16, "3d8"],
    [17, "4d8"],
    [20, "4d8"],
  ])("at level %i a scaling 1d8 is %s", (level, expected) => {
    expect(resolveDice(scaling, level)).toBe(expected);
  });

  it("keeps a suffix after the NdM prefix", () => {
    expect(resolveDice({ dice: "1d6 + mod", type: "Fire", scales: true }, 11)).toBe(
      "3d6 + mod",
    );
  });

  it("multiplies a multi-die base", () => {
    expect(resolveDice({ dice: "2d6", type: "Fire", scales: true }, 5)).toBe("4d6");
  });

  it("leaves non-scaling dice alone at any level", () => {
    expect(resolveDice({ dice: "2d8", type: "Thunder" }, 20)).toBe("2d8");
  });

  it("leaves unparseable dice alone even when scaling", () => {
    expect(resolveDice({ dice: "mod", type: "Force", scales: true }, 17)).toBe("mod");
  });
});

describe("dealsDamage", () => {
  it("is true when there is damage", () => {
    expect(dealsDamage(THUNDERWAVE)).toBe(true);
  });
  it("is false for heal-only stats", () => {
    expect(dealsDamage({ heal: "2d4 + mod" })).toBe(false);
  });
  it("is false for an empty damage list", () => {
    expect(dealsDamage({ damage: [] })).toBe(false);
  });
  it("is false for undefined", () => {
    expect(dealsDamage(undefined)).toBe(false);
  });
});
