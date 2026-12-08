/** Per-provider credential forms — same fields developers usually paste from dashboards. */

export const CONNECT_SCHEMAS = {
  meta_ads: {
    docs: "Meta for Developers → App → Tools → Graph API Explorer / System User token. Ad account looks like act_123…",
    fields: [
      { key: "accessToken", label: "Access token", type: "password", required: true, placeholder: "EAA…" },
      { key: "appId", label: "App ID", type: "text", required: true, placeholder: "1234567890" },
      { key: "appSecret", label: "App secret", type: "password", required: true, placeholder: "App secret" },
      { key: "adAccountId", label: "Ad account ID", type: "text", required: true, placeholder: "act_1234567890" },
      { key: "businessId", label: "Business Manager ID", type: "text", required: false, placeholder: "Optional" },
      { key: "accountName", label: "Display name", type: "text", required: false, placeholder: "GoodKarma Ads" },
    ],
  },
  whatsapp: {
    docs: "Meta WhatsApp Cloud API: Phone number ID + permanent token. Or use a BSP (Gupshup / Interakt / WATI / Twilio).",
    fields: [
      {
        key: "providerMode",
        label: "Provider",
        type: "select",
        required: true,
        options: [
          { value: "meta_cloud", label: "Meta Cloud API (direct)" },
          { value: "gupshup", label: "Gupshup" },
          { value: "interakt", label: "Interakt" },
          { value: "wati", label: "WATI" },
          { value: "twilio", label: "Twilio" },
        ],
      },
      { key: "accessToken", label: "API token / permanent token", type: "password", required: true },
      { key: "phoneNumberId", label: "Phone number ID", type: "text", required: false, placeholder: "Meta Cloud only" },
      { key: "wabaId", label: "WhatsApp Business Account ID", type: "text", required: false },
      { key: "apiKey", label: "BSP API key", type: "password", required: false, placeholder: "Gupshup / Interakt / WATI" },
      { key: "accountName", label: "Display name", type: "text", required: false, placeholder: "GoodKarma WhatsApp" },
    ],
  },
  instagram: {
    docs: "Facebook Page linked to Instagram Business/Creator. Need Page access token + Instagram business account ID.",
    fields: [
      { key: "accessToken", label: "Page access token", type: "password", required: true },
      { key: "pageId", label: "Facebook Page ID", type: "text", required: true },
      { key: "instagramBusinessId", label: "Instagram business account ID", type: "text", required: true },
      { key: "accountName", label: "Display name", type: "text", required: false },
    ],
  },
  facebook: {
    docs: "Facebook Page access token from Meta Business Suite / Graph API Explorer.",
    fields: [
      { key: "accessToken", label: "Page access token", type: "password", required: true },
      { key: "pageId", label: "Page ID", type: "text", required: true },
      { key: "accountName", label: "Display name", type: "text", required: false },
    ],
  },
  google_search_console: {
    docs: "Google Cloud OAuth client + refresh token with webmasters.readonly. Site URL must be verified in Search Console.",
    fields: [
      { key: "clientId", label: "OAuth client ID", type: "text", required: true },
      { key: "clientSecret", label: "OAuth client secret", type: "password", required: true },
      { key: "refreshToken", label: "Refresh token", type: "password", required: true },
      { key: "siteUrl", label: "Site URL", type: "text", required: true, placeholder: "https://zebriyo.com/" },
      { key: "accountName", label: "Display name", type: "text", required: false },
    ],
  },
  google_analytics: {
    docs: "GA4 property ID + OAuth refresh token with analytics.readonly.",
    fields: [
      { key: "clientId", label: "OAuth client ID", type: "text", required: true },
      { key: "clientSecret", label: "OAuth client secret", type: "password", required: true },
      { key: "refreshToken", label: "Refresh token", type: "password", required: true },
      { key: "propertyId", label: "GA4 property ID", type: "text", required: true, placeholder: "properties/123456789" },
      { key: "accountName", label: "Display name", type: "text", required: false },
    ],
  },
  google_business: {
    docs: "Google Business Profile account/location IDs with business.manage OAuth refresh token.",
    fields: [
      { key: "clientId", label: "OAuth client ID", type: "text", required: true },
      { key: "clientSecret", label: "OAuth client secret", type: "password", required: true },
      { key: "refreshToken", label: "Refresh token", type: "password", required: true },
      { key: "accountId", label: "GBP account ID", type: "text", required: true },
      { key: "locationId", label: "Location ID", type: "text", required: false },
      { key: "accountName", label: "Display name", type: "text", required: false },
    ],
  },
  google_ads: {
    docs: "Google Ads developer token (needs Google approval) + OAuth + customer ID.",
    fields: [
      { key: "clientId", label: "OAuth client ID", type: "text", required: true },
      { key: "clientSecret", label: "OAuth client secret", type: "password", required: true },
      { key: "refreshToken", label: "Refresh token", type: "password", required: true },
      { key: "developerToken", label: "Developer token", type: "password", required: true },
      { key: "customerId", label: "Customer ID", type: "text", required: true, placeholder: "123-456-7890" },
      { key: "accountName", label: "Display name", type: "text", required: false },
    ],
  },
  google_calendar: {
    docs: "OAuth refresh token with calendar scope.",
    fields: [
      { key: "clientId", label: "OAuth client ID", type: "text", required: true },
      { key: "clientSecret", label: "OAuth client secret", type: "password", required: true },
      { key: "refreshToken", label: "Refresh token", type: "password", required: true },
      { key: "calendarId", label: "Calendar ID", type: "text", required: false, placeholder: "primary" },
      { key: "accountName", label: "Display name", type: "text", required: false },
    ],
  },
  gmail: {
    docs: "OAuth refresh token with gmail.readonly (or modify) scope.",
    fields: [
      { key: "clientId", label: "OAuth client ID", type: "text", required: true },
      { key: "clientSecret", label: "OAuth client secret", type: "password", required: true },
      { key: "refreshToken", label: "Refresh token", type: "password", required: true },
      { key: "accountName", label: "Mailbox label", type: "text", required: false, placeholder: "hello@zebriyo.com" },
    ],
  },
  google_sheets: {
    docs: "OAuth or service-style refresh token with spreadsheets scope + spreadsheet ID.",
    fields: [
      { key: "clientId", label: "OAuth client ID", type: "text", required: true },
      { key: "clientSecret", label: "OAuth client secret", type: "password", required: true },
      { key: "refreshToken", label: "Refresh token", type: "password", required: true },
      { key: "spreadsheetId", label: "Spreadsheet ID", type: "text", required: true },
      { key: "accountName", label: "Display name", type: "text", required: false },
    ],
  },
  website_forms: {
    docs: "No third-party login. Confirm webhook secret used to sign public form posts.",
    fields: [
      { key: "webhookSecret", label: "Webhook signing secret", type: "password", required: true },
      { key: "accountName", label: "Form label", type: "text", required: false, placeholder: "Website lead form" },
    ],
  },
  zapier: {
    docs: "Zapier / Make catch hook. Paste the inbound webhook URL secret you generate.",
    fields: [
      { key: "webhookUrl", label: "Catch hook URL", type: "text", required: true, placeholder: "https://hooks.zapier.com/…" },
      { key: "webhookSecret", label: "Shared secret", type: "password", required: false },
      { key: "accountName", label: "Display name", type: "text", required: false },
    ],
  },
  indiamart: {
    docs: "IndiaMART CRM / push API key from seller panel.",
    fields: [
      { key: "apiKey", label: "IndiaMART API key", type: "password", required: true },
      { key: "accountName", label: "Seller account name", type: "text", required: false },
    ],
  },
  justdial: {
    docs: "Justdial lead API credentials from partner dashboard.",
    fields: [
      { key: "apiKey", label: "API key", type: "password", required: true },
      { key: "accountId", label: "Account / vendor ID", type: "text", required: true },
      { key: "accountName", label: "Display name", type: "text", required: false },
    ],
  },
}

export function getConnectSchema(provider) {
  return CONNECT_SCHEMAS[provider] || null
}

async function fetchJson(url, init = {}) {
  const response = await fetch(url, init)
  const text = await response.text()
  let json = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = { raw: text }
  }
  return { ok: response.ok, status: response.status, json }
}

async function googleAccessToken({ clientId, clientSecret, refreshToken }) {
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  })
  const result = await fetchJson("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  })
  if (!result.ok || !result.json?.access_token) {
    throw new Error(result.json?.error_description || result.json?.error || "Google OAuth refresh failed")
  }
  return result.json
}

/** Validate credentials the way integrators usually do — call the provider API. */
export async function validateProviderCredentials(provider, credentials = {}) {
  const c = credentials || {}

  if (provider === "meta_ads") {
    if (!c.accessToken || !c.appId || !c.appSecret || !c.adAccountId) {
      throw new Error("Meta Ads needs access token, App ID, App secret and Ad account ID")
    }
    const act = String(c.adAccountId).startsWith("act_") ? c.adAccountId : `act_${c.adAccountId}`
    const debug = await fetchJson(
      `https://graph.facebook.com/v21.0/debug_token?input_token=${encodeURIComponent(c.accessToken)}&access_token=${encodeURIComponent(`${c.appId}|${c.appSecret}`)}`,
    )
    if (!debug.ok || !debug.json?.data?.is_valid) {
      throw new Error(debug.json?.error?.message || "Meta access token is invalid")
    }
    const account = await fetchJson(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(act)}?fields=name,account_id,account_status&access_token=${encodeURIComponent(c.accessToken)}`,
    )
    if (!account.ok) throw new Error(account.json?.error?.message || "Could not read Meta ad account")
    return {
      accountName: c.accountName || account.json.name || act,
      accountId: act,
      accessToken: c.accessToken,
      refreshToken: null,
      expiresIn: debug.json?.data?.expires_at
        ? Math.max(60, debug.json.data.expires_at - Math.floor(Date.now() / 1000))
        : 60 * 60 * 24 * 30,
      scopes: debug.json?.data?.scopes || [],
      metadata: {
        stub: false,
        demo: false,
        mode: "credentials",
        appId: c.appId,
        businessId: c.businessId || null,
        adAccountId: act,
        tokenType: debug.json?.data?.type || null,
      },
    }
  }

  if (provider === "whatsapp") {
    const mode = c.providerMode || "meta_cloud"
    if (!c.accessToken && !c.apiKey) throw new Error("WhatsApp needs an access token or BSP API key")
    if (mode === "meta_cloud") {
      if (!c.phoneNumberId) throw new Error("Meta Cloud WhatsApp needs Phone number ID")
      const phone = await fetchJson(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(c.phoneNumberId)}?fields=display_phone_number,verified_name&access_token=${encodeURIComponent(c.accessToken)}`,
      )
      if (!phone.ok) throw new Error(phone.json?.error?.message || "WhatsApp phone number ID / token invalid")
      return {
        accountName: c.accountName || phone.json.verified_name || phone.json.display_phone_number || "WhatsApp",
        accountId: c.phoneNumberId,
        accessToken: c.accessToken,
        refreshToken: null,
        expiresIn: 60 * 60 * 24 * 60,
        scopes: ["whatsapp_business_messaging"],
        metadata: {
          stub: false,
          demo: false,
          mode: "credentials",
          providerMode: mode,
          phoneNumberId: c.phoneNumberId,
          wabaId: c.wabaId || null,
          displayPhone: phone.json.display_phone_number || null,
        },
      }
    }
    if (!c.apiKey && !c.accessToken) throw new Error("BSP WhatsApp needs API key/token")
    return {
      accountName: c.accountName || `${mode} WhatsApp`,
      accountId: c.phoneNumberId || c.wabaId || mode,
      accessToken: c.accessToken || c.apiKey,
      refreshToken: null,
      expiresIn: 60 * 60 * 24 * 365,
      scopes: [],
      metadata: {
        stub: false,
        demo: false,
        mode: "credentials",
        providerMode: mode,
        phoneNumberId: c.phoneNumberId || null,
        wabaId: c.wabaId || null,
        note: "BSP credentials stored; live send uses that provider’s API.",
      },
    }
  }

  if (provider === "instagram" || provider === "facebook") {
    if (!c.accessToken || !c.pageId) throw new Error("Page ID and page access token are required")
    const page = await fetchJson(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(c.pageId)}?fields=name,id&access_token=${encodeURIComponent(c.accessToken)}`,
    )
    if (!page.ok) throw new Error(page.json?.error?.message || "Facebook Page token/ID invalid")
    if (provider === "instagram") {
      if (!c.instagramBusinessId) throw new Error("Instagram business account ID is required")
      const ig = await fetchJson(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(c.instagramBusinessId)}?fields=id,username,name&access_token=${encodeURIComponent(c.accessToken)}`,
      )
      if (!ig.ok) throw new Error(ig.json?.error?.message || "Instagram business account ID invalid")
      return {
        accountName: c.accountName || ig.json.username || ig.json.name || page.json.name,
        accountId: c.instagramBusinessId,
        accessToken: c.accessToken,
        refreshToken: null,
        expiresIn: 60 * 60 * 24 * 60,
        scopes: ["pages_messaging", "instagram_manage_messages"],
        metadata: {
          stub: false,
          demo: false,
          mode: "credentials",
          pageId: c.pageId,
          pageName: page.json.name,
          instagramBusinessId: c.instagramBusinessId,
          username: ig.json.username || null,
        },
      }
    }
    return {
      accountName: c.accountName || page.json.name,
      accountId: c.pageId,
      accessToken: c.accessToken,
      refreshToken: null,
      expiresIn: 60 * 60 * 24 * 60,
      scopes: ["pages_manage_posts", "pages_read_engagement"],
      metadata: { stub: false, demo: false, mode: "credentials", pageId: c.pageId },
    }
  }

  if (
    provider === "google_search_console" ||
    provider === "google_analytics" ||
    provider === "google_business" ||
    provider === "google_ads" ||
    provider === "google_calendar" ||
    provider === "gmail" ||
    provider === "google_sheets"
  ) {
    if (!c.clientId || !c.clientSecret || !c.refreshToken) {
      throw new Error("Google integrations need OAuth client ID, client secret and refresh token")
    }
    const token = await googleAccessToken(c)
    if (provider === "google_search_console") {
      if (!c.siteUrl) throw new Error("Search Console needs siteUrl")
      const sites = await fetchJson("https://www.googleapis.com/webmasters/v3/sites", {
        headers: { authorization: `Bearer ${token.access_token}` },
      })
      if (!sites.ok) throw new Error(sites.json?.error?.message || "Search Console token invalid")
    }
    if (provider === "google_analytics" && !c.propertyId) throw new Error("GA4 propertyId is required")
    if (provider === "google_ads" && (!c.developerToken || !c.customerId)) {
      throw new Error("Google Ads needs developer token and customer ID")
    }
    if (provider === "google_sheets" && !c.spreadsheetId) throw new Error("Spreadsheet ID is required")
    return {
      accountName:
        c.accountName ||
        c.siteUrl ||
        c.propertyId ||
        c.customerId ||
        c.spreadsheetId ||
        c.calendarId ||
        "Google account",
      accountId: c.propertyId || c.siteUrl || c.customerId || c.accountId || c.spreadsheetId || c.calendarId || provider,
      accessToken: token.access_token,
      refreshToken: c.refreshToken,
      expiresIn: Number(token.expires_in || 3600),
      scopes: [],
      metadata: {
        stub: false,
        demo: false,
        mode: "credentials",
        clientId: c.clientId,
        siteUrl: c.siteUrl || null,
        propertyId: c.propertyId || null,
        customerId: c.customerId || null,
        developerTokenSet: Boolean(c.developerToken),
        spreadsheetId: c.spreadsheetId || null,
        calendarId: c.calendarId || "primary",
        locationId: c.locationId || null,
        gbpAccountId: c.accountId || null,
      },
      secrets: {
        clientSecret: c.clientSecret,
        developerToken: c.developerToken || null,
      },
    }
  }

  if (provider === "website_forms") {
    if (!c.webhookSecret) throw new Error("Webhook signing secret is required")
    return {
      accountName: c.accountName || "Website forms",
      accountId: "website_forms",
      accessToken: c.webhookSecret,
      refreshToken: null,
      expiresIn: 60 * 60 * 24 * 3650,
      scopes: [],
      metadata: { stub: false, demo: false, mode: "credentials" },
    }
  }

  if (provider === "zapier") {
    if (!c.webhookUrl) throw new Error("Zapier/Make catch hook URL is required")
    return {
      accountName: c.accountName || "Zapier / Make",
      accountId: c.webhookUrl,
      accessToken: c.webhookSecret || c.webhookUrl,
      refreshToken: null,
      expiresIn: 60 * 60 * 24 * 3650,
      scopes: [],
      metadata: { stub: false, demo: false, mode: "credentials", webhookUrl: c.webhookUrl },
    }
  }

  if (provider === "indiamart" || provider === "justdial") {
    if (!c.apiKey) throw new Error("API key is required")
    if (provider === "justdial" && !c.accountId) throw new Error("Justdial account/vendor ID is required")
    return {
      accountName: c.accountName || (provider === "indiamart" ? "IndiaMART" : "Justdial"),
      accountId: c.accountId || provider,
      accessToken: c.apiKey,
      refreshToken: null,
      expiresIn: 60 * 60 * 24 * 365,
      scopes: [],
      metadata: { stub: false, demo: false, mode: "credentials" },
    }
  }

  throw new Error(`No credential schema for ${provider}`)
}
