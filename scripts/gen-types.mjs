// Regenerates src/integrations/supabase/types.ts for the orbyt schema, using
// `supabase gen types typescript --db-url ... --schema orbyt`.
//
// DATABASE_URL is loaded from .env the same way db.mjs does and is never printed: the
// CLI's stdout (the generated TypeScript) is written straight to the target file, and
// any error message is redacted (the literal connection string string-replaced out)
// before being logged.
//
// Usage: node scripts/gen-types.mjs

import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { execFileSync } from "node:child_process";

function loadEnvFile(envPath) {
  if (!existsSync(envPath)) return;
  const text = readFileSync(envPath, "utf8");
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadEnvFile(path.join(__dirname, "..", ".env"));

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set in .env");
  process.exit(1);
}

const outPath = path.join(__dirname, "..", "src", "integrations", "supabase", "types.ts");

function redact(text) {
  return String(text).split(databaseUrl).join("<DATABASE_URL redacted>");
}

try {
  const output = execFileSync(
    "npx",
    ["supabase", "gen", "types", "typescript", `--remote=${databaseUrl}`, "--schema", "orbyt"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], shell: true, timeout: 60000 },
  );
  writeFileSync(outPath, output);
  console.log(`OK: wrote ${output.length} bytes to src/integrations/supabase/types.ts`);
} catch (err) {
  console.error(`FAILED:\n${redact(err.stderr || err.message || err)}`);
  process.exitCode = 1;
}
