import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { neon } from "@neondatabase/serverless"

const root = join(dirname(fileURLToPath(import.meta.url)), "../..")
const envPath = join(root, ".env")
try {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (!m || process.env[m[1]]) continue
    process.env[m[1]] = m[2].replace(/^["']|["']$/g, "")
  }
} catch {
  /* optional */
}

const url = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL
if (!url) {
  console.error("DATABASE_URL missing")
  process.exit(1)
}

const sql = neon(url)
const statements = [
  `ALTER TABLE followup_sequences ADD COLUMN IF NOT EXISTS graph_json jsonb NOT NULL DEFAULT '{}'::jsonb`,
  `ALTER TABLE followup_sequences ADD COLUMN IF NOT EXISTS rules_json jsonb NOT NULL DEFAULT '{}'::jsonb`,
]

for (const statement of statements) {
  await sql.query(statement)
  console.log("ok:", statement.slice(0, 72))
}
console.log("005_sequence_graph applied")
