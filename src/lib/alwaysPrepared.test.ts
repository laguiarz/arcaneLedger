import { describe, it, expect } from "vitest";
import type { Spell } from "@/types/character";
import { isAlwaysPrepared, formatSpellCount } from "./alwaysPrepared";

function spell(name: string, extra: Partial<Spell> = {}): Spell {
  return { name, level: 1, ...extra } as Spell;
}

describe("isAlwaysPrepared", () => {
  it("is true only when the flag is explicitly true", () => {
    expect(isAlwaysPrepared(spell("A", { alwaysPrepared: true }))).toBe(true);
    expect(isAlwaysPrepared(spell("B", { alwaysPrepared: false }))).toBe(false);
    expect(isAlwaysPrepared(spell("C"))).toBe(false);
  });

  // The flag is the whole test: a subclass source alone does not mean
  // always-prepared (Eldritch Knight, Arcane Trickster spells count).
  it("does not infer the flag from a subclass source", () => {
    expect(isAlwaysPrepared(spell("D", { source: "subclass" } as Partial<Spell>))).toBe(false);
  });
});

describe("formatSpellCount", () => {
  it("gives the plain number when nothing is flagged", () => {
    expect(formatSpellCount([spell("A"), spell("B"), spell("C")])).toBe(3);
  });

  it("gives N + M for a mix", () => {
    expect(
      formatSpellCount([spell("A"), spell("B"), spell("C"), spell("D", { alwaysPrepared: true })]),
    ).toBe("3 + 1");
  });

  it("gives 0 + M when only flagged spells are listed", () => {
    expect(formatSpellCount([spell("A", { alwaysPrepared: true })])).toBe("0 + 1");
  });

  it("gives 0 for an empty list", () => {
    expect(formatSpellCount([])).toBe(0);
  });
});
