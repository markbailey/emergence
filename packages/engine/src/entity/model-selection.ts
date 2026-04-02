import type { PersonalityProfile, ClaudeModel } from "./entity.schema.js";

/**
 * Select a Claude model based on personality complexity.
 *
 * Simple  (curiosity <40 AND neuroticism <40 AND agreeableness >60) → haiku
 * Complex (neuroticism >60 OR (agreeableness <40 AND curiosity >60)) → opus
 * Otherwise moderate → sonnet
 */
export function selectModel(personality: PersonalityProfile): ClaudeModel {
  const { curiosity, neuroticism, agreeableness } = personality;

  // Simple personality → lightweight model
  if (curiosity < 40 && neuroticism < 40 && agreeableness > 60) {
    return "claude-haiku-4-5-20251001";
  }

  // Complex personality → most capable model
  if (neuroticism > 60 || (agreeableness < 40 && curiosity > 60)) {
    return "claude-opus-4-6";
  }

  // Moderate → balanced model
  return "claude-sonnet-4-6";
}
