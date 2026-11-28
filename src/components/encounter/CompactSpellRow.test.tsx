// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import CompactSpellRow from "./CompactSpellRow";
import { useCharacter } from "@/store/character";
import { sampleWizard } from "@/data/sampleWizard";
import type { Spell } from "@/types/character";

const moonbeam: Spell = {
  name: "Moonbeam", level: 2, school: "Evocation", concentration: true,
  alwaysPrepared: true, grantedBy: "Lore 6",
};
const classSpell: Spell = { name: "Shatter", level: 2, school: "Evocation" };
const unlabelled: Spell = {
  name: "Revivify", level: 3, school: "Necromancy", alwaysPrepared: true,
};

beforeEach(() => {
  useCharacter.setState({
    character: {
      ...sampleWizard,
      spellbook: [moonbeam, classSpell, unlabelled],
      cantrips: [],
      innateSpells: [],
      preparedSpells: ["Moonbeam", "Shatter", "Revivify"],
    },
    activeCharacterId: "lyari",
    customSpells: {},
  });
});

// Vitest runs without `globals`, so RTL's auto-cleanup never registers.
afterEach(cleanup);

describe("CompactSpellRow always-prepared chip", () => {
  it("shows the granting feature on an always-prepared spell", () => {
    render(<CompactSpellRow spell={moonbeam} />);
    const chip = screen.getByText("Lore 6 · always");
    expect(chip.getAttribute("title")).toBe(
      "Always prepared — doesn't count against your prepared spells",
    );
  });

  it("renders no chip for a class spell", () => {
    render(<CompactSpellRow spell={classSpell} />);
    expect(screen.queryByText(/· always/)).toBeNull();
  });

  it("falls back to 'Subclass' when grantedBy is absent", () => {
    render(<CompactSpellRow spell={unlabelled} />);
    expect(screen.getByText("Subclass · always")).toBeTruthy();
  });
});
