import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { neon } from "@neondatabase/serverless"

const root = join(dirname(fileURLToPath(import.meta.url)), "../..")
for (const file of [".env.local", ".env"]) {
  try {
    for (const line of readFileSync(join(root, file), "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
      if (!m || process.env[m[1]]) continue
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "")
    }
  } catch {
    /* optional */
  }
}

const url = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL
if (!url) {
  console.error("DATABASE_URL missing")
  process.exit(1)
}

const sql = neon(url)
const file = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "007_lead_owner_notes.sql"), "utf8")
const statements = file
  .split(/;\s*\n/)
  .map((s) => s.replace(/--[^\n]*/g, "").trim())
  .filter(Boolean)

for (const statement of statements) {
  try {
    await sql.query(statement)
    console.log("ok:", statement.slice(0, 72).replace(/\s+/g, " "))
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    // Re-adding the same FK after DROP is fine; ignore duplicate.
    if (/already exists/i.test(message)) {
      console.log("skip:", message)
      continue
    }
    throw err
  }
}
console.log("007_lead_owner_notes applied")
