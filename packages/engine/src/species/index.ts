export {
  SatisfyingActionSchema,
  NeedSchema,
  SpeciesConfigSchema,
  type SatisfyingAction,
  type Need,
  type SpeciesConfig,
} from "./species.schema.js";

import { SpeciesConfigSchema, type SpeciesConfig } from "./species.schema.js";
import humanSpeciesJson from "./human.species.json" with { type: "json" };

export function loadHumanSpecies(): SpeciesConfig {
  return SpeciesConfigSchema.parse(humanSpeciesJson);
}
