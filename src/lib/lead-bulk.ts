import * as XLSX from "xlsx"

export const LEAD_BULK_HEADERS = [
  "Company",
  "City",
  "State",
  "Sector",
  "Phone",
  "Email",
  "Website",
  "Source",
  "Lead Service",
  "Also Pitch",
  "Stream",
  "Incharge",
] as const

export type LeadBulkRow = {
  company: string
  city?: string
  state?: string
  sector?: string
  phone?: string
  email?: string
  website?: string
  source?: string
  leadService?: string
  alsoPitch?: string
  /** Raw Stream column (may be empty) */
  stream?: string
  incharge?: string
  row: number
}

export type StreamMatchKind = "exact" | "fuzzy" | "all" | "unmatched"

export type ResolvedStreamMatch = {
  hint: string
  kind: StreamMatchKind
  streamId: string | null
  streamName: string | null
  score: number
}

export type LeadBulkResolvedRow = LeadBulkRow & {
  streamHints: string[]
  streamSource: "stream" | "lead_service_also_pitch" | "all_default"
  streamMatches: ResolvedStreamMatch[]
  primaryStreamId: string | null
  primaryStreamName: string
  unmatchedHints: string[]
}

type LookupStream = { name: string; value?: string; id?: string }
type LookupUser = { name: string | null; email: string; id: string }

function cell(row: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const hit = Object.entries(row).find(([k]) => k.trim().toLowerCase() === key.toLowerCase())
    if (hit && hit[1] != null && String(hit[1]).trim()) return String(hit[1]).trim()
  }
  return ""
}

export function normalizeStreamText(value: string) {
  return String(value || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function splitStreamHints(...parts: Array<string | undefined | null>) {
  const out: string[] = []
  for (const part of parts) {
    const raw = String(part || "").trim()
    if (!raw) continue
    for (const piece of raw.split(/[/|,;&+]|\band\b/i)) {
      const t = piece.trim()
      if (t) out.push(t)
    }
  }
  const seen = new Set<string>()
  const unique: string[] = []
  for (const item of out) {
    const key = normalizeStreamText(item)
    if (!key || seen.has(key)) continue
    seen.add(key)
    unique.push(item)
  }
  return unique
}

function levenshtein(a: string, b: string) {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 0; i < a.length; i++) {
    let prev = i + 1
    for (let j = 0; j < b.length; j++) {
      const cur = a[i] === b[j] ? row[j] : Math.min(row[j], row[j + 1], prev) + 1
      row[j] = prev
      prev = cur
    }
    row[b.length] = prev
  }
  return row[b.length]
}

/** 0–1 similarity: exact, contains, word overlap, edit distance. */
export function streamFuzzyScore(hint: string, streamName: string) {
  const a = normalizeStreamText(hint)
  const b = normalizeStreamText(streamName)
  if (!a || !b) return 0
  if (a === b) return 1
  if (a.includes(b) || b.includes(a)) return 0.88

  const wa = new Set(a.split(" ").filter(Boolean))
  const wb = new Set(b.split(" ").filter(Boolean))
  let overlap = 0
  for (const w of wa) if (wb.has(w)) overlap += 1
  const union = new Set([...wa, ...wb]).size || 1
  const jaccard = overlap / union

  const maxLen = Math.max(a.length, b.length) || 1
  const edit = 1 - levenshtein(a, b) / maxLen

  // Prefer short-token hits like "ERP" inside "ERP / Custom Software"
  let tokenHit = 0
  for (const w of wa) {
    if (w.length >= 3 && (b.includes(w) || [...wb].some((x) => x.startsWith(w) || w.startsWith(x)))) {
      tokenHit = Math.max(tokenHit, 0.72)
    }
  }

  return Math.max(jaccard * 0.95, edit * 0.9, tokenHit)
}

export function matchStreamHints(
  hints: string[],
  streams: Array<{ id: string; name: string }>,
  fuzzyThreshold = 0.58,
): ResolvedStreamMatch[] {
  if (!hints.length) {
    return [{ hint: "All", kind: "all", streamId: null, streamName: "All", score: 1 }]
  }

  return hints.map((hint) => {
    if (/^all(\s+streams?)?$/i.test(hint.trim())) {
      return { hint, kind: "all" as const, streamId: null, streamName: "All", score: 1 }
    }

    let best: ResolvedStreamMatch = {
      hint,
      kind: "unmatched",
      streamId: null,
      streamName: null,
      score: 0,
    }

    for (const stream of streams) {
      const score = streamFuzzyScore(hint, stream.name)
      if (score > best.score) {
        best = {
          hint,
          kind: score >= 0.999 ? "exact" : score >= fuzzyThreshold ? "fuzzy" : "unmatched",
          streamId: score >= fuzzyThreshold ? stream.id : null,
          streamName: score >= fuzzyThreshold ? stream.name : null,
          score,
        }
      }
    }

    if (best.kind === "unmatched") {
      best.streamId = null
      best.streamName = null
    }
    return best
  })
}

export function resolveBulkRowStreams(
  row: LeadBulkRow,
  streams: Array<{ id: string; name: string }>,
): LeadBulkResolvedRow {
  const streamCol = String(row.stream || "").trim()
  let hints: string[]
  let streamSource: LeadBulkResolvedRow["streamSource"]

  if (streamCol) {
    hints = splitStreamHints(streamCol)
    streamSource = "stream"
  } else {
    hints = splitStreamHints(row.leadService, row.alsoPitch)
    streamSource = hints.length ? "lead_service_also_pitch" : "all_default"
  }

  const streamMatches = matchStreamHints(hints, streams)
  const matched = streamMatches.filter((m) => m.kind === "exact" || m.kind === "fuzzy")
  const hasAll = streamMatches.some((m) => m.kind === "all")
  const unmatchedHints = streamMatches.filter((m) => m.kind === "unmatched").map((m) => m.hint)

  let primaryStreamId: string | null = null
  let primaryStreamName = "All"
  if (!hasAll && matched.length) {
    primaryStreamId = matched[0].streamId
    primaryStreamName = matched.map((m) => m.streamName).filter(Boolean).join(", ") || "All"
  } else if (hasAll && matched.length) {
    // Explicit All plus others → treat as All (interest in everything)
    primaryStreamId = null
    primaryStreamName = "All"
  }

  return {
    ...row,
    streamHints: hints.length ? hints : ["All"],
    streamSource,
    streamMatches,
    primaryStreamId,
    primaryStreamName,
    unmatchedHints,
  }
}

export function resolveBulkPreview(
  rows: LeadBulkRow[],
  streams: Array<{ id: string; name: string }>,
) {
  return rows.map((row) => resolveBulkRowStreams(row, streams))
}

export function parseLeadBulkFile(buffer: ArrayBuffer): LeadBulkRow[] {
  const workbook = XLSX.read(buffer, { type: "array" })
  const sheetName =
    workbook.SheetNames.find((n) => /lead/i.test(n)) || workbook.SheetNames[0]
  if (!sheetName) throw new Error("Spreadsheet has no sheets")
  const sheet = workbook.Sheets[sheetName]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" })
  return rows
    .map((raw, index) => {
      const company = cell(raw, "Company", "Organisation", "Organization", "Name", "organisation_name")
      return {
        company,
        city: cell(raw, "City"),
        state: cell(raw, "State"),
        sector: cell(raw, "Sector", "Industry"),
        phone: cell(raw, "Phone", "Mobile", "Mobile Number", "Mobile No", "Contact Number", "Phone Number"),
        email: cell(raw, "Email", "E-mail", "Email Address", "Mail"),
        website: cell(raw, "Website", "Web"),
        source: cell(raw, "Source"),
        leadService: cell(raw, "Lead Service", "Service", "Category"),
        alsoPitch: cell(raw, "Also Pitch", "Also pitch"),
        // Leave empty when blank — fallback to Lead Service + Also Pitch
        stream: cell(raw, "Stream"),
        incharge: cell(raw, "Incharge", "In charge", "Owner", "Assigned"),
        row: index + 2,
      }
    })
    .filter((r) => r.company || r.email || r.phone)
}

export function downloadLeadBulkTemplate(opts: {
  streams: LookupStream[]
  users: LookupUser[]
  workspaceName?: string
}) {
  const sample = [
    {
      Company: "Ankit Handicraft",
      City: "Delhi",
      State: "Delhi",
      Sector: "Handicrafts",
      Phone: "",
      Email: "",
      Website: "",
      Source: "India pavilion trade-fair participant lists",
      "Lead Service": "Website",
      "Also Pitch": "Digital Marketing",
      Stream: "",
      Incharge: opts.users[0]?.email || "",
    },
  ]

  const leadSheet = XLSX.utils.json_to_sheet(sample, { header: [...LEAD_BULK_HEADERS] })
  leadSheet["!cols"] = LEAD_BULK_HEADERS.map((h) => ({ wch: Math.max(14, h.length + 2) }))

  const lookupRows: Array<Record<string, string>> = [
    { Type: "Stream", Name: "All", "Paste value": "All", Note: "Use for all streams" },
    ...opts.streams
      .filter((s) => s.name && !/^all$/i.test(s.name))
      .map((s) => ({
        Type: "Stream",
        Name: s.name,
        "Paste value": s.name,
        Note: "Paste into Stream column (or leave blank to use Lead Service + Also Pitch)",
      })),
    ...opts.users.map((u) => ({
      Type: "User",
      Name: u.name || u.email,
      "Paste value": u.email,
      Note: "Paste email into Incharge column",
    })),
  ]

  const lookupSheet = XLSX.utils.json_to_sheet(lookupRows)
  lookupSheet["!cols"] = [{ wch: 10 }, { wch: 28 }, { wch: 36 }, { wch: 48 }]

  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, leadSheet, "Leads")
  XLSX.utils.book_append_sheet(book, lookupSheet, "Lookups")
  const safe = (opts.workspaceName || "workspace").replace(/[^\w.-]+/g, "-").slice(0, 40)
  XLSX.writeFile(book, `leads-bulk-template-${safe}.xlsx`)
}

export function bulkRowsToPayload(rows: LeadBulkResolvedRow[]) {
  return rows.map((r) => ({
    company: r.company,
    organisationName: r.company,
    city: r.city || undefined,
    state: r.state || undefined,
    sector: r.sector || undefined,
    industry: r.sector || undefined,
    phone: r.phone || undefined,
    email: r.email || undefined,
    website: r.website || undefined,
    source: r.source || "bulk_upload",
    sourceDetail: r.source || undefined,
    leadService: r.leadService || undefined,
    category: r.leadService || undefined,
    alsoPitch: r.alsoPitch || undefined,
    stream: r.stream || undefined,
    streamId: r.primaryStreamId || "all",
    streamHints: r.streamHints,
    matchedStreams: r.streamMatches
      .filter((m) => m.kind === "exact" || m.kind === "fuzzy")
      .map((m) => ({ id: m.streamId, name: m.streamName, kind: m.kind, hint: m.hint })),
    unmatchedStreams: r.unmatchedHints,
    incharge: r.incharge || undefined,
    row: r.row,
  }))
}
