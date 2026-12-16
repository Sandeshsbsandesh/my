/** Shared OpenAI chat helper (same stack as OCR / agent briefing). */

function envGet(env, key, fallback = "") {
  return env?.[key] || (typeof process !== "undefined" ? process.env?.[key] : "") || fallback
}

export function openaiConfig(env = {}) {
  return {
    apiKey: envGet(env, "OPENAI_API_KEY"),
    baseUrl: envGet(env, "OPENAI_BASE_URL", "https://api.openai.com/v1").replace(/\/$/, ""),
    model: envGet(env, "OPENAI_MODEL", "gpt-6.1-terra"),
  }
}

function extractMessageText(message) {
  if (!message || typeof message !== "object") return ""
  const content = message.content
  if (typeof content === "string") return content
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part
        if (part?.type === "text" && part.text) return part.text
        if (typeof part?.text === "string") return part.text
        return ""
      })
      .filter(Boolean)
      .join(" ")
  }
  if (typeof message.refusal === "string") return message.refusal
  return ""
}

/**
 * Chat completion for gpt-6.1-terra-style models:
 * - max_completion_tokens (not max_tokens)
 * - no custom temperature
 * - higher completion budget so reasoning models still leave room for visible text
 */
export async function openaiChat(env = {}, { system, user, maxTokens = 60 } = {}) {
  const { apiKey, baseUrl, model } = openaiConfig(env)
  if (!apiKey) throw new Error("OPENAI_API_KEY not configured")

  // Reasoning models spend completion tokens internally; keep headroom for the visible answer.
  const completionBudget = Math.min(Math.max(Number(maxTokens) || 60, 64), 1024)

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_completion_tokens: completionBudget,
      messages: [
        { role: "system", content: String(system || "").slice(0, 1200) },
        { role: "user", content: String(user || "").slice(0, 2800) },
      ],
    }),
  })

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const detail = payload?.error?.message || `OpenAI ${response.status}`
    throw new Error(detail)
  }

  const choice = payload?.choices?.[0] || {}
  const text = extractMessageText(choice.message).replace(/\s+/g, " ").trim()
  const usage = payload?.usage || {}
  return {
    text,
    finishReason: choice.finish_reason || "",
    usage: {
      prompt_tokens: Number(usage.prompt_tokens || 0),
      completion_tokens: Number(usage.completion_tokens || 0),
      total_tokens: Number(usage.total_tokens || 0),
      reasoning_tokens: Number(usage.completion_tokens_details?.reasoning_tokens || 0),
    },
  }
}
