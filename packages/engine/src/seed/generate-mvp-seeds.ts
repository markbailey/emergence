import { writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { generateSimFromSeed } from "./seed-generator.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
// packages/engine/src/seed/ → packages/engine/ → monorepo root
const engineRoot = resolve(__dirname, "../..");
const seedsDir = resolve(engineRoot, "../../data/seeds");

const seeds = [
  {
    file: "sim-a.json",
    seed: "Late-20s extroverted gamer who stays up all night and is terrible at cooking",
  },
  {
    file: "sim-b.json",
    seed: "Early-30s tidy morning person who reads constantly and gets passive-aggressive about messes",
  },
];

async function main() {
  mkdirSync(seedsDir, { recursive: true });
  for (const { file, seed } of seeds) {
    console.log(`Generating ${file}...`);
    const sim = await generateSimFromSeed(seed, "human");
    writeFileSync(resolve(seedsDir, file), JSON.stringify(sim, null, 2) + "\n");
    console.log(`  → ${sim.name} (model: ${sim.model})`);
  }
  console.log("Done!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
