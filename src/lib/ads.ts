declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
  }
}

const ADS_ID = "AW-18622993583"
const CONVERSION_SEND_TO = "AW-18622993583/UETACMfqgcgdEK-pkbBF"

/** Google Ads conversion — fire once on the thank-you / success step. */
export function trackAdsConversion(value = 1, currency = "INR") {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return
  window.gtag("event", "conversion", {
    send_to: CONVERSION_SEND_TO,
    value,
    currency,
  })
}

export { ADS_ID, CONVERSION_SEND_TO }
