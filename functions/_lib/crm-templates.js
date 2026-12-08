/** Marketing-standard follow-up sequence templates */

export const SEQUENCE_TEMPLATES = [
  {
    key: "ngo_outreach",
    name: "NGO outreach",
    category: "Nonprofit",
    description: "Intro → value → proof → demo → nurture for NGOs, trusts and foundations.",
    steps: [
      { order: 1, delayDays: 0, promptKey: "intro", label: "Warm introduction" },
      { order: 2, delayDays: 2, promptKey: "followup_1", label: "Context follow-up" },
      { order: 3, delayDays: 5, promptKey: "features", label: "Share product features" },
      { order: 4, delayDays: 8, promptKey: "success_story", label: "Peer success story" },
      { order: 5, delayDays: 12, promptKey: "demo", label: "Ask for a demonstration" },
      { order: 6, delayDays: 20, promptKey: "final", label: "Final polite follow-up" },
      { order: 7, delayDays: 30, promptKey: "nurture", label: "Long-term nurture" },
    ],
  },
  {
    key: "b2b_cold",
    name: "B2B cold outreach",
    category: "Sales",
    description: "Short modern cold cadence — problem, proof, soft CTA. Current SDR standard.",
    steps: [
      { order: 1, delayDays: 0, promptKey: "intro", label: "Problem-led opener" },
      { order: 2, delayDays: 3, promptKey: "value_bump", label: "Value bump + insight" },
      { order: 3, delayDays: 7, promptKey: "social_proof", label: "Social proof" },
      { order: 4, delayDays: 12, promptKey: "breakup", label: "Break-up / permission close" },
    ],
  },
  {
    key: "demo_nurture",
    name: "Demo nurture",
    category: "Sales",
    description: "For leads who showed interest but haven’t booked — reminder heavy, low pressure.",
    steps: [
      { order: 1, delayDays: 0, promptKey: "demo_invite", label: "Demo invitation" },
      { order: 2, delayDays: 2, promptKey: "demo_reminder", label: "Calendar reminder" },
      { order: 3, delayDays: 5, promptKey: "features", label: "Feature highlight" },
      { order: 4, delayDays: 9, promptKey: "case_study", label: "Relevant case study" },
      { order: 5, delayDays: 14, promptKey: "final", label: "Last demo ask" },
    ],
  },
  {
    key: "exhibition",
    name: "Exhibition / event follow-up",
    category: "Events",
    description: "Post-event sequence while the meeting is still warm.",
    steps: [
      { order: 1, delayDays: 0, promptKey: "event_thanks", label: "Thanks for meeting us" },
      { order: 2, delayDays: 2, promptKey: "recap", label: "Recap + next step" },
      { order: 3, delayDays: 5, promptKey: "assets", label: "Send brochure / deck" },
      { order: 4, delayDays: 10, promptKey: "demo", label: "Book a walkthrough" },
      { order: 5, delayDays: 18, promptKey: "nurture", label: "Stay in touch" },
    ],
  },
  {
    key: "reengagement",
    name: "Re-engagement / win-back",
    category: "Lifecycle",
    description: "For quiet leads — check-in, new value, then graceful exit.",
    steps: [
      { order: 1, delayDays: 0, promptKey: "check_in", label: "Friendly check-in" },
      { order: 2, delayDays: 4, promptKey: "whats_new", label: "What’s new" },
      { order: 3, delayDays: 9, promptKey: "offer", label: "Helpful offer" },
      { order: 4, delayDays: 16, promptKey: "breakup", label: "Permission to close loop" },
    ],
  },
  {
    key: "csr_partnership",
    name: "CSR / partnership intro",
    category: "Nonprofit",
    description: "Partnership-led cadence for CSR cells and grant partners.",
    steps: [
      { order: 1, delayDays: 0, promptKey: "partner_intro", label: "Partnership introduction" },
      { order: 2, delayDays: 3, promptKey: "alignment", label: "Mission alignment" },
      { order: 3, delayDays: 7, promptKey: "impact", label: "Impact metrics" },
      { order: 4, delayDays: 12, promptKey: "meeting", label: "Propose discovery call" },
      { order: 5, delayDays: 21, promptKey: "nurture", label: "Quarterly nurture" },
    ],
  },
  {
    key: "short_touch",
    name: "3-touch quick cadence",
    category: "Sales",
    description: "Minimal modern sequence when you want speed over depth.",
    steps: [
      { order: 1, delayDays: 0, promptKey: "intro", label: "First touch" },
      { order: 2, delayDays: 3, promptKey: "followup_1", label: "Second touch" },
      { order: 3, delayDays: 7, promptKey: "breakup", label: "Third touch / close" },
    ],
  },
  {
    key: "educational",
    name: "Educational nurture",
    category: "Content",
    description: "Content-led marketing nurture — tips, guides, then soft CTA.",
    steps: [
      { order: 1, delayDays: 0, promptKey: "welcome", label: "Welcome + resource" },
      { order: 2, delayDays: 4, promptKey: "tip_1", label: "Practical tip #1" },
      { order: 3, delayDays: 9, promptKey: "tip_2", label: "Practical tip #2" },
      { order: 4, delayDays: 14, promptKey: "guide", label: "In-depth guide" },
      { order: 5, delayDays: 21, promptKey: "demo", label: "Soft product CTA" },
    ],
  },
]

export function findTemplate(key) {
  return SEQUENCE_TEMPLATES.find((item) => item.key === key) || null
}

export function stepLabelMap() {
  const map = new Map()
  for (const template of SEQUENCE_TEMPLATES) {
    for (const step of template.steps) {
      if (!map.has(step.promptKey)) map.set(step.promptKey, step.label)
    }
  }
  return map
}
