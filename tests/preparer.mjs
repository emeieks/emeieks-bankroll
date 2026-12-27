// Prépare les fichiers du site pour les tests (Node ne lit pas le JSX directement)
import { build } from "esbuild";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
const racine = resolve(import.meta.dirname, "..");
export async function charger(code, format = "esm") {
  const dir = mkdtempSync(join(racine, "tests", ".tmp-"));
  process.on("exit", () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
  const entree = join(dir, "entree.jsx"), sortie = join(dir, format === "esm" ? "sortie.mjs" : "sortie.js");
  writeFileSync(entree, code);
  await build({ entryPoints: [entree], outfile: sortie, bundle: true, format, platform: "browser", logLevel: "error",
    define: { "process.env.NODE_ENV": '"production"' }, nodePaths: [join(racine, "node_modules")] });
  return sortie;
}
