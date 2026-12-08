import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import pg from "pg"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const envPath = path.join(root, ".env.local")
const sqlPath = path.join(root, "crm/db/001_init.sql")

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

const url = env.DATABASE_URL_UNPOOLED || env.DATABASE_URL
if (!url) throw new Error("Missing DATABASE_URL_UNPOOLED / DATABASE_URL in .env.local")

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } })
await client.connect()
await client.query(fs.readFileSync(sqlPath, "utf8"))
const tables = await client.query(
  "select table_name from information_schema.tables where table_schema = 'public' order by table_name",
)
const orgs = await client.query("select slug, name from organizations order by created_at")
console.log("tables:", tables.rows.map((r) => r.table_name).join(", "))
console.log("orgs:", orgs.rows)
await client.end()
