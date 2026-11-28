// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent, within } from "@testing-library/react";
import Encounter from "./Encounter";
import { useCharacter } from "@/store/character";
import { sampleWizard } from "@/data/sampleWizard";
import type { Cantrip, Spell } from "@/types/character";

const thunderwave: Spell = {
  name: "Thunderwave", level: 1, school: "Evocation", castingTime: "Action",
};
const healingWord: Spell = {
  name: "Healing Word", level: 1, school: "Abjuration", castingTime: "Bonus Action",
};
const ensnaringStrike: Spell = {
  name: "Ensnaring Strike", level: 1, school: "Conjuration", castingTime: "Bonus Action",
};
// Not in the quick-stats catalog: has no stats at all.
const unknownSpell: Spell = {
  name: "Zorblax's Homebrew Bolt", level: 1, school: "Evocation", castingTime: "Action",
};
const mockery: Cantrip = {
  name: "Vicious Mockery", school: "Enchantment", castingTime: "Action",
} as Cantrip;

function setup(spellbook: Spell[], cantrips: Cantrip[] = [mockery]) {
  useCharacter.setState({
    character: {
      ...sampleWizard,
      spellbook,
      cantrips,
      innateSpells: [],
      resources: [],
      preparedSpells: spellbook.map((s) => s.name),
    },
    activeCharacterId: "lyari",
    customSpells: {},
  });
  render(<Encounter />);
}

// Scoped to the filter bar: the HP strip has its own "Dmg" (take damage) button.
const filterBar = () => within(screen.getByRole("group", { name: "Filter by action type" }));
const chip = (label: string) => filterBar().getByRole("button", { name: label });
const dmgChip = () => chip("Dmg");

beforeEach(() => {
  useCharacter.setState({ customSpells: {} });
});

// Vitest runs without `globals`, so RTL's auto-cleanup never registers.
afterEach(cleanup);

describe("Encounter Dmg filter", () => {
  it("is an aria-pressed toggle, off by default", () => {
    setup([thunderwave, healingWord]);
    expect(dmgChip().getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(dmgChip());
    expect(dmgChip().getAttribute("aria-pressed")).toBe("true");
  });

  it("Dmg alone shows only damage rows", () => {
    setup([thunderwave, healingWord, ensnaringStrike]);
    fireEvent.click(dmgChip());
    expect(screen.queryByText("Thunderwave")).toBeTruthy();
    expect(screen.queryByText("Ensnaring Strike")).toBeTruthy();
    expect(screen.queryByText("Vicious Mockery")).toBeTruthy();
    expect(screen.queryByText("Healing Word")).toBeNull();
  });

  it("Bonus + Dmg is the intersection", () => {
    setup([thunderwave, healingWord, ensnaringStrike]);
    fireEvent.click(chip("Bonus"));
    fireEvent.click(dmgChip());
    expect(screen.queryByText("Ensnaring Strike")).toBeTruthy();
    expect(screen.queryByText("Healing Word")).toBeNull(); // bonus, no damage
    expect(screen.queryByText("Thunderwave")).toBeNull(); // damage, not bonus
    expect(screen.queryByText("Vicious Mockery")).toBeNull();
  });

  it("shows the combined empty message", () => {
    setup([thunderwave, healingWord], []);
    fireEvent.click(chip("Bonus"));
    fireEvent.click(dmgChip());
    expect(screen.getByText("No bonus-action damage options right now.")).toBeTruthy();
  });

  it("shows the plain damage empty message under All + Dmg", () => {
    setup([healingWord], []);
    fireEvent.click(dmgChip());
    expect(screen.getByText("No damage options right now.")).toBeTruthy();
  });

  it("keeps the existing empty message when Dmg is off", () => {
    setup([thunderwave], []);
    fireEvent.click(chip("Bonus"));
    expect(screen.getByText("No bonus-action options right now.")).toBeTruthy();
  });

  it("footnotes rows hidden for having no quick stats", () => {
    setup([thunderwave, healingWord, unknownSpell]);
    expect(screen.queryByText(/no quick stats/)).toBeNull();
    fireEvent.click(dmgChip());
    expect(screen.queryByText("Zorblax's Homebrew Bolt")).toBeNull();
    // Healing Word has stats (no damage) so it isn't counted.
    expect(screen.getByText("1 option has no quick stats and isn't shown.")).toBeTruthy();
  });

  it("pluralises the footnote and counts only rows that passed the action filter", () => {
    const another: Spell = { ...unknownSpell, name: "Homebrew Two" };
    const bonusUnknown: Spell = { ...unknownSpell, name: "Homebrew Bonus", castingTime: "Bonus Action" };
    setup([thunderwave, unknownSpell, another, bonusUnknown]);
    fireEvent.click(dmgChip());
    expect(screen.getByText("3 options have no quick stats and aren't shown.")).toBeTruthy();
    fireEvent.click(chip("Action"));
    expect(screen.getByText("2 options have no quick stats and aren't shown.")).toBeTruthy();
  });

  it("does not count known passive features as missing stats", () => {
    useCharacter.setState({
      character: {
        ...sampleWizard,
        spellbook: [thunderwave],
        cantrips: [],
        innateSpells: [],
        preparedSpells: ["Thunderwave"],
        resources: [
          { name: "Bonus Proficiencies", max: 0, used: 0, recharge: "manual" },
        ],
      },
      activeCharacterId: "lyari",
      customSpells: {},
    });
    render(<Encounter />);
    fireEvent.click(dmgChip());
    expect(screen.queryByText(/no quick stats/)).toBeNull();
  });

  it("toggling Dmg off restores everything", () => {
    setup([thunderwave, healingWord, unknownSpell]);
    fireEvent.click(dmgChip());
    expect(screen.queryByText("Healing Word")).toBeNull();
    fireEvent.click(dmgChip());
    expect(screen.queryByText("Healing Word")).toBeTruthy();
    expect(screen.queryByText("Thunderwave")).toBeTruthy();
    expect(screen.queryByText("Zorblax's Homebrew Bolt")).toBeTruthy();
    expect(screen.queryByText(/no quick stats/)).toBeNull();
  });
});
