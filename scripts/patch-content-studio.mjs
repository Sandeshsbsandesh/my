import { readFileSync, writeFileSync } from "node:fs"

const path = "src/components/creators/CreatorsModules.tsx"
let s = readFileSync(path, "utf8")

if (!s.includes('import { InfluencerHub }')) {
  throw new Error("unexpected CreatorsModules import block")
}
if (!s.includes('import { ContentStudio }')) {
  s = s.replace(
    'import { InfluencerHub } from "./InfluencerHub"',
    'import { InfluencerHub } from "./InfluencerHub"\nimport { ContentStudio } from "./ContentStudio"',
  )
}

s = s.replace(/\nfunction ContentStudioPanel\([\s\S]*?\n\}\n\nfunction PublisherPanel/, "\nfunction PublisherPanel")
s = s.replace(
  '{moduleId === "content-studio" ? <ContentStudioPanel state={state} commit={commit} /> : null}',
  '{moduleId === "content-studio" ? <ContentStudio /> : null}',
)

writeFileSync(path, s)
console.log("patched Content Studio wiring")
