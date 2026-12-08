import { readFileSync, writeFileSync } from "node:fs"

const path = "src/components/creators/CreatorsModules.tsx"
let s = readFileSync(path, "utf8")
s = s.replace(/\nfunction InfluencerHubPanel\([\s\S]*?\n\}\n\nfunction BoostPrPanel/, "\nfunction BoostPrPanel")
s = s.replace(/\n  DEMO_INFLUENCERS,\n/, "\n")
s = s.replace(
  '{moduleId === "influencer-hub" ? <InfluencerHubPanel state={state} commit={commit} /> : null}',
  '{moduleId === "influencer-hub" ? <InfluencerHub /> : null}',
)
writeFileSync(path, s)
console.log("patched CreatorsModules.tsx")
