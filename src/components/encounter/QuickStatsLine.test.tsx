// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent, within } from "@testing-library/react";
import { useCharacter } from "@/store/character";
import { sampleWizard } from "@/data/sampleWizard";
import type { Cantrip, Resource, Spell } from "@/types/character";
import CompactSpellRow from "./CompactSpellRow";
import CompactCantripRow from "./CompactCantripRow";
import CompactResourceRow from "./CompactResourceRow";
import QuickStatsLine from "./QuickStatsLine";

// Vitest runs without `globals`, so RTL's auto-cleanup never registers.
afterEach(cleanup);

const thunderwave: Spell = { name: "Thunderwave", level: 1, school: "Evocation" };
const unknown: Spell = { name: "Zzyzx's Unlisted Bolt", level: 1, school: "Evocation" };
const mockery: Cantrip = { name: "Vicious Mockery", school: "Enchantment" };
const spiritGuardians: Spell = {
  name: "Spirit Guardians",
  level: 3,
  school: "Conjuration",
  concentration: true,
  source: "item",
};
const amulet: Resource = {
  name: "Guardian Amulet",
  source: "Magic item",
  max: 1,
  used: 0,
  recharge: "long",
  itemSpell: { name: "Spirit Guardians" },
};

function seed(level = 3) {
  useCharacter.setState({
    character: {
      ...sampleWizard,
      level,
      spellbook: [thunderwave, unknown],
      cantrips: [mockery],
      innateSpells: [spiritGuardians],
      resources: [amulet],
      preparedSpells: ["Thunderwave"],
      concentration: null,
    },
    activeCharacterId: "lyari",
    customSpells: {},
  });
}

beforeEach(() => seed());

function expand() {
  const toggle =
    screen.queryByRole("button", { name: /toggle details/i }) ??
    screen.getAllByRole("button")[0];
  fireEvent.click(toggle);
}

function chipTexts(): string[] {
  const line = screen.queryByRole("list", { name: "Quick stats" });
  if (!line) return [];
  return within(line)
    .getAllByRole("listitem")
    .map((li) => li.textContent ?? "");
}

describe("QuickStatsLine in the Encounter rows", () => {
  it("shows Thunderwave's chips, in spec order, only after expanding", () => {
    render(<CompactSpellRow spell={thunderwave} />);
    expect(screen.queryByRole("list", { name: "Quick stats" })).toBeNull();
    expand();
    const texts = chipTexts();
    // Icons render as ligature text; check the chip copy, not the whole string.
    const order = [
      "2d8 Thunder",
      "CON save · ½",
      "+1d8/slot",
      "Push 10 ft (fail)",
      "15-ft Cube (Self)",
      "Audible 300 ft",
    ];
    expect(texts).toHaveLength(order.length);
    order.forEach((t, i) => expect(texts[i]).toContain(t));
    expect(screen.getByText("2d8 Thunder").closest("li")?.getAttribute("title")).toBe("Damage");
    expect(screen.getByText("CON save · ½").closest("li")?.getAttribute("title")).toBe("Save");
  });

  it("scales Vicious Mockery to 2d6 at character level 6", () => {
    seed(6);
    render(<CompactCantripRow spell={mockery} />);
    expand();
    expect(screen.getByText("2d6 Psychic")).toBeTruthy();
    expect(screen.getByText("WIS save · none")).toBeTruthy();
  });

  it("keeps Vicious Mockery at 1d6 below level 5", () => {
    seed(4);
    render(<CompactCantripRow spell={mockery} />);
    expand();
    expect(screen.getByText("1d6 Psychic")).toBeTruthy();
  });

  it("renders no line for a spell the catalog doesn't know", () => {
    render(<CompactSpellRow spell={unknown} />);
    expand();
    expect(screen.queryByRole("list", { name: "Quick stats" })).toBeNull();
  });

  it("shows the Guardian Amulet as Force with no upcast chip", () => {
    render(<CompactResourceRow resource={amulet} />);
    expand();
    expect(
      screen.getByText("3d8 Force · enter / end turn in area"),
    ).toBeTruthy();
    expect(screen.queryByText(/Radiant/)).toBeNull();
    expect(screen.queryByText("+1d8/slot")).toBeNull();
    expect(screen.queryByTitle("Upcast")).toBeNull();
  });
});

describe("QuickStatsLine on its own", () => {
  it("renders nothing without stats", () => {
    const { container } = render(<QuickStatsLine level={1} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders nothing for an empty stats object", () => {
    const { container } = render(<QuickStatsLine stats={{}} level={1} />);
    expect(container.innerHTML).toBe("");
  });

  it("one chip per damage part, plus heal and attack copy", () => {
    render(
      <QuickStatsLine
        level={1}
        stats={{
          damage: [
            { dice: "1d8", type: "Piercing" },
            { dice: "1d6", type: "Poison", when: "start of its turn" },
          ],
          heal: "2d4 + mod",
          attack: "melee",
        }}
      />,
    );
    expect(screen.getByText("1d8 Piercing")).toBeTruthy();
    expect(screen.getByText("1d6 Poison · start of its turn")).toBeTruthy();
    expect(screen.getByText("2d4 + mod").closest("li")?.getAttribute("title")).toBe("Healing");
    expect(screen.getByText("Melee spell atk")).toBeTruthy();
  });
});
