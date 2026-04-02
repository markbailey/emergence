export {
  SatisfyingActionSchema,
  NeedSchema,
  SpeciesConfigSchema,
  type SatisfyingAction,
  type Need,
  type SpeciesConfig,
} from "./species.schema.js";

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SpeciesConfigSchema, type SpeciesConfig } from "./species.schema.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const humanSpeciesJson = JSON.parse(
  readFileSync(resolve(__dirname, "human.species.json"), "utf-8"),
);

let cachedHumanSpecies: SpeciesConfig | null = null;

export function loadHumanSpecies(): SpeciesConfig {
  if (!cachedHumanSpecies) {
    cachedHumanSpecies = SpeciesConfigSchema.parse(humanSpeciesJson);
  }
  return cachedHumanSpecies;
}
