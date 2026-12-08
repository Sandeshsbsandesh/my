import { useCallback, useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Clapperboard,
  Gauge,
  LoaderCircle,
  Megaphone,
  Palette,
  Printer,
  Rocket,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react"
import { AppShell } from "../../components/app/AppShell"
import { CreatorsModuleScreen } from "../../components/creators/CreatorsModules"
import { CrmPanel } from "../../components/crm/CrmChrome"
import { Seo } from "../../components/Seo"
import {
  creatorsBuildOrder,
  creatorsLifecycle,
  creatorsModules,
  getCreatorsModule,
  type CreatorsModuleId,
} from "../../data/creators"
import { cn } from "../../lib/cn"
import { fetchCreatorsOverview, type CreatorsUsage } from "../../lib/creators-api"
import { WORKSPACE_CHANGE_EVENT } from "../../lib/workspaces"

const ICONS: Record<CreatorsModuleId, LucideIcon> = {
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

function moduleIcon(id: CreatorsModuleId) {
  return ICONS[id] || Clapperboard
}

export function CreatorsPage() {
  const { moduleId: raw } = useParams()
  const known = raw ? getCreatorsModule(raw) : null
  const activeId: CreatorsModuleId = known?.id || "overview"
  const active = activeId === "overview" ? null : known
  const modules = creatorsModules.filter((m) => m.group === "modules")
  const shared = creatorsModules.filter((m) => m.group === "shared")
  const [usage, setUsage] = useState<CreatorsUsage | null>(null)
  const [usageLoading, setUsageLoading] = useState(true)

  const refreshUsage = useCallback(async () => {
    setUsageLoading(true)
    try {
      const data = await fetchCreatorsOverview()
      setUsage(data.usage || null)
    } catch {
      setUsage(null)
    } finally {
      setUsageLoading(false)
    }
  }, [])

  useEffect(() => {
    if (activeId !== "overview") return
    void refreshUsage()
  }, [activeId, refreshUsage])

  useEffect(() => {
    const onWs = () => {
      if (activeId === "overview") void refreshUsage()
    }
    window.addEventListener(WORKSPACE_CHANGE_EVENT, onWs)
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, onWs)
  }, [activeId, refreshUsage])

  return (
    <>
      <Seo
        title={active ? `${active.title} | Creators space` : "Creators space | Zebriyo"}
        description={
          active?.features[0] ||
          "Creators workspace — influencer hub, content studio, publisher, campaigns, and design mapped to your digital marketing services."
        }
        path={active?.path || "/creators"}
      />
      <AppShell
        activeNav="creators"
        title={active?.title || "Creators space"}
        subtitle={
          active
            ? active.service
              ? `Mapped to ${active.service}`
              : active.short
            : "Modules mapped to your digital marketing services"
        }
        sideTitle="Creators"
        sideSections={[
          {
            label: "Home",
            items: [
              {
                id: "overview",
                title: "Overview",
                meta: "All modules",
                href: "/creators",
                active: activeId === "overview",
                tone: "cream" as const,
                icon: Clapperboard,
              },
            ],
          },
          {
            label: "Modules",
            items: modules.map((m) => {
              const Icon = moduleIcon(m.id)
              return {
                id: m.id,
                title: m.title,
                meta: m.short,
                href: m.path,
                active: activeId === m.id,
                tone: "lilac" as const,
                icon: Icon,
              }
            }),
          },
          {
            label: "Shared",
            items: shared.map((m) => {
              const Icon = moduleIcon(m.id)
              return {
                id: m.id,
                title: m.title,
                meta: m.short,
                href: m.path,
                active: activeId === m.id,
                tone: "mint" as const,
                icon: Icon,
              }
            }),
          },
        ]}
      >
        <div className="mb-3 flex gap-1 overflow-x-auto pb-1 lg:hidden">
          <Link
            to="/creators"
            className={cn(
              "shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-medium",
              activeId === "overview"
                ? "bg-[var(--app-active-bg)] text-[var(--app-active-fg)]"
                : "text-[color:var(--app-muted)] hover:bg-[var(--app-hover)]",
            )}
          >
            Overview
          </Link>
          {[...modules, ...shared].map((m) => (
            <Link
              key={m.id}
              to={m.path}
              className={cn(
                "shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-medium",
                activeId === m.id
                  ? "bg-[var(--app-active-bg)] text-[var(--app-active-fg)]"
                  : "text-[color:var(--app-muted)] hover:bg-[var(--app-hover)]",
              )}
            >
              {m.title}
            </Link>
          ))}
        </div>

        {activeId !== "overview" ? (
          <CreatorsModuleScreen moduleId={activeId} />
        ) : (
          <div className="space-y-3">
            <CrmPanel tint="dark" className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--app-faint)]">
                1. Overall module architecture
              </p>
              <h2 className="mt-1 text-base font-semibold">Creators – Digital Marketing Workflow</h2>
              <p className="mt-1 text-[13px] text-[color:var(--app-muted)]">
                Your six modules follow this lifecycle.
              </p>

              <div className="mt-4 space-y-2">
                {creatorsLifecycle.map((step, index) => {
                  const toneClass =
                    step.tone === "sky"
                      ? "bg-[#dceefc] text-[#143a5c]"
                      : step.tone === "rose"
                        ? "bg-[#f8dce8] text-[#5c1438]"
                        : step.tone === "amber"
                          ? "bg-[#f8ecc8] text-[#5c4010]"
                          : step.tone === "mint"
                            ? "bg-[#d8f0e4] text-[#145c3a]"
                            : step.tone === "lilac"
                              ? "bg-[#e4dcf8] text-[#3a145c]"
                              : "bg-[#d8e4f8] text-[#14305c]"
                  return (
                    <div key={step.id} className="flex flex-col items-stretch">
                      {index > 0 ? (
                        <div className="mx-auto mb-1 h-3 w-px bg-[color:var(--app-border)]" aria-hidden="true" />
                      ) : null}
                      <div className={cn("rounded-2xl px-3 py-3", toneClass)}>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold">{step.title}</p>
                            <p className="mt-0.5 text-[11px] opacity-80">{step.detail}</p>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {step.links.map((link) => (
                              <Link
                                key={link.path}
                                to={link.path}
                                className="rounded-lg bg-white/70 px-2 py-1 text-[11px] font-semibold text-current hover:bg-white"
                              >
                                {link.label} →
                              </Link>
                            ))}
                          </div>
                        </div>
                        {step.links.length === 2 ? (
                          <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                            {step.links.map((link) => (
                              <Link
                                key={`${link.path}-card`}
                                to={link.path}
                                className="rounded-xl bg-white/55 px-2.5 py-2 text-[12px] font-medium hover:bg-white/80"
                              >
                                {link.label}
                              </Link>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="mt-4 rounded-2xl border border-dashed border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--app-faint)]">
                  Shared across all modules
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <Link
                    to="/creators/brand-kit"
                    className="flex items-center gap-2 rounded-xl bg-[var(--app-card)] px-3 py-2.5 hover:bg-[var(--app-hover)]"
                  >
                    <Palette className="size-4 text-[#f04420]" />
                    <span>
                      <span className="block text-[12px] font-semibold">Brand Kit</span>
                      <span className="block text-[11px] text-[color:var(--app-muted)]">Common brand assets</span>
                    </span>
                  </Link>
                  <Link
                    to="/creators/usage"
                    className="flex items-center gap-2 rounded-xl bg-[var(--app-card)] px-3 py-2.5 hover:bg-[var(--app-hover)]"
                  >
                    <Gauge className="size-4 text-[#f04420]" />
                    <span>
                      <span className="block text-[12px] font-semibold">Plan Usage</span>
                      <span className="block text-[11px] text-[color:var(--app-muted)]">Limits and consumption</span>
                    </span>
                  </Link>
                </div>
              </div>
            </CrmPanel>

            <div className="grid gap-2 sm:grid-cols-4">
              {usageLoading ? (
                <CrmPanel tint="glass" className="col-span-full flex items-center gap-2 p-4 text-[12px] text-[color:var(--app-muted)]">
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Syncing plan usage from database…
                </CrmPanel>
              ) : (
                (
                  [
                    ["Videos", usage?.videos],
                    ["AI videos", usage?.aiVideos],
                    ["Boosts", usage?.boosts],
                    ["Print", usage?.printOrders],
                  ] as const
                ).map(([label, q]) => (
                  <CrmPanel key={label} tint="glass" className="p-3">
                    <p className="text-[11px] text-[color:var(--app-muted)]">{label}</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {q?.used ?? 0}/{q?.total ?? 0}
                    </p>
                  </CrmPanel>
                ))
              )}
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              <CrmPanel tint="glass" className="p-4">
                <h3 className="text-sm font-semibold">Also available</h3>
                <div className="mt-2 grid gap-1.5">
                  {modules
                    .filter((m) => m.id === "design-print")
                    .map((m) => (
                      <Link
                        key={m.id}
                        to={m.path}
                        className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2 text-[12px] font-medium hover:bg-[var(--app-hover)]"
                      >
                        {m.title}
                        <span className="mt-0.5 block text-[11px] font-normal text-[color:var(--app-muted)]">
                          {m.service}
                        </span>
                      </Link>
                    ))}
                  <Link
                    to="/creators/approvals"
                    className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2 text-[12px] font-medium hover:bg-[var(--app-hover)]"
                  >
                    Approvals
                    <span className="mt-0.5 block text-[11px] font-normal text-[color:var(--app-muted)]">
                      Client review without WhatsApp
                    </span>
                  </Link>
                </div>
              </CrmPanel>
              <CrmPanel tint="glass" className="p-4">
                <h3 className="text-sm font-semibold">Lifecycle order</h3>
                <ol className="mt-3 space-y-1.5">
                  {creatorsBuildOrder.map((step, index) => (
                    <li
                      key={step}
                      className="flex items-center gap-2 rounded-xl bg-[var(--app-soft)] px-2.5 py-2 text-[12px]"
                    >
                      <span className="grid size-6 place-items-center rounded-full bg-[#f04420]/12 text-[10px] font-bold text-[#f04420]">
                        {index + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
                <Link
                  to="/creators/brand-kit"
                  className="mt-3 inline-flex h-9 items-center rounded-xl bg-[#f04420] px-3 text-[12px] font-semibold text-white"
                >
                  Start with Brand / Client Setup →
                </Link>
              </CrmPanel>
            </div>
          </div>
        )}
      </AppShell>
    </>
  )
}
