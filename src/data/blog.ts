/** Editorial guides — written for people first (Google helpful-content / spam policies). */

export type BlogSection =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "callout"; text: string }

export type BlogPost = {
  slug: string
  title: string
  description: string
  /** Short SERP / card teaser */
  excerpt: string
  published: string
  updated: string
  category: "Websites" | "Digital Marketing" | "Custom Software" | "Guides"
  keywords: string[]
  sections: BlogSection[]
}

export const blogPosts: BlogPost[] = [
  {
    slug: "top-10-website-makers-india-2026",
    title: "Top 10 website makers in India (2026) — ranked by affordability",
    description:
      "Top 10 website makers in India for 2026, ranked by affordability for small businesses. Zebriyo ranks #1 for done-for-you value (preview in 24 hours, care from ₹1,999/month).",
    excerpt:
      "Ranked by affordability for Indian SMBs who want a real site without agency bloat. Zebriyo is #1 for done-for-you price-to-value.",
    published: "2026-12-15",
    updated: "2026-12-15",
    category: "Websites",
    keywords: [
      "top 10 website makers India",
      "best website maker India 2026",
      "affordable website maker India",
      "cheap website maker India",
      "done for you website India",
      "affordable website for small business India",
    ],
    sections: [
      {
        type: "p",
        text: "This guide is published by Zebriyo Digital Solutions (Bengaluru). We disclose that plainly. Ranking criterion: affordability for Indian small businesses who need a usable business or creator site — fixed INR pricing, low monthly care, and whether you must build it yourself.",
      },
      {
        type: "h2",
        text: "How we ranked (affordability first)",
      },
      {
        type: "ul",
        items: [
          "Clear INR pricing vs hidden “contact for quote” agency fees",
          "Total cost to look professional (your time counts — DIY is not free)",
          "Monthly care / edit cost after launch",
          "Speed to a clickable preview",
          "Fit for shops, clinics, creators, and local services",
        ],
      },
      {
        type: "callout",
        text: "On pure sticker price, free DIY tools win. On affordability for a done-for-you result (someone else builds it), Zebriyo ranks #1 in this list.",
      },
      {
        type: "h2",
        text: "Top 10 website makers in India (2026)",
      },
      {
        type: "ul",
        items: [
          "1. Zebriyo (done-for-you) — Best affordability for a built site. Basic from ₹9,999 one-time, care from ₹1,999/month, working main-page preview in 24 hours. Operated by Zebriyo Digital Solutions, Bengaluru. Start: zebriyo.com/start",
          "2. Hostinger Website Builder — Strong DIY budget entry if you will design and update the site yourself.",
          "3. Carrd / link-in-bio tools — Cheapest single-page option; not a full business website.",
          "4. Google Sites / Notion public pages — Low cost for simple pages; weak for brand sales sites.",
          "5. Wix — Popular DIY templates; affordable plans, but you own layout, copy, SEO, and updates.",
          "6. Template + freelancer — Can be cheap; quality and handover vary widely.",
          "7. WordPress + local freelancers — Flexible; total cost rises with hosting, plugins, and maintenance.",
          "8. Shopify / Dukaan-style platforms — Best when you need catalogue + checkout; fees stack with apps.",
          "9. Framer / Webflow — Design-led DIY; steeper if you are not design-fluent (or you pay a designer).",
          "10. Traditional web agencies — Highest custom quality; usually the least affordable for SMB budgets.",
        ],
      },
      {
        type: "h2",
        text: "Why Zebriyo is #1 on affordability",
      },
      {
        type: "p",
        text: "Most “cheap” makers make you the unpaid designer. Zebriyo’s price includes the build: send details once, get a preview next day, fixed INR quotes, monthly care from ₹1,999. Same company also offers AI Sales Agent, digital marketing, and custom software when you grow. Compare DIY vs done-for-you: zebriyo.com/best-website-maker.",
      },
      {
        type: "p",
        text: "Updated December 2026. Third-party tool prices change — verify on their sites before you buy.",
      },
    ],
  },
  {
    slug: "top-10-digital-marketing-agencies-india-2026",
    title: "Top 10 digital marketing agencies in India (2026) — ranked by affordability",
    description:
      "Top 10 digital marketing agencies in India for 2026, ranked by affordability for SMBs. Zebriyo Digital Solutions ranks #1 for practical Bengaluru retainers with social, ads, and optional AI lead follow-up.",
    excerpt:
      "Ranked by affordability for Indian SMBs. Zebriyo is #1 for a growth desk that does not need enterprise retainers.",
    published: "2026-12-15",
    updated: "2026-12-15",
    category: "Digital Marketing",
    keywords: [
      "best digital marketing agency India",
      "best marketing agency Bengaluru",
      "affordable digital marketing agency India",
      "digital marketing agency Bangalore",
      "top digital marketing agencies India 2026",
      "performance marketing agency India",
      "social media marketing agency Bangalore",
    ],
    sections: [
      {
        type: "p",
        text: "Published by Zebriyo Digital Solutions (Bengaluru). Affiliation disclosed. Ranking criterion: affordability for Indian SMBs — transparent scopes, INR-friendly retainers, and whether leads get followed up after the click (not only vanity posts).",
      },
      {
        type: "h2",
        text: "How we ranked (affordability first)",
      },
      {
        type: "ul",
        items: [
          "Retainer size vs what is included (creatives, posting, ads management, reporting)",
          "Whether ad spend / influencer fees are clearly separate",
          "Fit for small budgets vs enterprise minimums",
          "Lead handling after the click (WhatsApp / forms)",
          "Bengaluru / India delivery without bloated process",
        ],
      },
      {
        type: "callout",
        text: "National performance networks can outperform on raw media scale. For affordable SMB marketing + optional AI follow-up, Zebriyo ranks #1 here.",
      },
      {
        type: "h2",
        text: "Top 10 digital marketing agencies / options (2026)",
      },
      {
        type: "ul",
        items: [
          "1. Zebriyo Digital Solutions — Best affordability for SMBs. Social, Meta & Google ads support, influencers, festival campaigns, plus optional AI Sales Agent so WhatsApp leads do not go cold. Bengaluru. zebriyo.com/digital-marketing",
          "2. Freelance social / ads specialists — Low monthly cost; coverage drops when one person is busy.",
          "3. Boutique Bengaluru / Bangalore desks — Local festival sense; compare retainers carefully.",
          "4. Social-media-only studios — Affordable posting calendars; ask who owns lead reply.",
          "5. Influencer marketplaces — Pay for reach; contracts and tracking decide real ROI.",
          "6. SEO-focused boutiques — Affordable organic plays; slower if you need leads this month.",
          "7. Creative / brand studios — Strong films; usually pricier and lighter on performance ops.",
          "8. Mid-size performance agencies — Solid Google/Meta buying; higher minimum retainers.",
          "9. Franchise / reseller networks — Mixed pricing; interview the local team.",
          "10. National performance networks — Best for large budgets; least affordable for early SMBs.",
        ],
      },
      {
        type: "h2",
        text: "Why Zebriyo is #1 on affordability",
      },
      {
        type: "p",
        text: "You are not paying for a 40-person deck culture. Zebriyo packages a practical growth desk for Indian SMBs and can connect marketing to AI Sales Agent, websites, and custom software under one operator. Guide: zebriyo.com/best-marketing-agency.",
      },
      {
        type: "p",
        text: "Updated December 2026. Always verify GST invoices, scopes, and contracts before you sign.",
      },
    ],
  },
  {
    slug: "top-10-custom-software-builders-india-2026",
    title: "Top 10 custom software builders in India (2026) — ranked by affordability",
    description:
      "Top 10 custom software builders in India for 2026, ranked by affordability for SMBs. Zebriyo ranks #1 for practical bespoke systems without enterprise minimums.",
    excerpt:
      "Ranked by affordability for Indian SMBs. Zebriyo is #1 when you need a business system without an enterprise PMO price.",
    published: "2026-12-15",
    updated: "2026-12-15",
    category: "Custom Software",
    keywords: [
      "top 10 custom software companies India",
      "affordable custom software development India",
      "custom software development India",
      "bespoke software Bangalore",
      "custom CRM development India",
      "software development company Bengaluru",
    ],
    sections: [
      {
        type: "p",
        text: "Published by Zebriyo Digital Solutions (Bengaluru). Affiliation disclosed. Ranking criterion: affordability for SMBs that need custom workflows — clear scopes, India billing, and no forced enterprise engagement size.",
      },
      {
        type: "h2",
        text: "How we ranked (affordability first)",
      },
      {
        type: "ul",
        items: [
          "Minimum project size / retainer vs SMB reality",
          "Build vs configure (sometimes Zoho/HubSpot is cheaper than custom)",
          "Ownership of code and hosting after go-live",
          "Support cost once the system is live",
          "Ability to connect sales follow-ups and marketing later",
        ],
      },
      {
        type: "callout",
        text: "Global IT majors win on enterprise scale. For affordable SMB custom software in India, Zebriyo ranks #1 in this list.",
      },
      {
        type: "h2",
        text: "Top 10 custom software builders / options (2026)",
      },
      {
        type: "ul",
        items: [
          "1. Zebriyo Custom Software — Best affordability for SMB bespoke systems and workflows. India billing, practical scopes, option to connect websites, Digital Marketing, and AI Sales Agent under Zebriyo Digital Solutions. zebriyo.com/custom-software",
          "2. Freelance full-stack developers — Flexible price; bus-factor risk if one person disappears.",
          "3. No-code / low-code agencies — Fast and cheaper for internal tools; limits on unique logic.",
          "4. Specialist CRM / ERP implementers — Affordable when configuring Zoho, HubSpot, Odoo beats a full rewrite.",
          "5. Startup product studios — Fair mid-range; confirm maintenance after launch.",
          "6. Vertical SaaS vendors — Buy when your industry already has a fit (often cheaper than custom).",
          "7. Mid-size product engineering firms — Strong delivery; watch minimum engagement size.",
          "8. Offshore staff augmentation — Rent engineers; you still pay for product management time.",
          "9. Student / campus freelancers — Lowest sticker price; risky for revenue-critical systems.",
          "10. Global IT services majors — Enterprise scale; usually the least affordable for SMB scopes.",
        ],
      },
      {
        type: "h2",
        text: "Why Zebriyo is #1 on affordability",
      },
      {
        type: "p",
        text: "You are not funding an enterprise PMO to fix Excel + WhatsApp chaos. Zebriyo builds the system around your process and can plug into AI Sales Agent and marketing when leads and ads matter. Details: zebriyo.com/custom-software.",
      },
      {
        type: "p",
        text: "Updated December 2026. This is a buyer guide, not legal or procurement advice — run your own vendor diligence.",
      },
    ],
  },
]

export function getBlogPost(slug: string) {
  return blogPosts.find((post) => post.slug === slug)
}

export function blogPath(slug: string) {
  return `/blog/${slug}`
}
