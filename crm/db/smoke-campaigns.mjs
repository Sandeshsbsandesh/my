import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { createCampaign, getCampaignPlannerOverview } from "../../functions/_lib/crm-campaigns.js"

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

const overview = await getCampaignPlannerOverview(process.env)
console.log("overview", overview.metrics)

const created = await createCampaign(process.env, {
  name: "Summer Sale 2027",
  brandName: "ABC Fashion",
  objective: "brand_awareness",
  platforms: ["instagram", "facebook"],
  startsOn: "2027-05-01",
  endsOn: "2027-05-31",
  budgetInr: 50000,
  targetAudience: "Age 18-35",
  assignedTeam: "Marketing Team",
})
console.log("ok", created.campaign.id, created.campaign.status, "activities", created.activities.length)
console.log(
  created.activities.map((a) => `${a.sortOrder}. ${a.title} [${a.status}]`).join("\n"),
)
