import { describe, it, expect } from "vitest";
import { selectModel } from "../entity/model-selection.js";
import type { PersonalityProfile } from "../entity/index.js";

/** Helper: builds a full PersonalityProfile with defaults you can override. */
function profile(
  overrides: Partial<PersonalityProfile> = {},
): PersonalityProfile {
  return {
    introversion: 50,
    agreeableness: 50,
    curiosity: 50,
    neuroticism: 50,
    energy_level: 50,
    ...overrides,
  };
}

describe("selectModel", () => {
  // --- simple → claude-haiku-4-5-20251001 ---
  it("returns haiku for a clearly simple personality", () => {
    const p = profile({ curiosity: 20, neuroticism: 15, agreeableness: 80 });
    expect(selectModel(p)).toBe("claude-haiku-4-5-20251001");
  });

  // --- complex via high neuroticism → claude-opus-4-6 ---
  it("returns opus when neuroticism is high", () => {
    const p = profile({ neuroticism: 75 });
    expect(selectModel(p)).toBe("claude-opus-4-6");
  });

  // --- complex via low agreeableness + high curiosity → claude-opus-4-6 ---
  it("returns opus when agreeableness is low and curiosity is high", () => {
    const p = profile({ agreeableness: 30, curiosity: 70, neuroticism: 40 });
    expect(selectModel(p)).toBe("claude-opus-4-6");
  });

  // --- moderate → claude-sonnet-4-6 ---
  it("returns sonnet for a moderate (middle-of-road) personality", () => {
    const p = profile(); // all 50s
    expect(selectModel(p)).toBe("claude-sonnet-4-6");
  });

  // --- boundary: curiosity exactly 40 is NOT <40, so not simple ---
  it("does not classify as simple when curiosity is exactly 40", () => {
    const p = profile({ curiosity: 40, neuroticism: 15, agreeableness: 80 });
    expect(selectModel(p)).not.toBe("claude-haiku-4-5-20251001");
    // neuroticism 15 is not >60, agreeableness 80 is not <40, curiosity 40 is not >60
    // → moderate
    expect(selectModel(p)).toBe("claude-sonnet-4-6");
  });

  // --- boundary: neuroticism exactly 60 is NOT >60, so not complex via that path ---
  it("does not classify as complex when neuroticism is exactly 60", () => {
    const p = profile({ neuroticism: 60 });
    expect(selectModel(p)).not.toBe("claude-opus-4-6");
    // curiosity 50 not <40, neuroticism 60 not <40, agreeableness 50 not >60 → not simple
    // neuroticism 60 not >60, agreeableness 50 not <40 → not complex
    // → moderate
    expect(selectModel(p)).toBe("claude-sonnet-4-6");
  });

  // --- boundary: agreeableness exactly 60 is NOT >60, so not simple ---
  it("does not classify as simple when agreeableness is exactly 60", () => {
    const p = profile({ curiosity: 20, neuroticism: 15, agreeableness: 60 });
    expect(selectModel(p)).not.toBe("claude-haiku-4-5-20251001");
    // neuroticism 15 not >60, agreeableness 60 not <40 and curiosity 20 not >60 → not complex
    // → moderate
    expect(selectModel(p)).toBe("claude-sonnet-4-6");
  });
});
