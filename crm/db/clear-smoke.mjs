import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import { neon } from "@neondatabase/serverless"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const env = Object.fromEntries(
  fs
    .readFileSync(path.join(root, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const i = line.indexOf("=")
      let value = line.slice(i + 1)
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1)
      }
      return [line.slice(0, i), value]
    }),
)

const sql = neon(env.DATABASE_URL_UNPOOLED || env.DATABASE_URL)
const deleted = await sql`
  delete from leads
  where organisation_name like 'Smoke Trust %'
     or id in (
       select lead_id from lead_contacts where email like 'smoke.%@example.org'
     )
  returning id, organisation_name
`
console.log("deleted", deleted)
const counts = await sql`
  select
    (select count(*)::int from leads) as leads,
    (select count(*)::int from scheduled_jobs where status = 'pending') as jobs,
    (select count(*)::int from lead_activities) as activities
`
console.log(counts[0])
