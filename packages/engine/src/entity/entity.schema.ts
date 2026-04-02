import { z } from "zod";

/** Known Claude model identifiers. */
export const CLAUDE_MODELS = [
  "claude-haiku-4-5-20251001",
  "claude-sonnet-4-6",
  "claude-opus-4-6",
] as const;
export type ClaudeModel = (typeof CLAUDE_MODELS)[number];

/** Personality traits, each 0-100 integer. */
export const PersonalityProfileSchema = z.object({
  introversion: z.number().int().min(0).max(100),
  agreeableness: z.number().int().min(0).max(100),
  curiosity: z.number().int().min(0).max(100),
  neuroticism: z.number().int().min(0).max(100),
  energy_level: z.number().int().min(0).max(100),
});
export type PersonalityProfile = z.infer<typeof PersonalityProfileSchema>;

/**
 * Mood: numeric score 0-100 plus categorical level.
 *
 * `score` and `level` are independent dimensions:
 * - `score` provides numeric granularity (0-100).
 * - `level` is a categorical label ("happy" | "neutral" | "unhappy" | "miserable").
 *
 * They are not required to be consistent (e.g., score 5 + level "happy" is valid).
 * This is intentional: Claude sets both independently, and Zod validates types/ranges only.
 */
export const MoodStateSchema = z.object({
  score: z.number().min(0).max(100),
  level: z.enum(["happy", "neutral", "unhappy", "miserable"]),
});
export type MoodState = z.infer<typeof MoodStateSchema>;

/** Short-term and long-term memory banks. */
export const SimMemorySchema = z.object({
  short_term: z.string().array(),
  long_term: z.string().array(),
});
export type SimMemory = z.infer<typeof SimMemorySchema>;

/** Full sim entity schema. */
export const SimEntitySchema = z.object({
  id: z.string().uuid(),
  species: z.string(),
  name: z.string(),
  personality: PersonalityProfileSchema,
  // Needs keys are intentionally not validated against species config at schema level.
  // Cross-schema validation (ensuring entity needs match species-defined needs) is
  // deferred to simulation runtime to allow flexibility across different species.
  needs: z.record(z.string(), z.number().min(0).max(100)),
  mood: MoodStateSchema,
  memory: SimMemorySchema,
  relationships: z.record(z.string(), z.string()),
  location: z.string(),
  state: z.enum(["awake", "asleep", "passed_out"]),
  age: z.number().int().nonnegative(),
  backstory: z.string(),
  quirks: z.string().array(),
  schedule_tendency: z.string(),
  appearance: z.string(),
  model: z.enum(CLAUDE_MODELS),
});
export type SimEntity = z.infer<typeof SimEntitySchema>;
