// Exports a fixed list of orbyt-schema tables to backups/<timestamp>/orbyt_<table>.json.
// Read-only: every statement is a plain SELECT, nothing is written to the database.
//
// Usage: node scripts/backup-orbyt.mjs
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

const TABLES = [
  "users",
  "projects",
  "project_members",
  "connections",
  "notifications",
  "ratings",
  "project_reviews",
  "skills",
  "user_skills",
  "project_skills",
];

const client = new Client({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

async function main() {
  await client.connect();
  try {
    await client.query("SET search_path = orbyt, public");

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const outDir = path.join(__dirname, "..", "backups", timestamp);
    mkdirSync(outDir, { recursive: true });

    for (const table of TABLES) {
      const result = await client.query(`SELECT * FROM ${table}`);
      const outPath = path.join(outDir, `orbyt_${table}.json`);
      writeFileSync(outPath, JSON.stringify(result.rows, null, 2));
      console.log(
        `orbyt.${table}: ${result.rowCount} row${result.rowCount === 1 ? "" : "s"} -> backups/${timestamp}/orbyt_${table}.json`,
      );
    }

    console.log(`\nOK: backed up ${TABLES.length} orbyt tables to backups/${timestamp}/`);
  } finally {
    await client.end();
  }
}

main();
