import Anthropic from "@anthropic-ai/sdk";
import { randomUUID } from "node:crypto";
import {
  SimEntitySchema,
  PersonalityProfileSchema,
  type SimEntity,
  selectModel,
} from "../entity/index.js";

/**
 * Generate a full sim entity from a seed description by calling Claude.
 *
 * @param seed    - Short text description of the sim. Untrusted input is safe:
 *                   the seed is interpolated into the user message only (never system),
 *                   and Claude's response is validated through Zod before use.
 * @param species - the species of the sim entity
 * @param client  - optional Anthropic client (pass a mock for tests)
 */
export async function generateSimFromSeed(
  seed: string,
  species: string,
  client?: Anthropic,
): Promise<SimEntity> {
  const anthropic = client ?? new Anthropic();

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2048,
    system: `You generate sim character profiles. Return ONLY valid JSON with these exact fields:
{
  "name": "full name",
  "age": number,
  "backstory": "2-3 sentence backstory",
  "personality": {
    "introversion": 0-100,
    "agreeableness": 0-100,
    "curiosity": 0-100,
    "neuroticism": 0-100,
    "energy_level": 0-100
  },
  "needs": {
    "hunger": 50-100,
    "energy": 50-100,
    "hygiene": 50-100,
    "social": 50-100,
    "fun": 50-100,
    "bladder": 50-100
  },
  "mood": { "score": 50-80, "level": "happy" | "neutral" | "unhappy" | "miserable" },
  "quirks": ["quirk1", "quirk2", "quirk3"],
  "schedule_tendency": "description of daily schedule preference",
  "appearance": "physical appearance description"
}`,
    messages: [
      {
        role: "user",
        content: `Seed: ${seed}\nSpecies: ${species}`,
      },
    ],
  });

  // Extract JSON from response
  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("No text in response");
  }

  // Strip markdown code fences if present
  let jsonText = textBlock.text.trim();
  if (jsonText.startsWith("```")) {
    jsonText = jsonText.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }

  let parsed: Record<string, unknown>;
  try {
    const raw: unknown = JSON.parse(jsonText);
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      const rawType = Array.isArray(raw) ? "array" : raw === null ? "null" : typeof raw;
      throw new Error("Expected JSON object from Claude, got " + rawType);
    }
    parsed = raw as Record<string, unknown>;
  } catch (e) {
    throw new Error(
      e instanceof Error && e.message.startsWith("Expected JSON object")
        ? e.message
        : "Failed to parse Claude response as JSON: " +
          (e instanceof Error ? e.message : String(e)),
    );
  }

  // Exclude id/species from parsed — Claude must not override these
  const { id: _id, species: _species, ...safeFields } = parsed;

  // Parse personality through Zod for type safety before selectModel
  const personality = PersonalityProfileSchema.parse(safeFields.personality);

  // Build the full entity with defaults and computed fields
  const entity = {
    ...safeFields,
    id: randomUUID(),
    species,
    memory: { short_term: [], long_term: [] },
    relationships: {},
    location: "home",
    state: "awake" as const,
    model: selectModel(personality),
  };

  return SimEntitySchema.parse(entity);
}
