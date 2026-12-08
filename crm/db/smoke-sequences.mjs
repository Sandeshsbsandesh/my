import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import { listSequences, getSequenceDetail, updateSequenceSteps } from "../../functions/_lib/crm-service.js"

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
const listed = await listSequences(env)
console.log(
  "sequences",
  listed.sequences.map((s) => `${s.name}${s.is_default ? " *" : ""} (${s.step_count})`).join(" | "),
)
const target = listed.sequences.find((s) => s.template_key === "short_touch") || listed.sequences[0]
const detail = await getSequenceDetail(env, target.id)
console.log("editing", detail.sequence.name, detail.steps.length, "steps")
const saved = await updateSequenceSteps(env, target.id, {
  name: detail.sequence.name,
  description: detail.sequence.description,
  steps: detail.steps.map((s, i) => ({
    stepOrder: i + 1,
    delayDays: s.delay_days,
    promptKey: s.prompt_key,
    label: s.label || s.prompt_key,
  })),
})
console.log("saved ok", saved.steps.length)
