const TOKEN_KEY = "zebriyo-auth-token"
const USER_KEY = "zebriyo-auth-user"

export type AuthUser = {
  id: string
  email: string
  name: string
  isAdmin?: boolean
}

type AuthResult = {
  ok: true
  token: string
  user: AuthUser
}

function apiUrl(path: string) {
  return new URL(path, `${window.location.origin}${import.meta.env.BASE_URL}`).toString()
}

export function getStoredToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) || ""
  } catch {
    return ""
  }
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

function persistSession(token: string, user: AuthUser) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  } catch {
    /* ignore */
  }
}

async function authFetch<T>(action: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(`/api/crm/auth?action=${encodeURIComponent(action)}`), {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(getStoredToken() ? { authorization: `Bearer ${getStoredToken()}` } : {}),
      ...(init?.headers || {}),
    },
  })
  const payload = (await response.json().catch(() => null)) as T & { ok?: boolean; error?: string }
  if (!response.ok || (payload && "ok" in payload && payload.ok === false)) {
    throw new Error((payload as { error?: string })?.error || `Auth failed (${response.status})`)
  }
  return payload
}

export async function getAuthConfig() {
  return authFetch<{
    ok: true
    inviteOnly: boolean
    defaultAdminEmail: string
    adminBootstrapNeeded: boolean
  }>("config", {
    method: "GET",
  })
}

export async function getSession(): Promise<AuthUser | null> {
  const token = getStoredToken()
  if (!token) return null
  try {
    const data = await authFetch<{ ok: true; user: AuthUser }>("session", { method: "GET" })
    persistSession(token, data.user)
    return data.user
  } catch {
    clearSession()
    return null
  }
}

export async function signUpEmail(input: { email: string; password: string; name?: string }) {
  const data = await authFetch<AuthResult>("sign-up", {
    method: "POST",
    body: JSON.stringify(input),
  })
  persistSession(data.token, data.user)
  return data
}

export async function signInEmail(input: { email: string; password: string }) {
  const data = await authFetch<AuthResult>("sign-in", {
    method: "POST",
    body: JSON.stringify(input),
  })
  persistSession(data.token, data.user)
  return data
}

export async function sendSignInOtp(email: string, name?: string) {
  return sendOtp(email, "sign_in", name)
}

export async function sendPasswordResetOtp(email: string) {
  return sendOtp(email, "reset_password")
}

async function sendOtp(email: string, purpose: "sign_in" | "reset_password", name?: string) {
  const response = await fetch(apiUrl("/api/crm/send-otp"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, name, purpose }),
  })
  const payload = (await response.json().catch(() => null)) as {
    ok?: boolean
    error?: string
    mailed?: boolean
    purpose?: string
    devCode?: string
    message?: string
  }
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.error || `Could not send code (${response.status})`)
  }
  return payload as { ok: true; mailed: boolean; purpose?: string; devCode?: string; message?: string }
}

export async function verifySignInOtp(email: string, code: string) {
  const data = await authFetch<AuthResult>("verify-otp", {
    method: "POST",
    body: JSON.stringify({ email, code }),
  })
  persistSession(data.token, data.user)
  return data
}

export async function resetPasswordWithOtp(input: { email: string; code: string; password: string }) {
  const data = await authFetch<AuthResult & { message?: string }>("reset-password", {
    method: "POST",
    body: JSON.stringify(input),
  })
  persistSession(data.token, data.user)
  return data
}

export async function changePassword(input: { currentPassword: string; password: string }) {
  return authFetch<{ ok: true; message: string }>("change-password", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function inviteUser(input: {
  email: string
  name?: string
  password?: string
  workspaceSlug?: string
  role?: string
  loginOrigin?: string
}) {
  return authFetch<{
    ok: true
    created: boolean
    mailed: boolean
    mailError?: string
    message: string
    user: AuthUser
    credentials: { email: string; password: string; loginUrl: string }
  }>("invite-user", {
    method: "POST",
    body: JSON.stringify({
      ...input,
      loginOrigin: input.loginOrigin || (typeof window !== "undefined" ? window.location.origin : undefined),
    }),
  })
}

export type OrgMember = {
  id: string
  email: string
  name: string
  role: string
  createdAt?: string
  isAdmin?: boolean
}

export async function listOrgMembers(orgSlug: string) {
  const response = await fetch(
    apiUrl(`/api/crm/auth?action=members&org=${encodeURIComponent(orgSlug)}`),
    {
      headers: {
        ...(getStoredToken() ? { authorization: `Bearer ${getStoredToken()}` } : {}),
      },
    },
  )
  const payload = (await response.json().catch(() => null)) as {
    ok?: boolean
    error?: string
    org?: { id: string; name: string; slug: string }
    members?: OrgMember[]
  }
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.error || `Members failed (${response.status})`)
  }
  return {
    org: payload.org!,
    members: payload.members || [],
  }
}

export async function updateOrgMember(input: {
  userId: string
  workspaceSlug: string
  name?: string
  role?: string
}) {
  return authFetch<{
    ok: true
    member: OrgMember
    message: string
  }>("update-member", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function removeOrgMember(input: { userId: string; workspaceSlug: string }) {
  return authFetch<{ ok: true; message: string }>("remove-member", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

/** Resend login credentials (new temporary password + email). */
export async function resendInvite(input: {
  email: string
  name?: string
  workspaceSlug: string
  role?: string
}) {
  return inviteUser(input)
}

export async function signOut() {
  clearSession()
}

export async function authHeaders(): Promise<HeadersInit> {
  const token = getStoredToken()
  return token ? { authorization: `Bearer ${token}` } : {}
}
