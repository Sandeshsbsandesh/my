/** Dynamic India festivals + official holidays for the Sales Agent calendar. */

const OCCASION_CACHE = new Map()

const FIXED_OCCASIONS = [
  { month: 2, day: 20, name: "World Day of Social Justice", kind: "occasion", tip: "Good angle for NGO / impact messaging." },
  { month: 2, day: 27, name: "World NGO Day", kind: "occasion", tip: "Ideal day to message NGOs with a helpful offer." },
  { month: 3, day: 8, name: "International Women's Day", kind: "occasion", tip: "Mission-aligned greeting for women-led orgs." },
  { month: 3, day: 22, name: "World Water Day", kind: "occasion", tip: "Useful for WASH / environment NGOs." },
  { month: 4, day: 7, name: "World Health Day", kind: "occasion", tip: "Strong fit for health-focused organisations." },
  { month: 4, day: 22, name: "Earth Day", kind: "occasion", tip: "Great for climate and sustainability leads." },
  { month: 6, day: 5, name: "World Environment Day", kind: "occasion", tip: "Environment / sustainability outreach day." },
  { month: 8, day: 12, name: "International Youth Day", kind: "occasion", tip: "Fit for education and youth NGOs." },
  { month: 9, day: 5, name: "Teachers' Day (India)", kind: "occasion", tip: "Strong for education-focused leads." },
  { month: 9, day: 21, name: "International Day of Peace", kind: "occasion", tip: "Mission-aligned for peace / rights orgs." },
  { month: 10, day: 24, name: "United Nations Day", kind: "occasion", tip: "Good for INGO / grant-related outreach." },
  { month: 11, day: 14, name: "Children's Day (India)", kind: "occasion", tip: "Strong for child-focused NGOs." },
  { month: 12, day: 5, name: "International Volunteer Day", kind: "occasion", tip: "Volunteer / community orgs respond well." },
  { month: 12, day: 10, name: "Human Rights Day", kind: "occasion", tip: "Fit for rights and advocacy organisations." },
]

function pad(n) {
  return String(n).padStart(2, "0")
}

function toKey(year, month, day) {
  return `${year}-${pad(month)}-${pad(day)}`
}

function normalizeName(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

async function fetchJson(url, { timeoutMs = 12000 } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      headers: { accept: "application/json" },
      signal: controller.signal,
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}

function tipFor(item) {
  if (item.national_holiday || item.type === "gazetted_holiday") {
    return "Gazetted holiday — festive greeting + light CTA works best."
  }
  if (item.restricted_holiday || item.type === "restricted_holiday") {
    return "Restricted holiday — optional outreach window for relevant orgs."
  }
  if (item.type === "festival" || item.kind === "festival") {
    return "Festival day — warm greeting, keep the ask soft."
  }
  return "Occasion day — mission-aligned outreach tip."
}

async function fetchIndianFestivals(year) {
  const payload = await fetchJson("https://indian-festival-api.vercel.app/api/festivals", { timeoutMs: 10000 })
  const rows = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : []
  const dateField = `date_${year}`
  return rows
    .map((row) => {
      let date = row[dateField] || null
      if (!date && row.fixed_date && row.month && row.day) date = toKey(year, row.month, row.day)
      if (!date && year === 2026 && row.date_2026) date = row.date_2026
      if (!date) return null
      const kind = row.national_holiday || row.type === "national_holiday" ? "festival" : "festival"
      return {
        date,
        name: row.name,
        kind,
        source: "indian-festival-api",
        tip: tipFor(row),
        religion: row.religion || null,
        nationalHoliday: Boolean(row.national_holiday),
      }
    })
    .filter(Boolean)
}

async function fetchOfficialHolidays(year, region = "KA") {
  const url = `https://calendar-api-d7a8.onrender.com/v1/holidays?country=IN&year=${year}&region=${encodeURIComponent(region)}`
  const payload = await fetchJson(url, { timeoutMs: 20000 })
  const rows = Array.isArray(payload?.data) ? payload.data : []
  return rows.map((row) => ({
    date: row.date,
    name: row.name,
    kind: "festival",
    source: "india.gov.in",
    tip: tipFor(row),
    religion: null,
    nationalHoliday: row.type === "gazetted_holiday",
  }))
}

function fixedOccasionsForYear(year) {
  return FIXED_OCCASIONS.map((item) => ({
    date: toKey(year, item.month, item.day),
    name: item.name,
    kind: item.kind,
    source: "zebriyo",
    tip: item.tip,
    religion: null,
    nationalHoliday: false,
  }))
}

function mergeOccasions(lists) {
  const seen = new Set()
  const out = []
  for (const list of lists) {
    for (const item of list) {
      if (!item?.date || !item?.name) continue
      const key = `${item.date}:${normalizeName(item.name)}`
      if (seen.has(key)) continue
      seen.add(key)
      out.push(item)
    }
  }
  out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.name.localeCompare(b.name)))
  return out
}

export async function listOccasions(year = new Date().getFullYear(), country = "IN", region = "KA") {
  const y = Number(year) || new Date().getFullYear()
  const cacheKey = `${country}:${region}:${y}`
  const cached = OCCASION_CACHE.get(cacheKey)
  if (cached && cached.expires > Date.now()) return cached.data

  const warnings = []
  let festivals = []
  let holidays = []

  const festivalPromise = fetchIndianFestivals(y).catch((error) => {
    warnings.push(error instanceof Error ? error.message : "Festival feed failed")
    return []
  })
  const holidayPromise = fetchOfficialHolidays(y, region).catch((error) => {
    warnings.push(error instanceof Error ? error.message : "Holiday feed failed")
    return []
  })

  ;[festivals, holidays] = await Promise.all([festivalPromise, holidayPromise])

  const occasions = mergeOccasions([holidays, festivals, fixedOccasionsForYear(y)])
  const data = {
    year: y,
    country: String(country || "IN").toUpperCase(),
    region: String(region || "KA").toUpperCase(),
    count: occasions.length,
    occasions,
    sources: ["indian-festival-api", "india.gov.in via calendar-api", "Zebriyo outreach occasions"],
    warning: warnings.length ? warnings.join(" · ") : null,
  }
  OCCASION_CACHE.set(cacheKey, { expires: Date.now() + 6 * 60 * 60 * 1000, data })
  return data
}
