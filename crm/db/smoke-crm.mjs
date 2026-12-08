import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import { createLead, getOverview, runCron } from "../../functions/_lib/crm-service.js"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")

function loadEnv(filePath) {
  const out = {}
  if (!fs.existsSync(filePath)) return out
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue
    const i = line.indexOf("=")
    if (i <= 0) continue
    let value = line.slice(i + 1)
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    out[line.slice(0, i)] = value
  }
  return out
}

const env = { ...loadEnv(path.join(root, ".env.local")), ...process.env }
const stamp = Date.now()
const overview = await getOverview(env)
console.log("org", overview.org.slug, "steps", overview.steps.length, "metrics", overview.metrics)

const created = await createLead(env, {
  organisationName: `Smoke Trust ${stamp}`,
  contactName: "Smoke Tester",
  email: `smoke.${stamp}@example.org`,
  category: "NGO",
  source: "manual",
})
console.log("created lead", created.lead.id, "jobs", created.jobsScheduled)

const cron = await runCron(env, { limit: 10 })
console.log("cron", { processed: cron.processed, sent: cron.sent, skipped: cron.skipped, failed: cron.failed })
