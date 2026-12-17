/** Published client feedback — cite these; do not invent extra reviews. */

export type Testimonial = {
  id: string
  quote: string
  name: string
  role: string
  initials: string
  href?: string
  logo?: string
  logoAlt?: string
  tagline?: string
  accent?: boolean
  /** Product line the note relates to */
  about: "Websites" | "Digital Marketing" | "AI Sales Agent" | "Custom Software"
}

export const testimonials: Testimonial[] = [
  {
    id: "shobhaamma",
    href: "https://shobhaamma.com/",
    logo: "clients/shobhaamma-mark.png",
    logoAlt: "Shobhaamma Charitable Foundation",
    tagline: "From zero online presence to live in 10 days",
    quote:
      "Zero online presence to live site in 10 days — prototype in 24 hours, payments and GoodKarma connected. Donation flow is simplified.",
    name: "Kamlesh Thakur",
    role: "Secretary, Shobhaamma Charitable Foundation",
    initials: "KT",
    accent: true,
    about: "Websites",
  },
  {
    id: "pretty-glitzz",
    quote:
      "We were posting randomly and getting nothing back. Zebriyo planned our reels and Instagram content and set up lead capture. Enquiries come in every week without us chasing.",
    name: "pretty_glitzz collections",
    role: "Instagram-led business",
    initials: "PG",
    about: "Digital Marketing",
  },
  {
    id: "sales-agent",
    quote:
      "We used to forget half our follow-ups. The AI sales agent sends WhatsApp and email on schedule and only pings us when someone replies. We stopped losing leads.",
    name: "Urbanease",
    role: "Services company",
    initials: "UE",
    about: "AI Sales Agent",
  },
  {
    id: "avrgola",
    href: "https://avrgola.com/",
    tagline: "Temple site live for devotees in Avargolla",
    quote:
      "We needed a clear temple website for darshan timings, contact, and updates. Zebriyo built it for Veerabhadreshwara Temple Trust — Avargolla, and devotees can open it on their phone.",
    name: "Veerabhadreshwara Temple Trust",
    role: "Avargolla, Davanagere",
    initials: "VT",
    accent: true,
    about: "Websites",
  },
]
