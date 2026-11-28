import { describe, it, expect } from "vitest";
import brunella from "../../public/characters/brunella.json";
import brunellaAlt from "../../public/characters/brunella-alt.json";
import lyari from "../../public/characters/lyari.json";
import type { Character, Resource } from "@/types/character";
import { normalizeAbilities } from "@/lib/abilities";
import { dealsDamage, lookupQuickStats, resolveQuickStats } from "@/lib/quickStats";
import { NO_QUICK_STATS, QUICK_STATS } from "./quickStats";

/** Same loading as characterData.test.ts — the REAL library JSON. */
function load(raw: unknown): Character {
  const c = raw as Character;
  return { ...c, abilities: normalizeAbilities((raw as { abilities: unknown }).abilities) };
}

const CHARACTERS: Array<[string, Character]> = [
  ["brunella", load(brunella)],
  ["brunella-alt", load(brunellaAlt)],
  ["lyari", load(lyari)],
];

function resource(c: Character, name: string): Resource {
  const r = c.resources.find((x) => x.name === name);
  if (!r) throw new Error(`no resource ${name}`);
  return r;
}

describe.each(CHARACTERS)("%s.json quick-stats coverage", (_name, c) => {
  const lists = {
    cantrips: c.cantrips,
    spellbook: c.spellbook,
    innateSpells: c.innateSpells,
    resources: c.resources,
  } as const;

  for (const [list, rows] of Object.entries(lists)) {
    it(`every ${list} row has quick stats or is on the no-stats list`, () => {
      const missing = rows
        .filter((row) => !resolveQuickStats(c, row) && !NO_QUICK_STATS.has(row.name))
        .map((row) => row.name);
      expect(missing).toEqual([]);
    });
  }
});

describe("catalog integrity", () => {
  it("no name is both in the catalog and on the no-stats list", () => {
    const both = Object.keys(QUICK_STATS).filter((k) => NO_QUICK_STATS.has(k));
    expect(both).toEqual([]);
  });

  it("every entry states at least one fact", () => {
    const empty = Object.entries(QUICK_STATS)
      .filter(([, s]) => Object.keys(s).length === 0)
      .map(([k]) => k);
    expect(empty).toEqual([]);
  });

  it("chip texts stay chip-sized", () => {
    const long: string[] = [];
    for (const [k, s] of Object.entries(QUICK_STATS)) {
      for (const field of ["effect", "area", "note", "upcast", "heal"] as const) {
        const v = s[field];
        if (v && v.length > 32) long.push(`${k}.${field}: ${v}`);
      }
    }
    expect(long).toEqual([]);
  });
});

describe("pinned entries", () => {
  const alt = load(brunellaAlt);
  const bru = load(brunella);

  it("Guardian Amulet resolves to Force damage with no upcast", () => {
    const s = resolveQuickStats(alt, resource(alt, "Guardian Amulet"));
    expect(s?.damage?.map((d) => d.type)).toEqual(["Force"]);
    expect(s?.upcast).toBeUndefined();
  });

  it("the Spirit Guardians catalog entry stays RAW (not Force)", () => {
    const s = lookupQuickStats("Spirit Guardians");
    expect(s?.damage?.length).toBeGreaterThan(0);
    for (const d of s?.damage ?? []) expect(d.type).not.toMatch(/force/i);
    expect(s?.upcast).toBe("+1d8/slot");
  });

  it("the Longbow falls through to Ensnaring Strike without upcast", () => {
    const s = resolveQuickStats(bru, resource(bru, "Longbow +2 — Charges"));
    expect(s?.damage?.[0]).toMatchObject({ dice: "1d6", type: "Piercing" });
    expect(s?.damage?.[0].when).toBeTruthy();
    expect(s?.upcast).toBeUndefined();
    expect(lookupQuickStats("Ensnaring Strike")?.upcast).toBe("+1d6/slot");
  });

  it("Thunderwave matches the user's example", () => {
    expect(lookupQuickStats("Thunderwave")).toEqual({
      damage: [{ dice: "2d8", type: "Thunder" }],
      save: { ability: "con", onSuccess: "half" },
      upcast: "+1d8/slot",
      effect: "Push 10 ft (fail)",
      area: "15-ft Cube (Self)",
      note: "Audible 300 ft",
    });
  });

  it("cantrip damage scales", () => {
    expect(lookupQuickStats("Sacred Flame")?.damage?.[0]).toMatchObject({
      dice: "1d8",
      type: "Radiant",
      scales: true,
    });
    expect(lookupQuickStats("Vicious Mockery")?.damage?.[0]).toMatchObject({
      dice: "1d6",
      type: "Psychic",
      scales: true,
    });
  });

  it.each(["Cutting Words", "Enlarge/Reduce", "Healing Word", "Mass Healing Word", "Alter Self"])(
    "%s does not deal damage",
    (name) => {
      expect(dealsDamage(lookupQuickStats(name))).toBe(false);
    },
  );

  it("Tiny Hut alias resolves", () => {
    expect(lookupQuickStats("Tiny Hut")).toBe(QUICK_STATS["Leomund's Tiny Hut"]);
  });
});
