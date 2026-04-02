import { describe, it, expect } from "vitest";
import {
  SimEntitySchema,
  PersonalityProfileSchema,
  MoodStateSchema,
  SimMemorySchema,
  type SimEntity,
} from "../entity/index.js";

function validEntity(): SimEntity {
  return {
    id: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    species: "human",
    name: "Alice",
    personality: {
      introversion: 50,
      agreeableness: 75,
      curiosity: 80,
      neuroticism: 30,
      energy_level: 60,
    },
    needs: { hunger: 40, energy: 70, hygiene: 85, social: 55, fun: 60, bladder: 90 },
    mood: { score: 72, level: "happy" },
    memory: {
      short_term: ["saw a bird", "ate lunch"],
      long_term: ["born in spring"],
    },
    relationships: { "sim-002": "friend", "sim-003": "rival" },
    location: "town_square",
    state: "awake",
    age: 28,
    backstory: "Grew up on a farm.",
    quirks: ["hums when nervous", "collects stones"],
    schedule_tendency: "early_riser",
    appearance: "tall with red hair",
    model: "claude-sonnet-4-6",
  };
}

describe("SimEntitySchema", () => {
  it("accepts a well-formed entity", () => {
    const result = SimEntitySchema.safeParse(validEntity());
    expect(result.success).toBe(true);
  });

  it("rejects missing required fields", () => {
    const { id, ...noId } = validEntity();
    expect(SimEntitySchema.safeParse(noId).success).toBe(false);

    const { name, ...noName } = validEntity();
    expect(SimEntitySchema.safeParse(noName).success).toBe(false);

    const { personality, ...noPersonality } = validEntity();
    expect(SimEntitySchema.safeParse(noPersonality).success).toBe(false);

    const { mood, ...noMood } = validEntity();
    expect(SimEntitySchema.safeParse(noMood).success).toBe(false);

    const { memory, ...noMemory } = validEntity();
    expect(SimEntitySchema.safeParse(noMemory).success).toBe(false);

    const { state, ...noState } = validEntity();
    expect(SimEntitySchema.safeParse(noState).success).toBe(false);
  });

  it("rejects invalid state enum values", () => {
    expect(
      SimEntitySchema.safeParse({ ...validEntity(), state: "dead" }).success,
    ).toBe(false);
    expect(
      SimEntitySchema.safeParse({ ...validEntity(), state: "" }).success,
    ).toBe(false);
  });

  it("accepts all valid state values", () => {
    for (const s of ["awake", "asleep", "passed_out"]) {
      expect(
        SimEntitySchema.safeParse({ ...validEntity(), state: s }).success,
      ).toBe(true);
    }
  });
});

describe("PersonalityProfileSchema", () => {
  it("rejects trait below 0", () => {
    expect(
      PersonalityProfileSchema.safeParse({
        introversion: -1,
        agreeableness: 50,
        curiosity: 50,
        neuroticism: 50,
        energy_level: 50,
      }).success,
    ).toBe(false);
  });

  it("rejects trait above 100", () => {
    expect(
      PersonalityProfileSchema.safeParse({
        introversion: 50,
        agreeableness: 101,
        curiosity: 50,
        neuroticism: 50,
        energy_level: 50,
      }).success,
    ).toBe(false);
  });

  it("accepts boundary values 0 and 100", () => {
    expect(
      PersonalityProfileSchema.safeParse({
        introversion: 0,
        agreeableness: 100,
        curiosity: 0,
        neuroticism: 100,
        energy_level: 50,
      }).success,
    ).toBe(true);
  });
});

describe("MoodStateSchema", () => {
  it("rejects mood score below 0", () => {
    expect(
      MoodStateSchema.safeParse({ score: -1, level: "happy" }).success,
    ).toBe(false);
  });

  it("rejects mood score above 100", () => {
    expect(
      MoodStateSchema.safeParse({ score: 101, level: "happy" }).success,
    ).toBe(false);
  });

  it("rejects invalid mood level", () => {
    expect(
      MoodStateSchema.safeParse({ score: 50, level: "ecstatic" }).success,
    ).toBe(false);
  });

  it("accepts all valid mood levels", () => {
    for (const level of ["happy", "neutral", "unhappy", "miserable"]) {
      expect(MoodStateSchema.safeParse({ score: 50, level }).success).toBe(
        true,
      );
    }
  });
});

describe("SimMemorySchema", () => {
  it("rejects non-string arrays in short_term", () => {
    expect(
      SimMemorySchema.safeParse({
        short_term: [123],
        long_term: ["ok"],
      }).success,
    ).toBe(false);
  });

  it("rejects non-string arrays in long_term", () => {
    expect(
      SimMemorySchema.safeParse({
        short_term: ["ok"],
        long_term: [true],
      }).success,
    ).toBe(false);
  });

  it("accepts empty arrays", () => {
    expect(
      SimMemorySchema.safeParse({
        short_term: [],
        long_term: [],
      }).success,
    ).toBe(true);
  });
});

describe("needs validation", () => {
  it("rejects needs value below 0", () => {
    expect(
      SimEntitySchema.safeParse({
        ...validEntity(),
        needs: { hunger: -1 },
      }).success,
    ).toBe(false);
  });

  it("rejects needs value above 100", () => {
    expect(
      SimEntitySchema.safeParse({
        ...validEntity(),
        needs: { hunger: 101 },
      }).success,
    ).toBe(false);
  });

  it("accepts needs at boundary values", () => {
    expect(
      SimEntitySchema.safeParse({
        ...validEntity(),
        needs: { hunger: 0, energy: 100 },
      }).success,
    ).toBe(true);
  });
});

describe("relationships validation", () => {
  it("accepts Record<string, string>", () => {
    expect(
      SimEntitySchema.safeParse({
        ...validEntity(),
        relationships: { "sim-x": "enemy" },
      }).success,
    ).toBe(true);
  });

  it("rejects non-string relationship values", () => {
    expect(
      SimEntitySchema.safeParse({
        ...validEntity(),
        relationships: { "sim-x": 42 },
      }).success,
    ).toBe(false);
  });
});
