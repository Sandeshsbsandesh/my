/** Public product story for AI Sales Agent — mirrors what shipped in /crm. */

export const salesAgentStory = {
  name: "AI Sales Agent",
  brandLine: "Zebriyo",
  eyebrow: "Product — AI Sales Agent",
  headline: "A sales guy who works 24/7 — and never sleeps.",
  lede: "Leads (who) → Sequences (what the agent does) → Replies (what came back) → Pipeline (where the deal is) → Analytics (what's working).",
  openApp: { label: "Open the agent", href: "/crm" },
  talk: { label: "Talk to us", href: "/#contact" },

  day: [
    {
      time: "07:40",
      title: "Morning briefing",
      text: "Due drafts, hot replies, and what the agent sent since Friday — one dark briefing strip before the day starts.",
    },
    {
      time: "08:15",
      title: "Drafts to approve",
      text: "Sequence emails are written with a reason. Approve & send through SES SMTP from hello@zebriyo.com — or edit and skip.",
    },
    {
      time: "10:00",
      title: "Calendar fills itself",
      text: "India festivals and outreach occasions pull in live (Sankranti, NGO Day, Earth Day…) beside pending follow-ups.",
    },
    {
      time: "13:20",
      title: "Inbox mixes channels",
      text: "WhatsApp, email, and social land in one timeline. STOP / START opt-in is enforced before any WhatsApp send.",
    },
    {
      time: "16:05",
      title: "Publish only when you say so",
      text: "Instagram and Facebook drafts queue for approval. Auto-publish without a human is blocked by default.",
    },
    {
      time: "18:30",
      title: "Everything is audited",
      text: "Connects, disconnects, sends, form fills, Lead Ads syncs — written to an audit log per tenant.",
    },
  ],

  systems: [
    {
      kicker: "01 · Desk",
      title: "Today workspace",
      points: [
        "Sticky Sales Agent shell with live stats",
        "Agent briefing, drafts, replies, sequence funnel",
        "Leads with source channel, UTM, WhatsApp opt-in",
        "Sequences with editable Day 0 → nurture timing",
      ],
    },
    {
      kicker: "02 · Rhythm",
      title: "Follow-up engine",
      points: [
        "Neon Postgres multi-tenant (goodkarma and beyond)",
        "Scheduled jobs + Azure-ready cron POST /api/crm/cron",
        "Send-now for a single lead or due batch",
        "Real SMTP delivery via Amazon mail manager",
      ],
    },
    {
      kicker: "03 · Channels",
      title: "Integrations foundation",
      points: [
        "Settings cards: Connected / Demo / Reconnect",
        "Credential forms that verify Meta & Google APIs",
        "Tokens encrypted (AES-GCM; Key Vault-ready)",
        "Webhooks per platform with signature + retry queue",
      ],
    },
    {
      kicker: "04 · Capture",
      title: "Leads from everywhere",
      points: [
        "Website form public key + UTM tracking",
        "Meta Lead Ads webhook → lead + sequence in seconds",
        "WhatsApp templates with Meta approval states",
        "IndiaMART / Justdial / Zapier schemas ready",
      ],
    },
  ],

  channels: [
    { name: "WhatsApp", detail: "Templates · 24h window · STOP" },
    { name: "Email", detail: "SES SMTP · sequences" },
    { name: "Instagram", detail: "Approve-first posts" },
    { name: "Facebook", detail: "Page + inbox path" },
    { name: "Meta Ads", detail: "Lead Ads sync" },
    { name: "Search Console", detail: "SEO queries" },
    { name: "GA4", detail: "Traffic → leads" },
    { name: "Forms", detail: "Widget + API" },
  ],

  foundation: [
    { title: "Multi-tenant", text: "Each company connects its own accounts. Role permissions gate who can connect, publish, or spend." },
    { title: "One lead timeline", text: "Email, WhatsApp, DMs, and form fills share a single activity stream." },
    { title: "Source truth", text: "Every lead stores channel + UTM so spend-to-won reporting has a place to land." },
    { title: "Human in the loop", text: "Approvals for outbound mail and social. Ads never raise budgets without a stated limit." },
  ],

  stackNote:
    "Built on Neon Postgres, Cloudflare Pages functions, Vite local APIs, and the same Zebriyo product shell as Workspace — live data, not a brochure.",

  pricing: {
    headline: "Always on. Monthly product.",
    lede: "AI Sales Agent is a subscription desk — not a fixed-scope website package. Website builds stay on their own price list.",
    linkLabel: "Compare website vs agent pricing",
    linkHref: "/#pricing",
  },
}
