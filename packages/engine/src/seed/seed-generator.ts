import Anthropic from "@anthropic-ai/sdk";
import { randomUUID } from "node:crypto";
import {
  SimEntitySchema,
  type SimEntity,
  selectModel,
} from "../entity/index.js";

/**
 * Generate a full sim entity from a seed description by calling Claude.
 *
 * @param seed    - free-text description that steers character generation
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
    messages: [
      {
        role: "user",
        content: `Generate a sim character profile as JSON based on this seed: "${seed}"

The character is a ${species}. Return ONLY valid JSON with these exact fields:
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
  "mood": { "score": 50-80, "level": "happy" or "neutral" },
  "quirks": ["quirk1", "quirk2", "quirk3"],
  "schedule_tendency": "description of daily schedule preference",
  "appearance": "physical appearance description"
}`,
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

  const parsed = JSON.parse(jsonText);

  // Build the full entity with defaults and computed fields
  const entity = {
    id: randomUUID(),
    species,
    ...parsed,
    memory: { short_term: [], long_term: [] },
    relationships: {},
    location: "home",
    state: "awake" as const,
    model: selectModel(parsed.personality),
  };

  return SimEntitySchema.parse(entity);
}
