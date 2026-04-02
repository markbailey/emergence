import { describe, it, expect, vi } from "vitest";
import { generateSimFromSeed } from "../seed/index.js";
import { SimEntitySchema } from "../entity/index.js";

/** Helper: builds a valid Claude API response with the given JSON text. */
function mockResponse(json: object) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(json) }],
  };
}

/** A valid sim profile as Claude would return it. */
function validProfile(overrides: Record<string, unknown> = {}) {
  return {
    name: "Zara Nightshade",
    age: 34,
    backstory: "Born in a coastal village, Zara became a wandering herbalist.",
    personality: {
      introversion: 70,
      agreeableness: 55,
      curiosity: 80,
      neuroticism: 30,
      energy_level: 60,
    },
    needs: {
      hunger: 75,
      energy: 80,
      hygiene: 90,
      social: 60,
      fun: 70,
      bladder: 85,
    },
    mood: { score: 65, level: "happy" },
    quirks: ["talks to plants", "hums while cooking", "collects odd stones"],
    schedule_tendency:
      "Early riser, prefers mornings for work, evenings for socialising.",
    appearance: "Tall with silver-streaked dark hair and green eyes.",
    ...overrides,
  };
}

/** Creates a mock Anthropic client whose messages.create resolves to the given value. */
function mockClient(resolvedValue: unknown) {
  return {
    messages: {
      create: vi.fn().mockResolvedValue(resolvedValue),
    },
  } as any;
}

describe("generateSimFromSeed", () => {
  it("returns a valid SimEntity from a well-formed Claude response", async () => {
    const profile = validProfile();
    const client = mockClient(mockResponse(profile));

    const entity = await generateSimFromSeed(
      "wandering herbalist",
      "human",
      client,
    );

    // Must conform to schema
    expect(() => SimEntitySchema.parse(entity)).not.toThrow();

    // Fields from Claude response
    expect(entity.name).toBe("Zara Nightshade");
    expect(entity.age).toBe(34);
    expect(entity.backstory).toContain("herbalist");
    expect(entity.quirks).toHaveLength(3);
    expect(entity.appearance).toContain("silver-streaked");

    // Defaults filled by the generator
    expect(entity.memory).toEqual({ short_term: [], long_term: [] });
    expect(entity.relationships).toEqual({});
    expect(entity.location).toBe("home");
    expect(entity.state).toBe("awake");

    // UUID-like id
    expect(entity.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it("passes seed and species into the user message", async () => {
    const client = mockClient(mockResponse(validProfile()));

    await generateSimFromSeed("grumpy wizard", "elf", client);

    const call = client.messages.create.mock.calls[0][0];
    const userMsg: string = call.messages[0].content;
    expect(userMsg).toContain("grumpy wizard");
    expect(userMsg).toContain("elf");
    // Format instructions live in the system message, not user message
    expect(call.system).toBeDefined();
  });

  it("species is set on the returned entity", async () => {
    const client = mockClient(mockResponse(validProfile()));

    const entity = await generateSimFromSeed("seed", "android", client);

    expect(entity.species).toBe("android");
  });

  it("throws when Claude returns invalid/incomplete JSON", async () => {
    const incomplete = { name: "Missing Fields" }; // missing most required fields
    const client = mockClient(mockResponse(incomplete));

    await expect(
      generateSimFromSeed("seed", "human", client),
    ).rejects.toThrow();
  });

  it("throws when Claude response contains no text block", async () => {
    const client = mockClient({ content: [] });

    await expect(generateSimFromSeed("seed", "human", client)).rejects.toThrow(
      "No text in response",
    );
  });

  it("throws descriptive error when Claude response text is not valid JSON", async () => {
    const client = mockClient({
      content: [{ type: "text", text: "not json at all" }],
    });

    await expect(
      generateSimFromSeed("seed", "human", client),
    ).rejects.toThrow("Failed to parse Claude response as JSON:");
  });

  it("throws when Claude response parses as a non-object (null, array, string)", async () => {
    const nullClient = mockClient({
      content: [{ type: "text" as const, text: "null" }],
    });
    await expect(
      generateSimFromSeed("seed", "human", nullClient),
    ).rejects.toThrow("Expected JSON object from Claude, got null");

    const arrayClient = mockClient({
      content: [{ type: "text" as const, text: "[1, 2, 3]" }],
    });
    await expect(
      generateSimFromSeed("seed", "human", arrayClient),
    ).rejects.toThrow("Expected JSON object from Claude, got array");

    const stringClient = mockClient({
      content: [{ type: "text" as const, text: '"just a string"' }],
    });
    await expect(
      generateSimFromSeed("seed", "human", stringClient),
    ).rejects.toThrow("Expected JSON object from Claude, got string");
  });

  it("strips markdown code fences from Claude response", async () => {
    const profile = validProfile();
    const fenced = "```json\n" + JSON.stringify(profile) + "\n```";
    const client = mockClient({
      content: [{ type: "text" as const, text: fenced }],
    });

    const entity = await generateSimFromSeed("seed", "human", client);

    expect(() => SimEntitySchema.parse(entity)).not.toThrow();
    expect(entity.name).toBe("Zara Nightshade");
  });

  it("strips bare code fences (no language tag) from Claude response", async () => {
    const profile = validProfile();
    const fenced = "```\n" + JSON.stringify(profile) + "\n```";
    const client = mockClient({
      content: [{ type: "text" as const, text: fenced }],
    });

    const entity = await generateSimFromSeed("seed", "human", client);

    expect(entity.name).toBe("Zara Nightshade");
  });

  it("does not let Claude override id or species via response fields", async () => {
    const profile = validProfile({
      id: "evil-id",
      species: "alien",
    });
    const client = mockClient(mockResponse(profile));

    const entity = await generateSimFromSeed("seed", "human", client);

    expect(entity.species).toBe("human");
    expect(entity.id).not.toBe("evil-id");
    expect(entity.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  // --- Model assignment tests ---

  it("assigns haiku model for simple personality", async () => {
    // Simple: curiosity <40, neuroticism <40, agreeableness >60
    const profile = validProfile({
      personality: {
        introversion: 50,
        agreeableness: 80,
        curiosity: 20,
        neuroticism: 15,
        energy_level: 50,
      },
    });
    const client = mockClient(mockResponse(profile));

    const entity = await generateSimFromSeed("gentle soul", "human", client);

    expect(entity.model).toBe("claude-haiku-4-5-20251001");
  });

  it("assigns opus model for complex personality (high neuroticism)", async () => {
    const profile = validProfile({
      personality: {
        introversion: 50,
        agreeableness: 50,
        curiosity: 50,
        neuroticism: 75,
        energy_level: 50,
      },
    });
    const client = mockClient(mockResponse(profile));

    const entity = await generateSimFromSeed(
      "tortured artist",
      "human",
      client,
    );

    expect(entity.model).toBe("claude-opus-4-6");
  });

  it("assigns sonnet model for moderate personality", async () => {
    // All 50s → moderate → sonnet
    const profile = validProfile({
      personality: {
        introversion: 50,
        agreeableness: 50,
        curiosity: 50,
        neuroticism: 50,
        energy_level: 50,
      },
    });
    const client = mockClient(mockResponse(profile));

    const entity = await generateSimFromSeed("average person", "human", client);

    expect(entity.model).toBe("claude-sonnet-4-6");
  });
});
