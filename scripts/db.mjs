// Runs a .sql file against DATABASE_URL (read from .env) inside a single transaction.
//
// Usage: node scripts/db.mjs <path-to-sql-file>
//
// Deliberately NOT using `supabase db push` — this project's remote migration history
// came from Lovable and push could try to re-run/re-reconcile old migrations. This
// script just opens one connection, BEGINs, runs the file's entire text as one query,
// COMMITs on success or ROLLBACKs on any error, and prints any rows returned.
//
// Never logs the connection string or any value that could contain the DB password.

import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { Client } from "pg";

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

const sqlPath = process.argv[2];
if (!sqlPath) {
  console.error("Usage: node scripts/db.mjs <path-to-sql-file>");
  process.exit(1);
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set in .env");
  process.exit(1);
}

const sql = readFileSync(sqlPath, "utf8");

const client = new Client({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

function printResult(result) {
  if (!result || typeof result.rowCount !== "number") return;
  console.log(`\n-- ${result.command ?? "QUERY"} (${result.rowCount} row${result.rowCount === 1 ? "" : "s"}) --`);
  if (result.rows && result.rows.length > 0) console.table(result.rows);
}

async function main() {
  await client.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(sql);
    const results = Array.isArray(result) ? result : [result];
    for (const r of results) printResult(r);
    await client.query("COMMIT");
    console.log(`\nOK: ${sqlPath} committed.`);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(`\nFAILED, rolled back: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main();
