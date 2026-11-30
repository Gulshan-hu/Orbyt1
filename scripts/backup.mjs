// Exports every base table in the live "public" schema to
// backups/<timestamp>/<table>.json — a read-only snapshot taken before Phase A ever
// applies anything. Table list is discovered from information_schema, not hardcoded,
// so nothing gets missed.
//
// Usage: node scripts/backup.mjs
//
// Never logs the connection string or any value that could contain the DB password.

import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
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

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set in .env");
  process.exit(1);
}

function timestamp() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

// rejectUnauthorized: false — Supabase's pooler presents a cert chain Node doesn't
// trust by default; the connection is still encrypted, just not verified against a
// CA. Accepted tradeoff, confirmed with the user, since this is a known/trusted
// Supabase hostname, not an arbitrary one.
const client = new Client({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

async function main() {
  await client.connect();
  const outDir = path.join(__dirname, "..", "backups", timestamp());

  try {
    await client.query("BEGIN");
    await client.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ");

    const { rows: tables } = await client.query(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
       ORDER BY table_name`,
    );

    mkdirSync(outDir, { recursive: true });

    for (const { table_name } of tables) {
      const { rows } = await client.query(`SELECT * FROM public."${table_name}"`);
      writeFileSync(path.join(outDir, `${table_name}.json`), JSON.stringify(rows, null, 2));
      console.log(
        `${table_name}: ${rows.length} row${rows.length === 1 ? "" : "s"} -> backups/${path.basename(outDir)}/${table_name}.json`,
      );
    }

    await client.query("COMMIT");
    console.log(`\nOK: backed up ${tables.length} tables to backups/${path.basename(outDir)}/`);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(`\nFAILED, rolled back: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main();
