import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  BarChart3,
  Bell,
  Bookmark,
  Bot,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clapperboard,
  Gauge,
  Globe2,
  Eye,
  EyeOff,
  Home,
  KeyRound,
  LayoutGrid,
  LogOut,
  Megaphone,
  Moon,
  Palette,
  Plus,
  Plug,
  Printer,
  Rocket,
  Search,
  Sparkles,
  Sun,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react"
import { Logo } from "../Logo"
import { site } from "../../data/site"
import { cn } from "../../lib/cn"
import { AppThemeProvider, useAppTheme } from "../../lib/app-theme"
import { changePassword, getStoredUser, signOut } from "../../lib/auth-client"
import { creatorsModules, type CreatorsModuleId } from "../../data/creators"

const creatorsFlyoutIcons: Record<CreatorsModuleId, LucideIcon> = {
  overview: Clapperboard,
  "brand-kit": Palette,
  "influencer-hub": Users,
  "content-studio": Sparkles,
  publisher: CalendarDays,
  "boost-pr": Rocket,
  "campaign-planner": Megaphone,
  "design-print": Printer,
  analytics: BarChart3,
  approvals: CheckSquare,
  usage: Gauge,
}
import {
  createWorkspace,
  getActiveWorkspaceId,
  listWorkspaces,
  normalizeWebsiteUrl,
  refreshWorkspaces,
  switchWorkspace,
  updateWorkspaceWebsite,
  WORKSPACE_CHANGE_EVENT,
  type Workspace,
} from "../../lib/workspaces"

/** Product switcher on the slim left rail (not CRM page nav). */
export type AppNavId = "websites" | "crm" | "marketing" | "creators" | "home"

type ProductRailItem = {
  id: AppNavId
  label: string
  icon: typeof Home
}

const productRail: ProductRailItem[] = [
  { id: "websites", label: "Website", icon: Globe2 },
  { id: "crm", label: "Agent sales", icon: Bot },
  { id: "marketing", label: "Marketing", icon: Megaphone },
  { id: "creators", label: "Creators space", icon: Clapperboard },
]

function productActiveId(pathname: string, fallback?: AppNavId): AppNavId {
  if (pathname === "/crm" || pathname.startsWith("/crm/")) return "crm"
  if (pathname === "/creators" || pathname.startsWith("/creators/")) return "creators"
  if (pathname === "/workspace") return fallback === "websites" ? "websites" : fallback || "crm"
  return fallback || "crm"
}

type SideItem = {
  id: string
  title: string
  meta?: string
  href?: string
  onClick?: () => void
  active?: boolean
  tone?: "cream" | "mint" | "lilac" | "peach"
  icon?: LucideIcon
}

type AppShellProps = {
  activeNav?: AppNavId
  title: string
  subtitle?: string
  sideTitle?: string
  sideSections?: Array<{ label: string; items: SideItem[] }>
  tabs?: Array<{ id: string; label: string; active?: boolean; onClick?: () => void }>
  rightPanel?: ReactNode
  children: ReactNode
  actions?: ReactNode
  /** Tighter title / tabs — used by CRM. */
  compact?: boolean
  /** Collapse left sales sidebar to shortcut icons (e.g. Sequences). */
  sideRail?: "full" | "icons"
  /** Collapse right tools to a narrow icon rail (e.g. Sequences). */
  rightRail?: "full" | "icons"
}

const toneClass: Record<NonNullable<SideItem["tone"]>, string> = {
  cream: "bg-[#f3efe4] text-[#1c1f2a]",
  mint: "bg-[#d8f0e4] text-[#1c1f2a]",
  lilac: "bg-[#ddd6f5] text-[#1c1f2a]",
  peach: "bg-[#f6dfd0] text-[#1c1f2a]",
}

export function AppShell(props: AppShellProps) {
  return (
    <AppThemeProvider>
      <AppShellFrame {...props} />
    </AppThemeProvider>
  )
}

function AppShellFrame({
  activeNav = "crm",
  title,
  subtitle,
  sideTitle = "Products",
  sideSections,
  tabs,
  rightPanel,
  children,
  actions,
  compact = false,
  sideRail = "full",
  rightRail = "full",
}: AppShellProps) {
  const sideCollapsed = sideRail === "icons"
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { theme, toggleTheme } = useAppTheme()
  const currentProduct = productActiveId(pathname, activeNav)
  const [workspaces, setWorkspaces] = useState<Workspace[]>(() => listWorkspaces())
  const [activeWorkspaceId, setActiveId] = useState(() => getActiveWorkspaceId())
  const [pickerOpen, setPickerOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [newName, setNewName] = useState("")
  const [createError, setCreateError] = useState("")
  const [websiteOpen, setWebsiteOpen] = useState(false)
  const [websiteUrl, setWebsiteUrl] = useState("")
  const [websiteError, setWebsiteError] = useState("")
  const [marketingOpen, setMarketingOpen] = useState(false)
  const [creatorsOpen, setCreatorsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [changePwOpen, setChangePwOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showCurrentPw, setShowCurrentPw] = useState(false)
  const [showNewPw, setShowNewPw] = useState(false)
  const [changePwBusy, setChangePwBusy] = useState(false)
  const [changePwError, setChangePwError] = useState("")
  const [changePwNotice, setChangePwNotice] = useState("")
  const authUser = getStoredUser()
  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) ||
    (activeWorkspaceId
      ? { id: activeWorkspaceId, name: activeWorkspaceId, slug: activeWorkspaceId, createdAt: "" }
      : undefined)

  const profileInitials = (() => {
    const source = (authUser?.name || authUser?.email || "?").trim()
    const parts = source.split(/[\s@._-]+/).filter(Boolean)
    return ((parts[0]?.[0] || "?") + (parts[1]?.[0] || "")).toUpperCase()
  })()

  function openWebsiteModal() {
    setWebsiteUrl(activeWorkspace?.websiteUrl || "")
    setWebsiteError("")
    setWebsiteOpen(true)
  }

  function onSaveWebsite(event: FormEvent) {
    event.preventDefault()
    const normalized = normalizeWebsiteUrl(websiteUrl)
    if (!normalized) {
      setWebsiteError("Paste a website URL to continue")
      return
    }
    try {
      void new URL(normalized)
    } catch {
      setWebsiteError("That doesn’t look like a valid URL")
      return
    }
    try {
      const workspace = updateWorkspaceWebsite(activeWorkspaceId, normalized)
      setWorkspaces(listWorkspaces())
      setWebsiteUrl(workspace.websiteUrl || normalized)
      setWebsiteError("")
      setWebsiteOpen(false)
    } catch (err) {
      setWebsiteError(err instanceof Error ? err.message : "Could not save website")
    }
  }

  useEffect(() => {
    let cancelled = false
    void refreshWorkspaces()
      .then((list) => {
        if (cancelled) return
        setWorkspaces(list)
        setActiveId(getActiveWorkspaceId())
      })
      .catch(() => {
        if (!cancelled) {
          setWorkspaces(listWorkspaces())
          setActiveId(getActiveWorkspaceId())
        }
      })
    return () => {
      cancelled = true
    }
  }, [pathname])

  useEffect(() => {
    function onWorkspaceChange() {
      setWorkspaces(listWorkspaces())
      setActiveId(getActiveWorkspaceId())
    }
    window.addEventListener(WORKSPACE_CHANGE_EVENT, onWorkspaceChange)
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, onWorkspaceChange)
  }, [])

  function openCreate() {
    setPickerOpen(false)
    setNewName("")
    setCreateError("")
    setCreateOpen(true)
  }

  function selectWorkspace(id: string) {
    const workspace = switchWorkspace(id)
    setActiveId(workspace.id)
    setWorkspaces(listWorkspaces())
    setPickerOpen(false)
    // Stay on the current page — workspace id drives data; do not bounce to /workspace.
  }

  async function onCreateWorkspace(event: FormEvent) {
    event.preventDefault()
    try {
      const workspace = await createWorkspace(newName)
      setWorkspaces(listWorkspaces())
      setActiveId(workspace.id)
      setCreateOpen(false)
      setNewName("")
      navigate("/workspace")
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Could not create workspace")
    }
  }

  async function onSignOut() {
    setProfileOpen(false)
    await signOut()
    navigate("/login")
  }

  async function onChangePassword(event: FormEvent) {
    event.preventDefault()
    setChangePwError("")
    setChangePwNotice("")
    if (newPassword.length < 8) {
      setChangePwError("New password must be 8+ characters")
      return
    }
    if (newPassword !== confirmPassword) {
      setChangePwError("Passwords do not match")
      return
    }
    setChangePwBusy(true)
    try {
      await changePassword({ currentPassword, password: newPassword })
      setChangePwNotice("Password changed")
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch (err) {
      setChangePwError(err instanceof Error ? err.message : "Could not change password")
    } finally {
      setChangePwBusy(false)
    }
  }

  function ProfileMenu({
    placement = "dropdown",
    align = "left",
  }: {
    placement?: "dropdown" | "rail"
    align?: "left" | "right"
  }) {
    if (!authUser) return null
    return (
      <div className="relative z-50">
        <button
          type="button"
          onClick={() => {
            setPickerOpen(false)
            setProfileOpen((open) => !open)
          }}
          className="grid size-10 place-items-center rounded-2xl bg-[var(--app-soft-2)] text-[11px] font-semibold text-[var(--app-ink)] ring-1 ring-[color:var(--app-border)] hover:bg-[var(--app-hover)]"
          aria-label="Account menu"
          aria-expanded={profileOpen}
          aria-haspopup="menu"
          title={authUser.email}
        >
          {profileInitials || <UserRound className="size-4" />}
        </button>
        {profileOpen ? (
          <>
            <button
              type="button"
              className="fixed inset-0 z-40 cursor-default"
              aria-label="Close account menu"
              onClick={() => setProfileOpen(false)}
            />
            <div
              className={cn(
                "z-50 w-56 overflow-hidden rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-card)] p-1.5 shadow-xl",
                placement === "rail"
                  ? "absolute bottom-0 left-[calc(100%+0.55rem)]"
                  : cn(
                      "absolute top-[calc(100%+0.4rem)]",
                      align === "right" ? "right-0" : "left-0",
                    ),
              )}
              role="menu"
            >
              <div className="rounded-xl px-2.5 py-2">
                <p className="truncate text-[13px] font-semibold text-[var(--app-ink)]">
                  {authUser.name || authUser.email}
                </p>
                <p className="truncate text-[11px] text-[color:var(--app-muted)]">{authUser.email}</p>
                {authUser.isAdmin ? (
                  <span className="mt-1.5 inline-flex rounded-full bg-[#f04420] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-white">
                    Admin
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false)
                  setChangePwOpen(true)
                  setChangePwError("")
                  setChangePwNotice("")
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[12px] font-medium text-[var(--app-ink)] hover:bg-[var(--app-hover)]"
              >
                <KeyRound className="size-3.5 text-[color:var(--app-muted)]" />
                Change password
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => void onSignOut()}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[12px] font-medium text-[var(--app-ink)] hover:bg-[var(--app-hover)]"
              >
                <LogOut className="size-3.5 text-[color:var(--app-muted)]" />
                Log out
              </button>
            </div>
          </>
        ) : null}
      </div>
    )
  }

  const sections = sideSections || [
    {
      label: "Workspace",
      items: [
        {
          id: "overview",
          title: "Overview",
          meta: "Hub home",
          href: "/workspace",
          tone: "cream" as const,
          active: pathname === "/workspace",
          icon: LayoutGrid,
        },
        {
          id: "agent-sales",
          title: "Agent sales",
          meta: "Leads & follow-ups",
          href: "/crm",
          tone: "mint" as const,
          active: pathname === "/crm",
          icon: Bot,
        },
      ],
    },
  ]

  return (
    <div className="app-shell min-h-svh" data-theme={theme}>
      <div className="mx-auto flex min-h-svh max-w-[1600px] gap-3 p-3 lg:gap-4 lg:p-4">
        <aside
          className={cn(
            "sticky top-3 z-40 hidden h-[calc(100svh-1.5rem)] w-[4.5rem] shrink-0 flex-col rounded-[1.4rem] bg-[var(--app-panel)] px-2 py-4 sm:flex lg:top-4 lg:h-[calc(100svh-2rem)]",
            profileOpen || marketingOpen || creatorsOpen ? "overflow-visible" : "overflow-hidden",
          )}
        >
          {(marketingOpen || creatorsOpen) && !profileOpen ? (
            <button
              type="button"
              className="fixed inset-0 z-40 cursor-default bg-[color:var(--app-ink)]/20 backdrop-blur-[3px] transition-opacity"
              aria-label="Close submenu"
              onClick={() => {
                setMarketingOpen(false)
                setCreatorsOpen(false)
              }}
            />
          ) : null}
          <Link
            to="/workspace"
            className="relative z-50 mx-auto block size-10 shrink-0 overflow-hidden rounded-2xl ring-1 ring-[color:var(--app-border)]"
            aria-label={`${site.name} Workspace`}
          >
            <Logo size="mark" className={theme === "dark" ? "brightness-0 invert" : undefined} />
          </Link>
          <nav
            className="app-sidebar-scroll relative z-50 mt-6 flex min-h-0 flex-1 flex-col items-center gap-1.5 overflow-y-auto overscroll-contain"
            aria-label="Products"
          >
            {productRail.map((item) => {
              const Icon = item.icon
              const hasSubmenu = item.id === "marketing" || item.id === "creators"
              const submenuOpen =
                (item.id === "marketing" && marketingOpen) || (item.id === "creators" && creatorsOpen)
              const on =
                (item.id === "websites" && websiteOpen) ||
                submenuOpen ||
                (item.id === currentProduct && !websiteOpen && !marketingOpen && !creatorsOpen)
              const className = cn(
                "relative grid size-11 place-items-center rounded-2xl transition-colors",
                on
                  ? "bg-[var(--app-active-bg)] text-[var(--app-active-fg)]"
                  : "text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]",
              )

              const railLabel = (
                <span className="mt-0.5 max-w-[3.6rem] text-center text-[9px] font-medium leading-tight text-[color:var(--app-faint)]">
                  {item.label}
                </span>
              )

              if (item.id === "websites") {
                return (
                  <div key={item.id} className="flex flex-col items-center">
                    <button
                      type="button"
                      title={item.label}
                      onClick={() => {
                        setMarketingOpen(false)
                        setCreatorsOpen(false)
                        openWebsiteModal()
                      }}
                      className={className}
                    >
                      <Icon className="size-[1.15rem]" />
                    </button>
                    {railLabel}
                  </div>
                )
              }

              if (item.id === "crm") {
                return (
                  <div key={item.id} className="flex flex-col items-center">
                    <Link
                      to="/crm"
                      title={item.label}
                      onClick={() => {
                        setMarketingOpen(false)
                        setCreatorsOpen(false)
                      }}
                      className={className}
                    >
                      <Icon className="size-[1.15rem]" />
                    </Link>
                    {railLabel}
                  </div>
                )
              }

              return (
                <div key={item.id} className="relative flex flex-col items-center">
                  <button
                    type="button"
                    title={item.label}
                    aria-expanded={submenuOpen}
                    onClick={() => {
                      if (item.id === "marketing") {
                        setCreatorsOpen(false)
                        setMarketingOpen((v) => !v)
                      } else {
                        setMarketingOpen(false)
                        setCreatorsOpen((v) => !v)
                      }
                    }}
                    className={className}
                  >
                    <Icon className="size-[1.15rem]" />
                    {hasSubmenu ? (
                      <span
                        className={cn(
                          "absolute -right-1 top-1/2 size-0 -translate-y-1/2 border-y-[5px] border-y-transparent border-l-[6px] border-l-[color:var(--app-faint)] transition-opacity",
                          submenuOpen ? "opacity-100 border-l-[var(--app-ink)]" : "opacity-40",
                        )}
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                  {railLabel}
                </div>
              )
            })}
          </nav>

          {marketingOpen || creatorsOpen ? (
            <div className="absolute left-[calc(100%+0.45rem)] top-[7.25rem] z-50 w-[14.5rem] overflow-hidden rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-card)] shadow-[0_12px_28px_rgba(28,31,42,0.12)]">
              {marketingOpen ? (
                <>
                  <div className="flex items-center justify-between gap-2 border-b border-[color:var(--app-border)] px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--app-faint)]">
                      Marketing
                    </p>
                    <span className="text-[10px] text-[color:var(--app-faint)]">2</span>
                  </div>
                  <div className="space-y-0.5 p-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMarketingOpen(false)
                        navigate("/digital-marketing")
                      }}
                      className="flex h-8 w-full items-center justify-between rounded-lg border border-[#f04420] px-2.5 text-left text-[12px] font-semibold text-[#f04420] hover:bg-[#f04420]/08"
                    >
                      All Marketing
                      <ChevronRight className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMarketingOpen(false)
                        navigate("/crm?nav=settings")
                      }}
                      className="flex h-9 w-full items-center gap-2 rounded-lg px-1.5 text-left hover:bg-[var(--app-hover)]"
                    >
                      <span className="grid size-7 place-items-center rounded-full bg-[#f04420]/12 text-[#f04420]">
                        <Plug className="size-3.5" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-[var(--app-ink)]">
                        Integrations
                      </span>
                      <ChevronRight className="size-3.5 shrink-0 text-[color:var(--app-faint)]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMarketingOpen(false)
                        navigate("/crm?nav=settings")
                      }}
                      className="flex h-9 w-full items-center gap-2 rounded-lg px-1.5 text-left hover:bg-[var(--app-hover)]"
                    >
                      <span className="grid size-7 place-items-center rounded-full bg-[#f04420]/12 text-[#f04420]">
                        <Megaphone className="size-3.5" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-[var(--app-ink)]">
                        Channels
                      </span>
                      <span className="grid size-4 place-items-center rounded-full bg-[var(--app-soft-2)] text-[9px] font-semibold text-[color:var(--app-muted)]">
                        3
                      </span>
                      <ChevronRight className="size-3.5 shrink-0 text-[color:var(--app-faint)]" />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 border-b border-[color:var(--app-border)] px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--app-faint)]">
                      Creators
                    </p>
                    <span className="text-[10px] text-[color:var(--app-faint)]">
                      {creatorsModules.filter((m) => m.group === "modules").length}
                    </span>
                  </div>
                  <div className="max-h-[min(22rem,70vh)] space-y-0.5 overflow-y-auto p-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCreatorsOpen(false)
                        navigate("/creators")
                      }}
                      className="flex h-8 w-full items-center justify-between rounded-lg border border-[#f04420] px-2.5 text-left text-[12px] font-semibold text-[#f04420] hover:bg-[#f04420]/08"
                    >
                      All modules
                      <ChevronRight className="size-3.5" />
                    </button>
                    {creatorsModules
                      .filter((m) => m.group === "modules")
                      .map((m) => {
                        const Icon = creatorsFlyoutIcons[m.id] || Clapperboard
                        return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setCreatorsOpen(false)
                            navigate(m.path)
                          }}
                          className="flex h-9 w-full items-center gap-2 rounded-lg px-1.5 text-left hover:bg-[var(--app-hover)]"
                        >
                          <span className="grid size-7 place-items-center rounded-full bg-[#f04420]/12 text-[#f04420]">
                            <Icon className="size-3.5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12px] font-medium text-[var(--app-ink)]">
                              {m.title}
                            </span>
                            <span className="block truncate text-[10px] text-[color:var(--app-muted)]">
                              {m.service}
                            </span>
                          </span>
                          <ChevronRight className="size-3.5 shrink-0 text-[color:var(--app-faint)]" />
                        </button>
                        )
                      })}
                    <div className="my-1 border-t border-[color:var(--app-border)] pt-1">
                      <p className="px-1.5 pb-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[color:var(--app-faint)]">
                        Shared
                      </p>
                      {creatorsModules
                        .filter((m) => m.group === "shared")
                        .map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setCreatorsOpen(false)
                              navigate(m.path)
                            }}
                            className="flex h-8 w-full items-center justify-between rounded-lg px-1.5 text-left hover:bg-[var(--app-hover)]"
                          >
                            <span className="truncate text-[12px] font-medium text-[var(--app-ink)]">{m.title}</span>
                            <ChevronRight className="size-3.5 shrink-0 text-[color:var(--app-faint)]" />
                          </button>
                        ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : null}

          <div
            className={cn(
              "relative z-50 mt-auto flex shrink-0 flex-col items-center gap-3 pt-3",
              profileOpen ? "overflow-visible" : "overflow-hidden",
            )}
          >
            <ProfileMenu placement="rail" />
            <button
              type="button"
              onClick={toggleTheme}
              className="grid size-10 place-items-center rounded-2xl text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Light theme" : "Dark theme"}
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-2xl text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
              aria-label="Bookmarks"
            >
              <Bookmark className="size-4" />
            </button>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-2xl text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
              aria-label="Notifications"
            >
              <Bell className="size-4" />
            </button>
            <div className="rounded-2xl bg-[var(--app-card)] px-2 py-3 text-center">
              <div className="mx-auto grid size-9 place-items-center rounded-full border-2 border-[#f04420]/70 text-[10px] font-semibold text-[#f04420]">
                75%
              </div>
              <p className="mt-2 text-[9px] leading-tight text-[color:var(--app-faint)]">Plan</p>
            </div>
          </div>
        </aside>

        <aside
          className={cn(
            "sticky top-4 hidden h-[calc(100svh-2rem)] shrink-0 flex-col rounded-[1.4rem] bg-[var(--app-panel)] lg:flex",
            sideCollapsed ? "w-[6.25rem] items-center px-1.5 py-3" : "w-[15.5rem] p-4",
            pickerOpen ? "z-50 overflow-visible" : "z-20 overflow-hidden",
          )}
        >
          {pickerOpen ? (
            <button
              type="button"
              className="fixed inset-0 z-40 cursor-default bg-transparent"
              aria-label="Close workspace switcher"
              onClick={() => setPickerOpen(false)}
            />
          ) : null}
          {sideCollapsed ? (
            <>
              <div className="relative z-50 w-full px-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setPickerOpen((open) => !open)
                    void refreshWorkspaces()
                      .then((list) => setWorkspaces(list))
                      .catch(() => setWorkspaces(listWorkspaces()))
                  }}
                  className="flex w-full flex-col items-center gap-1 rounded-xl px-1 py-2 text-center hover:bg-[var(--app-hover)]"
                  title={`${activeWorkspace?.name || "Workspace"} — switch workspace`}
                  aria-label={`Workspace: ${activeWorkspace?.name || "Workspace"}`}
                  aria-expanded={pickerOpen}
                  aria-haspopup="listbox"
                >
                  <span className="grid size-9 place-items-center overflow-hidden rounded-2xl bg-[#f04420]/15 text-[11px] font-bold tracking-tight text-[#f04420]">
                    {activeWorkspace?.logoUrl ? (
                      <img
                        src={activeWorkspace.logoUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (activeWorkspace?.name || "WS")
                        .split(/\s+/)
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((p) => p[0]?.toUpperCase() || "")
                        .join("") || "WS"
                    )}
                  </span>
                  <span className="line-clamp-2 w-full px-0.5 text-[10px] font-semibold leading-tight text-[var(--app-ink)]">
                    {activeWorkspace?.name || "Workspace"}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[9px] text-[color:var(--app-faint)]">
                    Switch
                    <ChevronDown className={cn("size-2.5 transition-transform", pickerOpen && "rotate-180")} />
                  </span>
                </button>
                {pickerOpen ? (
                  <div
                    className="absolute left-[calc(100%+0.45rem)] top-0 z-50 w-56 overflow-hidden rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-card)] p-1.5 shadow-[0_12px_28px_rgba(28,31,42,0.14)]"
                    role="listbox"
                  >
                    <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--app-faint)]">
                      Workspaces
                    </p>
                    {workspaces.length === 0 ? (
                      <p className="px-2.5 py-2 text-[12px] text-[color:var(--app-muted)]">No workspaces loaded</p>
                    ) : (
                      workspaces.map((workspace) => (
                        <button
                          key={workspace.id}
                          type="button"
                          role="option"
                          aria-selected={workspace.id === activeWorkspace?.id}
                          onClick={() => selectWorkspace(workspace.id)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[12px]",
                            workspace.id === activeWorkspace?.id
                              ? "bg-[var(--app-active-bg)] text-[var(--app-active-fg)]"
                              : "text-[var(--app-ink)] hover:bg-[var(--app-hover)]",
                          )}
                        >
                          <span className="truncate font-medium">{workspace.name}</span>
                          {workspace.id === activeWorkspace?.id ? (
                            <span className="text-[10px] opacity-60">Active</span>
                          ) : null}
                        </button>
                      ))
                    )}
                    <button
                      type="button"
                      onClick={openCreate}
                      className="mt-1 flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[12px] font-medium text-[#f04420] hover:bg-[var(--app-hover)]"
                    >
                      <Plus className="size-3.5" />
                      New workspace
                    </button>
                  </div>
                ) : null}
              </div>
              <div className="my-2 h-px w-9 bg-[color:var(--app-border)]" />
              <nav
                className="app-sidebar-scroll flex min-h-0 w-full flex-1 flex-col items-stretch gap-1 overflow-y-auto overscroll-contain px-0.5"
                aria-label="Sales shortcuts"
              >
                {sections.flatMap((section) =>
                  section.items.map((item) => {
                    const Icon = item.icon || LayoutGrid
                    const className = cn(
                      "relative flex w-full flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-center transition-colors",
                      item.active
                        ? "bg-[var(--app-active-bg)] text-[var(--app-active-fg)]"
                        : "text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]",
                    )
                    const content = (
                      <>
                        <span className="relative grid size-8 place-items-center">
                          <Icon className="size-[1.15rem]" strokeWidth={1.75} />
                          {item.meta && /^\d+$/.test(item.meta) ? (
                            <span className="absolute -right-1.5 -top-1 grid min-w-[1.05rem] place-items-center rounded-full bg-[#f04420] px-0.5 text-[9px] font-semibold leading-none text-white">
                              {Number(item.meta) > 99 ? "99+" : item.meta}
                            </span>
                          ) : null}
                        </span>
                        <span className="w-full truncate px-0.5 text-[11px] font-medium leading-tight tracking-tight">
                          {item.title}
                        </span>
                      </>
                    )
                    return item.onClick ? (
                      <button
                        key={item.id}
                        type="button"
                        title={item.title}
                        aria-label={item.title}
                        onClick={item.onClick}
                        className={className}
                      >
                        {content}
                      </button>
                    ) : (
                      <Link
                        key={item.id}
                        to={item.href || "/workspace"}
                        title={item.title}
                        aria-label={item.title}
                        className={className}
                      >
                        {content}
                      </Link>
                    )
                  }),
                )}
              </nav>
              <Link
                to="/"
                title="Back to marketing site"
                aria-label="Back to marketing site"
                className="mt-1 flex w-full flex-col items-center gap-1.5 rounded-xl border border-[color:var(--app-border)] px-1 py-2.5 text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
              >
                <Home className="size-[1.15rem]" strokeWidth={1.75} />
                <span className="text-[11px] font-medium">Home</span>
              </Link>
            </>
          ) : (
            <>
              <div className="relative z-50 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPickerOpen((open) => !open)
                    void refreshWorkspaces()
                      .then((list) => setWorkspaces(list))
                      .catch(() => setWorkspaces(listWorkspaces()))
                  }}
                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1 py-0.5 text-left hover:bg-[var(--app-hover)]"
                  aria-expanded={pickerOpen}
                  aria-haspopup="listbox"
                >
                  <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#f04420]/15 text-[10px] font-bold text-[#f04420]">
                    {activeWorkspace?.logoUrl ? (
                      <img src={activeWorkspace.logoUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      (activeWorkspace?.name || "WS")
                        .split(/\s+/)
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((p) => p[0]?.toUpperCase() || "")
                        .join("") || "WS"
                    )}
                  </span>
                  <span className="min-w-0">
                    <p className="truncate text-sm font-semibold tracking-tight">{activeWorkspace?.name || site.name}</p>
                    <p className="flex items-center gap-1 text-[11px] text-[color:var(--app-faint)]">
                      Workspace
                      <ChevronDown className={cn("size-3 transition-transform", pickerOpen && "rotate-180")} />
                    </p>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={openCreate}
                  className="grid size-8 shrink-0 place-items-center rounded-xl bg-[var(--app-soft-2)] text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
                  aria-label="Create workspace"
                  title="Create workspace"
                >
                  <Plus className="size-4" />
                </button>
                {pickerOpen ? (
                  <div
                    className="absolute left-0 right-0 top-[calc(100%+0.4rem)] z-50 overflow-hidden rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-card)] p-1.5 shadow-[0_12px_28px_rgba(28,31,42,0.14)]"
                    role="listbox"
                  >
                    {workspaces.length === 0 ? (
                      <p className="px-2.5 py-2 text-[12px] text-[color:var(--app-muted)]">No workspaces loaded</p>
                    ) : (
                      workspaces.map((workspace) => (
                        <button
                          key={workspace.id}
                          type="button"
                          role="option"
                          aria-selected={workspace.id === activeWorkspace?.id}
                          onClick={() => selectWorkspace(workspace.id)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[12px]",
                            workspace.id === activeWorkspace?.id
                              ? "bg-[var(--app-active-bg)] text-[var(--app-active-fg)]"
                              : "text-[var(--app-ink)] hover:bg-[var(--app-hover)]",
                          )}
                        >
                          <span className="truncate font-medium">{workspace.name}</span>
                          {workspace.id === activeWorkspace?.id ? (
                            <span className="text-[10px] opacity-60">Active</span>
                          ) : null}
                        </button>
                      ))
                    )}
                    <button
                      type="button"
                      onClick={openCreate}
                      className="mt-1 flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[12px] font-medium text-[#f04420] hover:bg-[var(--app-hover)]"
                    >
                      <Plus className="size-3.5" />
                      New workspace
                    </button>
                  </div>
                ) : null}
              </div>
              <label className="mt-4 flex items-center gap-2 rounded-2xl bg-[var(--app-input)] px-3 py-2.5 text-sm text-[color:var(--app-faint)] ring-1 ring-[color:var(--app-border)]">
                <Search className="size-3.5 shrink-0" />
                <input
                  className="w-full bg-transparent text-[13px] text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)]"
                  placeholder={`Search ${sideTitle.toLowerCase()}`}
                />
              </label>
              <div className="app-sidebar-scroll mt-5 min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain pr-1">
                {sections.map((section) => (
                  <div key={section.label}>
                    <p className="mb-2 px-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[color:var(--app-faint)]">
                      {section.label}
                    </p>
                    <ul className="space-y-1.5">
                      {section.items.map((item) => {
                        const Icon = item.icon
                        const className = cn(
                          "block w-full rounded-2xl px-3 py-2.5 text-left transition-colors",
                          item.active
                            ? "bg-[var(--app-active-bg)] text-[var(--app-active-fg)]"
                            : "hover:bg-[var(--app-hover)]",
                        )
                        const body = (
                          <>
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex min-w-0 items-center gap-2">
                                {Icon ? <Icon className="size-3.5 shrink-0 opacity-70" /> : null}
                                <p className="truncate text-[13px] font-medium">{item.title}</p>
                              </span>
                              <span
                                className={cn(
                                  "size-2 shrink-0 rounded-full",
                                  item.active ? "bg-[#f04420]" : "bg-[color:var(--app-faint)]",
                                )}
                              />
                            </div>
                            {item.meta ? (
                              <p
                                className={cn(
                                  "mt-0.5 text-[11px]",
                                  item.active ? "opacity-55" : "text-[color:var(--app-faint)]",
                                )}
                              >
                                {item.meta}
                              </p>
                            ) : null}
                          </>
                        )
                        return (
                          <li key={item.id}>
                            {item.onClick ? (
                              <button type="button" onClick={item.onClick} className={className}>
                                {body}
                              </button>
                            ) : (
                              <Link to={item.href || "/workspace"} className={className}>
                                {body}
                              </Link>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ))}
              </div>
              <Link
                to="/"
                className="mt-3 rounded-2xl border border-[color:var(--app-border)] px-3 py-2.5 text-center text-[12px] text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
              >
                Back to marketing site
              </Link>
            </>
          )}
        </aside>

        <section
          className={cn(
            "flex min-w-0 flex-1 flex-col rounded-[1.4rem] bg-[var(--app-panel)]",
            compact ? "p-3 sm:p-4" : "p-4 sm:p-5",
          )}
        >
          <div className={cn("flex flex-wrap items-start justify-between", compact ? "gap-2" : "gap-3")}>
            <div className="min-w-0">
              <div className={cn("flex items-center gap-2 lg:hidden", compact ? "mb-1.5" : "mb-2")}>
                <LayoutGrid className="size-4 text-[#f04420]" />
                <span className="text-xs text-[color:var(--app-muted)]">{site.name} Workspace</span>
                <div className="ml-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="grid size-8 place-items-center rounded-xl text-[color:var(--app-muted)] hover:bg-[var(--app-hover)]"
                    aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                  >
                    {theme === "dark" ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
                  </button>
                  <div className="sm:hidden">
                    <ProfileMenu align="right" />
                  </div>
                </div>
              </div>
              <h1
                className={cn(
                  "truncate font-semibold tracking-tight",
                  compact ? "text-[1.15rem] sm:text-[1.3rem]" : "text-[1.45rem] sm:text-[1.7rem]",
                )}
              >
                {title}
              </h1>
              {subtitle ? (
                <p
                  className={cn(
                    "text-[color:var(--app-muted)]",
                    compact ? "mt-0.5 text-[12px] leading-snug" : "mt-1 text-sm",
                  )}
                >
                  {subtitle}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className={cn(
                  "hidden items-center gap-2 rounded-2xl border border-[color:var(--app-border)] px-3 text-xs text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)] sm:inline-flex",
                  compact ? "h-8" : "h-9",
                )}
                aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              >
                {theme === "dark" ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
                {theme === "dark" ? "Light" : "Dark"}
              </button>
              {actions}
            </div>
          </div>

          {tabs?.length ? (
            <div
              className={cn(
                "flex gap-1 overflow-x-auto border-b border-[color:var(--app-border)] pb-px",
                compact ? "mt-2.5" : "mt-4",
              )}
            >
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={tab.onClick}
                  className={cn(
                    "shrink-0 rounded-t-xl font-medium transition-colors",
                    compact ? "px-3 py-1.5 text-[12px]" : "px-3.5 py-2.5 text-[13px]",
                    tab.active
                      ? "bg-[var(--app-card)] text-[var(--app-ink)]"
                      : "text-[color:var(--app-faint)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : null}

          <div className={cn("min-h-0 flex-1 overflow-auto", compact ? "mt-3" : "mt-4")}>{children}</div>
        </section>

        {rightPanel ? (
          <aside
            className={cn(
              "hidden shrink-0 flex-col gap-3 xl:flex",
              rightRail === "icons" ? "w-[5.5rem]" : "w-[18.5rem]",
            )}
          >
            {rightPanel}
          </aside>
        ) : null}
      </div>

      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
          <form
            onSubmit={onCreateWorkspace}
            className="w-full max-w-md rounded-[1.25rem] border border-[color:var(--app-border)] bg-[var(--app-card)] p-5 text-[var(--app-ink)] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold tracking-tight">Create workspace</h2>
                <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
                  A workspace groups products, sales agent data, and team settings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-[12px] text-[color:var(--app-muted)] hover:text-[var(--app-ink)]"
              >
                Close
              </button>
            </div>
            <label className="mt-4 block text-[12px] text-[color:var(--app-muted)]">
              Workspace name
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Acme Sales"
                className="mt-1.5 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 text-sm text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)] focus:border-[#f04420]/60"
              />
            </label>
            {createError ? <p className="mt-2 text-[12px] text-red-500">{createError}</p> : null}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="inline-flex h-9 items-center rounded-xl border border-[color:var(--app-border)] px-3 text-[12px] text-[color:var(--app-muted)] hover:bg-[var(--app-hover)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-9 items-center rounded-xl bg-[#f04420] px-3.5 text-[12px] font-medium text-white"
              >
                Create workspace
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {changePwOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
          <form
            onSubmit={onChangePassword}
            className="w-full max-w-md rounded-[1.25rem] border border-[color:var(--app-border)] bg-[var(--app-card)] p-5 text-[var(--app-ink)] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold tracking-tight">Change password</h2>
                <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
                  Update the password for {authUser?.email || "your account"}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setChangePwOpen(false)}
                className="text-[12px] text-[color:var(--app-muted)] hover:text-[var(--app-ink)]"
              >
                Close
              </button>
            </div>
            <label className="mt-4 block text-[12px] text-[color:var(--app-muted)]">
              Current password
              <span className="relative mt-1.5 block">
                <input
                  type={showCurrentPw ? "text" : "password"}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 pr-11 text-sm text-[var(--app-ink)] outline-none focus:border-[#f04420]/60"
                  placeholder="Current password"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[color:var(--app-muted)] hover:bg-[var(--app-soft)]"
                  aria-label={showCurrentPw ? "Hide password" : "Show password"}
                >
                  {showCurrentPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </span>
            </label>
            <label className="mt-3 block text-[12px] text-[color:var(--app-muted)]">
              New password
              <span className="relative mt-1.5 block">
                <input
                  type={showNewPw ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 pr-11 text-sm text-[var(--app-ink)] outline-none focus:border-[#f04420]/60"
                  placeholder="At least 8 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[color:var(--app-muted)] hover:bg-[var(--app-soft)]"
                  aria-label={showNewPw ? "Hide password" : "Show password"}
                >
                  {showNewPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </span>
            </label>
            <label className="mt-3 block text-[12px] text-[color:var(--app-muted)]">
              Confirm new password
              <input
                type={showNewPw ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 text-sm text-[var(--app-ink)] outline-none focus:border-[#f04420]/60"
                placeholder="Repeat new password"
              />
            </label>
            {changePwError ? <p className="mt-2 text-[12px] text-red-500">{changePwError}</p> : null}
            {changePwNotice ? (
              <p className="mt-2 text-[12px] text-[color:var(--app-muted)]">{changePwNotice}</p>
            ) : null}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setChangePwOpen(false)}
                className="inline-flex h-9 items-center rounded-xl border border-[color:var(--app-border)] px-3 text-[12px] text-[color:var(--app-muted)] hover:bg-[var(--app-hover)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={changePwBusy}
                className="inline-flex h-9 items-center rounded-xl bg-[#f04420] px-3.5 text-[12px] font-medium text-white disabled:opacity-60"
              >
                {changePwBusy ? "Saving…" : "Save password"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {websiteOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
          <form
            onSubmit={onSaveWebsite}
            className="w-full max-w-md rounded-[1.25rem] border border-[color:var(--app-border)] bg-[var(--app-card)] p-5 text-[var(--app-ink)] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold tracking-tight">Website</h2>
                <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
                  Paste the site URL for {activeWorkspace?.name || "this workspace"}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWebsiteOpen(false)}
                className="text-[12px] text-[color:var(--app-muted)] hover:text-[var(--app-ink)]"
              >
                Close
              </button>
            </div>
            <label className="mt-4 block text-[12px] text-[color:var(--app-muted)]">
              Website URL
              <input
                autoFocus
                value={websiteUrl}
                onChange={(e) => {
                  setWebsiteUrl(e.target.value)
                  setWebsiteError("")
                }}
                onPaste={(e) => {
                  const text = e.clipboardData.getData("text")
                  if (text) {
                    e.preventDefault()
                    setWebsiteUrl(text.trim())
                    setWebsiteError("")
                  }
                }}
                placeholder="https://yourbusiness.com"
                inputMode="url"
                autoComplete="url"
                className="mt-1.5 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 text-sm text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)] focus:border-[#f04420]/60"
              />
            </label>
            {websiteError ? <p className="mt-2 text-[12px] text-red-500">{websiteError}</p> : null}
            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              {activeWorkspace?.websiteUrl ? (
                <a
                  href={normalizeWebsiteUrl(activeWorkspace.websiteUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="mr-auto inline-flex h-9 items-center rounded-xl border border-[color:var(--app-border)] px-3 text-[12px] text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
                >
                  Open site
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => setWebsiteOpen(false)}
                className="inline-flex h-9 items-center rounded-xl border border-[color:var(--app-border)] px-3 text-[12px] text-[color:var(--app-muted)] hover:bg-[var(--app-hover)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-9 items-center rounded-xl bg-[#f04420] px-3.5 text-[12px] font-medium text-white"
              >
                Save URL
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}

export function AppCard({
  title,
  action,
  className,
  children,
  tone = "dark",
}: {
  title?: ReactNode
  action?: ReactNode
  className?: string
  children: ReactNode
  tone?: "dark" | "cream" | "mint" | "lilac" | "peach"
}) {
  return (
    <div
      className={cn(
        "rounded-[1.25rem] p-4",
        tone === "dark" && "bg-[var(--app-card)] text-[var(--app-ink)]",
        tone !== "dark" && toneClass[tone],
        className,
      )}
    >
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title ? <h2 className="text-sm font-semibold tracking-tight">{title}</h2> : <span />}
          {action}
        </div>
      )}
      {children}
    </div>
  )
}
