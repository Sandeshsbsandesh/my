import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import { neon } from "@neondatabase/serverless"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const envPath = path.join(root, ".env.local")

function parseEnv(raw) {
  const out = {}
  for (const line of raw.split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue
    const i = line.indexOf("=")
    if (i <= 0) continue
    let value = line.slice(i + 1)
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    out[line.slice(0, i)] = value
  }
  return out
}

const env = parseEnv(fs.readFileSync(envPath, "utf8"))
const sql = neon(env.DATABASE_URL_UNPOOLED || env.DATABASE_URL)

const statements = [
  `ALTER TABLE followup_sequences ADD COLUMN IF NOT EXISTS template_key text`,
  `ALTER TABLE followup_sequences ADD COLUMN IF NOT EXISTS is_default boolean NOT NULL DEFAULT false`,
  `ALTER TABLE sequence_steps ADD COLUMN IF NOT EXISTS label text`,
  `CREATE UNIQUE INDEX IF NOT EXISTS followup_sequences_org_template_uidx ON followup_sequences (organization_id, template_key) WHERE template_key IS NOT NULL`,
  `CREATE UNIQUE INDEX IF NOT EXISTS followup_sequences_one_default_uidx ON followup_sequences (organization_id) WHERE is_default = true`,
]

for (const statement of statements) {
  await sql.query(statement)
  console.log("ok:", statement.slice(0, 60))
}
console.log("002_sequence_templates applied")
