import { describe, it, expect } from "vitest";
import {
  SpeciesConfigSchema,
  type SpeciesConfig,
  loadHumanSpecies,
} from "../species/index.js";

describe("SpeciesConfigSchema", () => {
  const human = loadHumanSpecies();

  it("parses human.species.json successfully", () => {
    const result = SpeciesConfigSchema.safeParse(human);
    expect(result.success).toBe(true);
  });

  it("contains all 6 needs", () => {
    const parsed = SpeciesConfigSchema.parse(human);
    const needNames = parsed.needs.map((n) => n.name);
    expect(needNames).toContain("hunger");
    expect(needNames).toContain("energy");
    expect(needNames).toContain("hygiene");
    expect(needNames).toContain("social");
    expect(needNames).toContain("fun");
    expect(needNames).toContain("bladder");
    expect(parsed.needs).toHaveLength(6);
  });

  it("every need has a negative decayRate", () => {
    const parsed = SpeciesConfigSchema.parse(human);
    for (const need of parsed.needs) {
      expect(need.decayRate).toBeLessThan(0);
    }
  });

  it("every need has a non-empty satisfyingActions array", () => {
    const parsed = SpeciesConfigSchema.parse(human);
    for (const need of parsed.needs) {
      expect(need.satisfyingActions.length).toBeGreaterThan(0);
    }
  });

  it("every action has name (string), needDelta (number), requiredObject (string or null)", () => {
    const parsed = SpeciesConfigSchema.parse(human);
    for (const need of parsed.needs) {
      for (const action of need.satisfyingActions) {
        expect(typeof action.name).toBe("string");
        expect(action.name.length).toBeGreaterThan(0);
        expect(typeof action.needDelta).toBe("number");
        expect(
          action.requiredObject === null ||
            typeof action.requiredObject === "string",
        ).toBe(true);
      }
    }
  });

  describe("specific need configurations", () => {
    const parsed = SpeciesConfigSchema.parse(human);
    const needMap = new Map(parsed.needs.map((n) => [n.name, n]));

    it("hunger: decay -5, eat_snack +25 from fridge and cook +50 from stove", () => {
      const hunger = needMap.get("hunger")!;
      expect(hunger.decayRate).toBe(-5);
      const snack = hunger.satisfyingActions.find(
        (a) => a.name === "eat_snack",
      );
      expect(snack).toBeDefined();
      expect(snack!.needDelta).toBe(25);
      expect(snack!.requiredObject).toBe("fridge");
      const cook = hunger.satisfyingActions.find((a) => a.name === "cook");
      expect(cook).toBeDefined();
      expect(cook!.needDelta).toBe(50);
      expect(cook!.requiredObject).toBe("stove");
    });

    it("energy: decay -4, sleep action on bed", () => {
      const energy = needMap.get("energy")!;
      expect(energy.decayRate).toBe(-4);
      const sleepAction = energy.satisfyingActions.find(
        (a) => a.name === "sleep",
      );
      expect(sleepAction).toBeDefined();
      expect(sleepAction!.requiredObject).toBe("bed");
    });

    it("hygiene: decay -2, shower +50", () => {
      const hygiene = needMap.get("hygiene")!;
      expect(hygiene.decayRate).toBe(-2);
      const shower = hygiene.satisfyingActions.find((a) => a.name === "shower");
      expect(shower).toBeDefined();
      expect(shower!.needDelta).toBe(50);
    });

    it("social: decay -3, talk_casual +20 and talk_deep +30", () => {
      const social = needMap.get("social")!;
      expect(social.decayRate).toBe(-3);
      const casual = social.satisfyingActions.find(
        (a) => a.name === "talk_casual",
      );
      expect(casual).toBeDefined();
      expect(casual!.needDelta).toBe(20);
      const deep = social.satisfyingActions.find(
        (a) => a.name === "talk_deep",
      );
      expect(deep).toBeDefined();
      expect(deep!.needDelta).toBe(30);
    });

    it("fun: decay -3, TV +20, books +15, garden +10", () => {
      const fun = needMap.get("fun")!;
      expect(fun.decayRate).toBe(-3);
      const tv = fun.satisfyingActions.find((a) => a.name === "watch_tv");
      expect(tv).toBeDefined();
      expect(tv!.needDelta).toBe(20);
      const books = fun.satisfyingActions.find((a) => a.name === "read");
      expect(books).toBeDefined();
      expect(books!.needDelta).toBe(15);
      const garden = fun.satisfyingActions.find((a) => a.name === "garden");
      expect(garden).toBeDefined();
      expect(garden!.needDelta).toBe(10);
    });

    it("bladder: decay -6, toilet +100", () => {
      const bladder = needMap.get("bladder")!;
      expect(bladder.decayRate).toBe(-6);
      const toilet = bladder.satisfyingActions.find(
        (a) => a.name === "use_toilet",
      );
      expect(toilet).toBeDefined();
      expect(toilet!.needDelta).toBe(100);
      expect(toilet!.requiredObject).toBe("toilet");
    });
  });

  describe("validation rejects invalid configs", () => {
    it("rejects config with missing needs array", () => {
      const result = SpeciesConfigSchema.safeParse({ speciesName: "test" });
      expect(result.success).toBe(false);
    });

    it("rejects config with empty needs", () => {
      const result = SpeciesConfigSchema.safeParse({
        speciesName: "test",
        needs: [],
      });
      expect(result.success).toBe(false);
    });

    it("rejects need with wrong decayRate type", () => {
      const result = SpeciesConfigSchema.safeParse({
        speciesName: "test",
        needs: [
          {
            name: "hunger",
            decayRate: "fast",
            satisfyingActions: [
              { name: "eat", needDelta: 10, requiredObject: null },
            ],
          },
        ],
      });
      expect(result.success).toBe(false);
    });

    it("rejects action with missing name", () => {
      const result = SpeciesConfigSchema.safeParse({
        speciesName: "test",
        needs: [
          {
            name: "hunger",
            decayRate: -5,
            satisfyingActions: [{ needDelta: 10, requiredObject: null }],
          },
        ],
      });
      expect(result.success).toBe(false);
    });

    it("rejects config without speciesName", () => {
      const result = SpeciesConfigSchema.safeParse({
        needs: [
          {
            name: "hunger",
            decayRate: -5,
            satisfyingActions: [
              { name: "eat", needDelta: 10, requiredObject: null },
            ],
          },
        ],
      });
      expect(result.success).toBe(false);
    });
  });
});
