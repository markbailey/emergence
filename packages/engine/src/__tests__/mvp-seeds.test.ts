import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { SimEntitySchema } from "../entity/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
// packages/engine/src/__tests__/ → packages/engine/ → monorepo root
const engineRoot = resolve(__dirname, "../..");
const seedsDir = resolve(engineRoot, "../../data/seeds");

function readSeed(file: string) {
  const raw = readFileSync(resolve(seedsDir, file), "utf-8");
  return JSON.parse(raw);
}

const EXPECTED_NEEDS = [
  "hunger",
  "energy",
  "hygiene",
  "social",
  "fun",
  "bladder",
];

describe("MVP seed files", () => {
  const cases = [
    { file: "sim-a.json", label: "sim-a" },
    { file: "sim-b.json", label: "sim-b" },
  ] as const;

  for (const { file, label } of cases) {
    describe(label, () => {
      it("exists and validates against SimEntitySchema", () => {
        const data = readSeed(file);
        const result = SimEntitySchema.safeParse(data);
        expect(result.success).toBe(true);
      });

      it("species is human", () => {
        const data = readSeed(file);
        expect(data.species).toBe("human");
      });

      it("has all 6 required needs", () => {
        const data = readSeed(file);
        const needKeys = Object.keys(data.needs);
        for (const need of EXPECTED_NEEDS) {
          expect(needKeys).toContain(need);
        }
        expect(needKeys).toHaveLength(6);
      });

      it("has non-empty personality traits", () => {
        const data = readSeed(file);
        const traits = data.personality;
        expect(traits).toBeDefined();
        expect(Object.keys(traits).length).toBeGreaterThan(0);
        for (const val of Object.values(traits)) {
          expect(typeof val).toBe("number");
        }
      });

      it("has model field set to a valid model string", () => {
        const data = readSeed(file);
        expect(typeof data.model).toBe("string");
        expect(data.model.length).toBeGreaterThan(0);
        expect(data.model).toMatch(/^claude-/);
      });
    });
  }
});
