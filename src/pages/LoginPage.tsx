import { useEffect, useState, type FormEvent } from "react"
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom"
import { Eye, EyeOff } from "lucide-react"
import { AppThemeProvider, useAppTheme } from "../lib/app-theme"
import {
  getAuthConfig,
  getStoredToken,
  resetPasswordWithOtp,
  sendPasswordResetOtp,
  sendSignInOtp,
  signInEmail,
  signUpEmail,
  verifySignInOtp,
} from "../lib/auth-client"
import { refreshWorkspaces } from "../lib/workspaces"
import { Logo } from "../components/Logo"

type Mode = "password" | "otp" | "sign-up" | "forgot"

function PasswordField({
  value,
  onChange,
  autoComplete,
  label = "Password",
  placeholder = "At least 8 characters",
}: {
  value: string
  onChange: (value: string) => void
  autoComplete: string
  label?: string
  placeholder?: string
}) {
  const [show, setShow] = useState(false)
  return (
    <label className="mt-3 block text-[12px] text-[color:var(--app-muted)]">
      {label}
      <span className="relative mt-1.5 block">
        <input
          type={show ? "text" : "password"}
          required
          minLength={8}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 pr-11 text-sm text-[var(--app-ink)] outline-none focus:border-[#f04420]/60"
          placeholder={placeholder}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[color:var(--app-muted)] hover:bg-[var(--app-soft)] hover:text-[var(--app-ink)]"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </span>
    </label>
  )
}

function LoginForm() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get("next") || "/workspace"
  const { theme } = useAppTheme()
  const [mode, setMode] = useState<Mode>("password")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [otpSent, setOtpSent] = useState(false)
  const [devCode, setDevCode] = useState("")
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [busy, setBusy] = useState(false)
  const [inviteOnly, setInviteOnly] = useState(true)
  const [adminEmail, setAdminEmail] = useState("")
  const [adminBootstrapNeeded, setAdminBootstrapNeeded] = useState(false)

  useEffect(() => {
    void getAuthConfig()
      .then((cfg) => {
        setInviteOnly(cfg.inviteOnly)
        setAdminBootstrapNeeded(Boolean(cfg.adminBootstrapNeeded))
        if (cfg.defaultAdminEmail) setAdminEmail(cfg.defaultAdminEmail)
        if (cfg.adminBootstrapNeeded && cfg.defaultAdminEmail) {
          setEmail((current) => current || cfg.defaultAdminEmail)
        }
      })
      .catch(() => {
        /* keep defaults */
      })
  }, [])

  useEffect(() => {
    if (!adminBootstrapNeeded && mode === "sign-up") setMode("password")
  }, [adminBootstrapNeeded, mode])

  if (getStoredToken()) {
    return <Navigate to={next} replace />
  }

  async function finish() {
    await refreshWorkspaces()
    navigate(next, { replace: true })
  }

  function switchMode(nextMode: Mode) {
    setMode(nextMode)
    setError("")
    setNotice("")
    setOtpSent(false)
    setDevCode("")
    setCode("")
    setPassword("")
    setConfirmPassword("")
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError("")
    setNotice("")
    setBusy(true)
    try {
      if (mode === "sign-up") {
        await signUpEmail({ email, password, name })
        await finish()
        return
      }
      if (mode === "password") {
        await signInEmail({ email, password })
        await finish()
        return
      }
      if (mode === "forgot") {
        if (!otpSent) {
          const result = await sendPasswordResetOtp(email)
          setOtpSent(true)
          setDevCode(result.devCode || "")
          setNotice("We sent a reset code to your email.")
          return
        }
        if (password !== confirmPassword) {
          throw new Error("Passwords do not match")
        }
        await resetPasswordWithOtp({ email, code, password })
        await finish()
        return
      }
      if (!otpSent) {
        const result = await sendSignInOtp(email, name)
        setOtpSent(true)
        setDevCode(result.devCode || "")
        return
      }
      await verifySignInOtp(email, code)
      await finish()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in")
    } finally {
      setBusy(false)
    }
  }

  const tabs = (
    [
      ["password", "Password"],
      ["otp", "Email code"],
      ...(adminBootstrapNeeded ? ([["sign-up", "Admin setup"]] as const) : []),
    ] as const
  )

  return (
    <div className="app-shell min-h-svh" data-theme={theme}>
      <div className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-6 p-4">
        <div className="text-center">
          <Link to="/" className="inline-flex justify-center" aria-label="Zebriyo home">
            <Logo className={theme === "dark" ? "brightness-0 invert" : undefined} />
          </Link>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[var(--app-ink)]">
            {mode === "forgot" ? "Reset password" : "Sign in"}
          </h1>
          <p className="mt-1 text-[13px] text-[color:var(--app-muted)]">
            {mode === "forgot"
              ? "We’ll email a code, then you set a new password."
              : "Workspace and CRM are private to your account."}
          </p>
          {mode !== "forgot" ? (
            <p className="mt-3 rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2 text-[12px] text-[color:var(--app-muted)]">
              {adminBootstrapNeeded && adminEmail ? (
                <>
                  First-time admin setup for{" "}
                  <span className="font-semibold text-[var(--app-ink)]">{adminEmail}</span> only.
                </>
              ) : (
                <>
                  Team access is invite-only. Use the login your admin sent you
                  {inviteOnly ? "" : ""}.
                </>
              )}
            </p>
          ) : null}
        </div>

        <form
          onSubmit={onSubmit}
          className="rounded-[1.4rem] border border-[color:var(--app-border)] bg-[var(--app-card)] p-5 shadow-sm"
        >
          {mode !== "forgot" ? (
            <div className="mb-4 flex gap-1 rounded-xl bg-[var(--app-soft)] p-1">
              {tabs.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => switchMode(id)}
                  className={`flex-1 rounded-lg px-2 py-2 text-[12px] font-medium ${
                    mode === id
                      ? "bg-[var(--app-card)] text-[var(--app-ink)] shadow-sm"
                      : "text-[color:var(--app-muted)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}

          {mode === "sign-up" ? (
            <>
              <p className="mb-3 text-[12px] leading-relaxed text-[color:var(--app-muted)]">
                First-time admin setup only for{" "}
                <span className="font-medium text-[var(--app-ink)]">{adminEmail}</span>. After that,
                invite teammates from Workspace and we email their login.
              </p>
              <label className="block text-[12px] text-[color:var(--app-muted)]">
                Name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 text-sm text-[var(--app-ink)] outline-none focus:border-[#f04420]/60"
                  placeholder="Your name"
                />
              </label>
            </>
          ) : null}

          <label className="mt-3 block text-[12px] text-[color:var(--app-muted)]">
            Email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 text-sm text-[var(--app-ink)] outline-none focus:border-[#f04420]/60"
              placeholder="you@company.com"
            />
          </label>

          {mode === "password" || mode === "sign-up" ? (
            <PasswordField
              value={password}
              onChange={setPassword}
              autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
            />
          ) : null}

          {mode === "forgot" && otpSent ? (
            <>
              <label className="mt-3 block text-[12px] text-[color:var(--app-muted)]">
                Reset code
                <input
                  required
                  inputMode="numeric"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 text-sm text-[var(--app-ink)] outline-none focus:border-[#f04420]/60"
                  placeholder="6-digit code"
                />
              </label>
              <PasswordField
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                label="New password"
              />
              <PasswordField
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
                label="Confirm new password"
              />
            </>
          ) : null}

          {mode === "otp" && otpSent ? (
            <label className="mt-3 block text-[12px] text-[color:var(--app-muted)]">
              Sign-in code
              <input
                required
                inputMode="numeric"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 text-sm text-[var(--app-ink)] outline-none focus:border-[#f04420]/60"
                placeholder="6-digit code"
              />
            </label>
          ) : null}

          {devCode ? (
            <p className="mt-2 rounded-xl bg-[var(--app-soft)] px-3 py-2 text-[12px] text-[color:var(--app-muted)]">
              Dev code: <span className="font-semibold text-[var(--app-ink)]">{devCode}</span>
            </p>
          ) : null}

          {notice ? <p className="mt-3 text-[12px] text-[color:var(--app-muted)]">{notice}</p> : null}
          {error ? <p className="mt-3 text-[12px] text-red-500">{error}</p> : null}

          <button
            type="submit"
            disabled={busy}
            className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#f04420] text-sm font-medium text-white disabled:opacity-60"
          >
            {busy
              ? "Please wait…"
              : mode === "forgot" && !otpSent
                ? "Send reset code"
                : mode === "forgot"
                  ? "Update password"
                  : mode === "otp" && !otpSent
                    ? "Send code"
                    : mode === "sign-up"
                      ? "Create admin account"
                      : "Sign in"}
          </button>

          {mode === "password" ? (
            <button
              type="button"
              onClick={() => switchMode("forgot")}
              className="mt-3 w-full text-center text-[12px] font-medium text-[color:var(--app-muted)] hover:text-[var(--app-ink)]"
            >
              Forgot password?
            </button>
          ) : null}

          {mode === "forgot" ? (
            <button
              type="button"
              onClick={() => switchMode("password")}
              className="mt-3 w-full text-center text-[12px] font-medium text-[color:var(--app-muted)] hover:text-[var(--app-ink)]"
            >
              Back to sign in
            </button>
          ) : null}
        </form>

        <p className="text-center text-[12px] text-[color:var(--app-faint)]">
          <Link to="/" className="hover:text-[var(--app-ink)]">
            Back to marketing site
          </Link>
        </p>
      </div>
    </div>
  )
}

export function LoginPage() {
  return (
    <AppThemeProvider>
      <LoginForm />
    </AppThemeProvider>
  )
}
