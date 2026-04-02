import { z } from "zod";

export const SatisfyingActionSchema = z.object({
  name: z.string().min(1),
  needDelta: z.number(),
  requiredObject: z.string().nullable(),
});

export const NeedSchema = z.object({
  name: z.string().min(1),
  decayRate: z.number().negative(),
  satisfyingActions: z.array(SatisfyingActionSchema).nonempty(),
});

export const SpeciesConfigSchema = z.object({
  speciesName: z.string().min(1),
  needs: z.array(NeedSchema).nonempty(),
});

export type SatisfyingAction = z.infer<typeof SatisfyingActionSchema>;
export type Need = z.infer<typeof NeedSchema>;
export type SpeciesConfig = z.infer<typeof SpeciesConfigSchema>;
