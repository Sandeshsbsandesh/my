import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import { neon } from "@neondatabase/serverless"
import { runCron } from "../../functions/_lib/crm-service.js"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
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

const env = { ...parseEnv(fs.readFileSync(path.join(root, ".env.local"), "utf8")), ...process.env }
const sql = neon(env.DATABASE_URL_UNPOOLED || env.DATABASE_URL)

const leads = await sql`
  select l.id, l.organisation_name, c.email
  from leads l
  join lead_contacts c on c.lead_id = l.id and c.is_primary = true
  where lower(c.email) = 'sandeshsb0219@gmail.com'
  limit 1
`
if (!leads[0]) {
  console.log("Lead not found")
  process.exit(1)
}

const due = await sql`
  update scheduled_jobs
  set scheduled_at = now(), status = 'pending', last_error = null, updated_at = now()
  where lead_id = ${leads[0].id}
    and status = 'pending'
    and id = (
      select id from scheduled_jobs
      where lead_id = ${leads[0].id} and status = 'pending'
      order by scheduled_at asc
      limit 1
    )
  returning id, scheduled_at
`
console.log("lead", leads[0])
console.log("due job", due[0])

const result = await runCron(env, { limit: 5 })
console.log(JSON.stringify(result, null, 2))
