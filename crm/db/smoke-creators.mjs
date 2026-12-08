import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { getCreatorsWorkspaceOverview, saveBrandKit } from "../../functions/_lib/crm-creators.js"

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

const saved = await saveBrandKit(process.env, {
  brandName: "ABC Fashion",
  primaryColor: "#f04420",
  tone: "Warm and bold",
  audience: "Age 18-35",
})
console.log("brand", saved.brandKit.brandName)

const overview = await getCreatorsWorkspaceOverview(process.env)
console.log("usage", overview.usage)
console.log("analytics keys", Object.keys(overview.analytics).length)
