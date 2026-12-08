import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { LoaderCircle, Plus } from "lucide-react"
import { CrmPanel } from "../crm/CrmChrome"
import { cn } from "../../lib/cn"
import {
  advancePrintOrder,
  createDesign,
  createPrintOrder,
  createPrintVendor,
  DESIGN_TYPE_LABELS,
  fetchDesignDetail,
  fetchDesignPrintOverview,
  fetchDesignProjects,
  fetchPrintOrders,
  fetchPrintVendors,
  ORDER_STATUS_LABELS,
  reviseDesign,
  setDesignStatus,
  type DesignApprovalStatus,
  type DesignProject,
  type DesignType,
  type DesignVersion,
  type PrintOrder,
  type PrintVendor,
} from "../../lib/design-print-api"
import { EMPTY_BRAND_KIT, fetchBrandKit } from "../../lib/creators-api"
import { WORKSPACE_CHANGE_EVENT } from "../../lib/workspaces"

type TabId = DesignType | "print_orders" | "vendors"

const TABS: Array<{ id: TabId; label: string }> = [
  ...Object.entries(DESIGN_TYPE_LABELS).map(([id, label]) => ({ id: id as DesignType, label })),
  { id: "print_orders", label: "Print Orders" },
  { id: "vendors", label: "Vendors" },
]

const fieldClass =
  "mt-1 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2 text-sm text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)] focus:border-[#f04420]/60"

const WORKFLOW = [
  "Client request",
  "Design",
  "Approve",
  "Print specs",
  "Order",
  "Vendor",
  "Production",
  "QC",
  "Dispatch",
  "Delivery",
]

function inr(n: number) {
  return `₹${Number(n || 0).toLocaleString("en-IN")}`
}

function statusTone(status: string) {
  if (status === "approved" || status === "delivered" || status === "done") return "bg-[#d8f0e4] text-[#1c5c3a]"
  if (status === "cancelled" || status === "changes_requested") return "bg-[#fde8e4] text-[#9b2c1f]"
  if (status === "pending_approval" || status === "quality_check" || status === "production") {
    return "bg-[#fff0e8] text-[#b33a14]"
  }
  return "bg-[var(--app-soft)] text-[color:var(--app-muted)]"
}

export function DesignPrint() {
  const [brandName, setBrandName] = useState("")
  const [tab, setTab] = useState<TabId>("visiting_cards")
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [metrics, setMetrics] = useState<Record<string, number>>({})
  const [designs, setDesigns] = useState<DesignProject[]>([])
  const [orders, setOrders] = useState<PrintOrder[]>([])
  const [vendors, setVendors] = useState<PrintVendor[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selected, setSelected] = useState<DesignProject | null>(null)
  const [versions, setVersions] = useState<DesignVersion[]>([])
  const [designOrders, setDesignOrders] = useState<PrintOrder[]>([])
  const [showDesignForm, setShowDesignForm] = useState(false)
  const [showOrderForm, setShowOrderForm] = useState(false)
  const [designForm, setDesignForm] = useState({
    title: "",
    designType: "visiting_cards" as DesignType,
    brandName: "",
    clientName: "",
    assignedDesigner: "",
    artworkUrl: "",
    previewNotes: "",
  })
  const [reviseNotes, setReviseNotes] = useState("")
  const [reviseUrl, setReviseUrl] = useState("")
  const [orderForm, setOrderForm] = useState({
    designId: "",
    vendorId: "",
    quantity: "500",
    paperType: "300 GSM matt",
    sizeLabel: "A5",
    finishing: "Lamination",
    unitCostInr: "12",
    deliveryDate: "",
  })
  const [vendorForm, setVendorForm] = useState({
    name: "",
    contactName: "",
    email: "",
    phone: "",
    city: "",
  })
  const [inviteLink] = useState(() => `https://zebriyo.com/invite/${crypto.randomUUID().slice(0, 8)}`)

  const isDesignTab = tab !== "print_orders" && tab !== "vendors"

  const refresh = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const [overview, designList, orderList, vendorList, brand] = await Promise.all([
        fetchDesignPrintOverview(),
        fetchDesignProjects(isDesignTab ? { type: tab } : {}),
        fetchPrintOrders(),
        fetchPrintVendors(),
        fetchBrandKit().catch(() => ({ brandKit: EMPTY_BRAND_KIT })),
      ])
      setMetrics(overview.metrics || {})
      setDesigns(designList.designs || [])
      setOrders(orderList.orders || [])
      setVendors(vendorList.vendors || [])
      const name = brand.brandKit?.brandName || ""
      setBrandName(name)
      setDesignForm((f) => ({
        ...f,
        brandName: f.brandName || name,
        designType: isDesignTab ? (tab as DesignType) : f.designType,
      }))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Design & Print")
    } finally {
      setLoading(false)
    }
  }, [isDesignTab, tab])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    const onWs = () => void refresh()
    window.addEventListener(WORKSPACE_CHANGE_EVENT, onWs)
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, onWs)
  }, [refresh])

  useEffect(() => {
    setDesignForm((f) => ({
      ...f,
      brandName: brandName || f.brandName,
      designType: isDesignTab ? (tab as DesignType) : f.designType,
    }))
  }, [brandName, isDesignTab, tab])

  useEffect(() => {
    if (!selectedId) {
      setSelected(null)
      setVersions([])
      setDesignOrders([])
      return
    }
    let cancelled = false
    void (async () => {
      try {
        const data = await fetchDesignDetail(selectedId)
        if (cancelled) return
        setSelected(data.design)
        setVersions(data.versions || [])
        setDesignOrders(data.orders || [])
        setOrderForm((f) => ({ ...f, designId: data.design.id }))
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load design")
      }
    })()
    return () => {
      cancelled = true
    }
  }, [selectedId])

  const approvedDesigns = useMemo(
    () => designs.filter((d) => d.approvalStatus === "approved"),
    [designs],
  )

  async function onCreateDesign(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      const data = await createDesign(designForm)
      setNotice(`Design project “${data.design.title}” created (v1)`)
      setShowDesignForm(false)
      setDesignForm((f) => ({ ...f, title: "", artworkUrl: "", previewNotes: "", clientName: "" }))
      setSelectedId(data.design.id)
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create design")
    } finally {
      setBusy(false)
    }
  }

  async function onRevise() {
    if (!selectedId) return
    setBusy(true)
    setError("")
    try {
      const data = await reviseDesign(selectedId, {
        artworkUrl: reviseUrl,
        previewNotes: reviseNotes,
      })
      setNotice(data.message || "New version saved")
      setReviseNotes("")
      setReviseUrl("")
      setSelected(data.design)
      setVersions(data.versions || [])
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not revise design")
    } finally {
      setBusy(false)
    }
  }

  async function onApprove(status: DesignApprovalStatus) {
    if (!selectedId) return
    setBusy(true)
    setError("")
    try {
      const data = await setDesignStatus(selectedId, status)
      setSelected(data.design)
      setNotice(`Design → ${status.replace(/_/g, " ")}`)
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status")
    } finally {
      setBusy(false)
    }
  }

  async function onCreateOrder(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      await createPrintOrder({
        ...orderForm,
        quantity: Number(orderForm.quantity) || 1,
        unitCostInr: Number(orderForm.unitCostInr) || 0,
        vendorId: orderForm.vendorId || null,
      })
      setNotice("Print order created from approved design")
      setShowOrderForm(false)
      setTab("print_orders")
      if (selectedId) {
        const data = await fetchDesignDetail(selectedId)
        setDesignOrders(data.orders || [])
      }
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create print order")
    } finally {
      setBusy(false)
    }
  }

  async function onAdvance(id: string) {
    setBusy(true)
    setError("")
    try {
      const res = await advancePrintOrder(id)
      setNotice(`Order → ${ORDER_STATUS_LABELS[res.order.orderStatus] || res.order.orderStatus}`)
      await refresh()
      if (selectedId) {
        const data = await fetchDesignDetail(selectedId)
        setDesignOrders(data.orders || [])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not advance order")
    } finally {
      setBusy(false)
    }
  }

  async function onCreateVendor(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      await createPrintVendor(vendorForm)
      setNotice("Vendor added")
      setVendorForm({ name: "", contactName: "", email: "", phone: "", city: "" })
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add vendor")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <CrmPanel tint="dark" className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Design &amp; Print</h2>
            <p className="mt-1 max-w-xl text-[12px] text-[color:var(--app-muted)]">
              Offline creatives and physical print — design projects hold artwork and versions; print orders handle production separately so one design can reprint many times.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {isDesignTab ? (
              <button
                type="button"
                onClick={() => setShowDesignForm((v) => !v)}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#f04420] px-3 text-[11px] font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                New design
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setTab("print_orders")
                setShowOrderForm(true)
              }}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium"
            >
              <Plus className="h-3.5 w-3.5" />
              Print order
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {(
            [
              ["Designs", metrics.designs],
              ["Pending approval", metrics.pendingApproval],
              ["Approved", metrics.approved],
              ["Print orders", metrics.orders],
              ["In production", metrics.inProduction],
              ["Order value", inr(metrics.orderValue || 0)],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2">
              <p className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--app-faint)]">{label}</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums">{value ?? 0}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {WORKFLOW.map((step, i) => (
            <span
              key={step}
              className="inline-flex items-center gap-1 rounded-md bg-[var(--app-soft)] px-2 py-1 text-[10px] text-[color:var(--app-muted)]"
            >
              <span className="font-semibold text-[color:var(--app-faint)]">{i + 1}</span>
              {step}
            </span>
          ))}
        </div>

        <p className="mt-3 text-[11px] text-[color:var(--app-muted)]">
          Linked with{" "}
          <Link to="/creators/brand-kit" className="font-medium text-[#f04420]">
            Brand Kit
          </Link>
          ,{" "}
          <Link to="/creators/content-studio" className="font-medium text-[#f04420]">
            Content Studio
          </Link>
          , CRM clients, vendors and billing.
        </p>
      </CrmPanel>

      {notice ? (
        <div className="rounded-xl border border-[#2f9e6b]/40 bg-[#d8f0e4] px-3 py-2 text-[12px] font-medium text-[#1c1f2a]">
          {notice}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-xl border border-[#e8a39a] bg-[#fde8e4] px-3 py-2 text-[12px] text-[#9b2c1f]">
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id)
              setSelectedId(null)
            }}
            className={cn(
              "h-8 rounded-lg px-2.5 text-[11px] font-medium",
              tab === t.id ? "bg-[#f04420] text-white" : "border border-[color:var(--app-border)]",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {showDesignForm && isDesignTab ? (
        <CrmPanel tint="dark" className="p-4">
          <h3 className="text-sm font-semibold">New design project</h3>
          <form onSubmit={onCreateDesign} className="mt-3 grid gap-2 sm:grid-cols-2">
            <label className="text-[11px] font-medium sm:col-span-2">
              Title
              <input
                value={designForm.title}
                onChange={(e) => setDesignForm((f) => ({ ...f, title: e.target.value }))}
                className={fieldClass}
                placeholder="Summer brochure — fold"
                required
              />
            </label>
            <label className="text-[11px] font-medium">
              Type
              <select
                value={designForm.designType}
                onChange={(e) => setDesignForm((f) => ({ ...f, designType: e.target.value as DesignType }))}
                className={fieldClass}
              >
                {Object.entries(DESIGN_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[11px] font-medium">
              Brand
              <input
                value={designForm.brandName}
                onChange={(e) => setDesignForm((f) => ({ ...f, brandName: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <label className="text-[11px] font-medium">
              Client
              <input
                value={designForm.clientName}
                onChange={(e) => setDesignForm((f) => ({ ...f, clientName: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <label className="text-[11px] font-medium">
              Designer
              <input
                value={designForm.assignedDesigner}
                onChange={(e) => setDesignForm((f) => ({ ...f, assignedDesigner: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <label className="text-[11px] font-medium sm:col-span-2">
              Artwork URL
              <input
                value={designForm.artworkUrl}
                onChange={(e) => setDesignForm((f) => ({ ...f, artworkUrl: e.target.value }))}
                className={fieldClass}
                placeholder="https://…"
              />
            </label>
            <label className="text-[11px] font-medium sm:col-span-2">
              Notes
              <textarea
                value={designForm.previewNotes}
                onChange={(e) => setDesignForm((f) => ({ ...f, previewNotes: e.target.value }))}
                rows={2}
                className={cn(fieldClass, "resize-y")}
              />
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <button
                type="submit"
                disabled={busy}
                className="h-10 rounded-xl bg-[#f04420] px-4 text-[12px] font-semibold text-white"
              >
                Create design project
              </button>
              <button
                type="button"
                onClick={() => setShowDesignForm(false)}
                className="h-10 rounded-xl border border-[color:var(--app-border)] px-4 text-[12px] font-medium"
              >
                Cancel
              </button>
            </div>
          </form>
        </CrmPanel>
      ) : null}

      {loading ? (
        <div className="flex items-center gap-2 px-1 py-8 text-[12px] text-[color:var(--app-muted)]">
          <LoaderCircle className="h-4 w-4 animate-spin" />
          Loading Design &amp; Print…
        </div>
      ) : tab === "vendors" ? (
        <>
          <CrmPanel tint="dark" className="p-4">
            <h3 className="text-sm font-semibold">Add print vendor</h3>
            <form onSubmit={onCreateVendor} className="mt-3 grid gap-2 sm:grid-cols-2">
              <input
                value={vendorForm.name}
                onChange={(e) => setVendorForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Vendor name"
                className={fieldClass}
                required
              />
              <input
                value={vendorForm.contactName}
                onChange={(e) => setVendorForm((f) => ({ ...f, contactName: e.target.value }))}
                placeholder="Contact"
                className={fieldClass}
              />
              <input
                value={vendorForm.email}
                onChange={(e) => setVendorForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="Email"
                className={fieldClass}
              />
              <input
                value={vendorForm.phone}
                onChange={(e) => setVendorForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="Phone"
                className={fieldClass}
              />
              <input
                value={vendorForm.city}
                onChange={(e) => setVendorForm((f) => ({ ...f, city: e.target.value }))}
                placeholder="City"
                className={cn(fieldClass, "sm:col-span-2")}
              />
              <button
                type="submit"
                disabled={busy}
                className="h-10 rounded-xl bg-[#f04420] text-[12px] font-semibold text-white sm:col-span-2"
              >
                Save vendor
              </button>
            </form>
          </CrmPanel>
          <CrmPanel tint="glass" className="overflow-hidden p-0">
            <ul className="divide-y divide-[color:var(--app-border)]">
              {vendors.length === 0 ? (
                <li className="px-4 py-6 text-[12px] text-[color:var(--app-muted)]">No vendors yet.</li>
              ) : (
                vendors.map((v) => (
                  <li key={v.id} className="px-4 py-3">
                    <p className="text-[13px] font-medium">{v.name}</p>
                    <p className="text-[11px] text-[color:var(--app-muted)]">
                      {[v.contactName, v.city, v.email, v.phone].filter(Boolean).join(" · ")}
                    </p>
                  </li>
                ))
              )}
            </ul>
          </CrmPanel>
        </>
      ) : tab === "print_orders" ? (
        <>
          {(showOrderForm || approvedDesigns.length > 0) && (
            <CrmPanel tint="dark" className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">New print order</h3>
                {!showOrderForm ? (
                  <button
                    type="button"
                    onClick={() => setShowOrderForm(true)}
                    className="h-8 rounded-lg border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium"
                  >
                    Show form
                  </button>
                ) : null}
              </div>
              {showOrderForm ? (
                <form onSubmit={onCreateOrder} className="mt-3 grid gap-2 sm:grid-cols-2">
                  <label className="text-[11px] font-medium sm:col-span-2">
                    Approved design
                    <select
                      value={orderForm.designId}
                      onChange={(e) => setOrderForm((f) => ({ ...f, designId: e.target.value }))}
                      className={fieldClass}
                      required
                    >
                      <option value="">Select design…</option>
                      {approvedDesigns.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.title} (v{d.currentVersion})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-[11px] font-medium">
                    Vendor
                    <select
                      value={orderForm.vendorId}
                      onChange={(e) => setOrderForm((f) => ({ ...f, vendorId: e.target.value }))}
                      className={fieldClass}
                    >
                      <option value="">Assign later</option>
                      {vendors.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-[11px] font-medium">
                    Quantity
                    <input
                      value={orderForm.quantity}
                      onChange={(e) => setOrderForm((f) => ({ ...f, quantity: e.target.value }))}
                      className={fieldClass}
                      required
                    />
                  </label>
                  <label className="text-[11px] font-medium">
                    Paper type
                    <input
                      value={orderForm.paperType}
                      onChange={(e) => setOrderForm((f) => ({ ...f, paperType: e.target.value }))}
                      className={fieldClass}
                    />
                  </label>
                  <label className="text-[11px] font-medium">
                    Size
                    <input
                      value={orderForm.sizeLabel}
                      onChange={(e) => setOrderForm((f) => ({ ...f, sizeLabel: e.target.value }))}
                      className={fieldClass}
                    />
                  </label>
                  <label className="text-[11px] font-medium">
                    Finishing
                    <input
                      value={orderForm.finishing}
                      onChange={(e) => setOrderForm((f) => ({ ...f, finishing: e.target.value }))}
                      className={fieldClass}
                    />
                  </label>
                  <label className="text-[11px] font-medium">
                    Unit cost (₹)
                    <input
                      value={orderForm.unitCostInr}
                      onChange={(e) => setOrderForm((f) => ({ ...f, unitCostInr: e.target.value }))}
                      className={fieldClass}
                    />
                  </label>
                  <label className="text-[11px] font-medium">
                    Delivery date
                    <input
                      type="date"
                      value={orderForm.deliveryDate}
                      onChange={(e) => setOrderForm((f) => ({ ...f, deliveryDate: e.target.value }))}
                      className={fieldClass}
                    />
                  </label>
                  <p className="text-[11px] text-[color:var(--app-muted)] sm:col-span-2">
                    Estimated total:{" "}
                    {inr((Number(orderForm.quantity) || 0) * (Number(orderForm.unitCostInr) || 0))}
                  </p>
                  <div className="flex gap-2 sm:col-span-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="h-10 rounded-xl bg-[#f04420] px-4 text-[12px] font-semibold text-white"
                    >
                      Create print order
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowOrderForm(false)}
                      className="h-10 rounded-xl border border-[color:var(--app-border)] px-4 text-[12px] font-medium"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : null}
            </CrmPanel>
          )}

          <CrmPanel tint="glass" className="overflow-hidden p-0">
            {orders.length === 0 ? (
              <p className="px-4 py-8 text-center text-[12px] text-[color:var(--app-muted)]">
                No print orders yet. Approve a design first, then create an order.
              </p>
            ) : (
              <ul className="divide-y divide-[color:var(--app-border)]">
                {orders.map((o) => (
                  <li key={o.id} className="px-4 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[13px] font-semibold">{o.designTitle || "Design"}</p>
                          <span className={cn("rounded-md px-1.5 py-0.5 text-[10px] font-medium", statusTone(o.orderStatus))}>
                            {ORDER_STATUS_LABELS[o.orderStatus] || o.orderStatus}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[color:var(--app-muted)]">
                          Qty {o.quantity}
                          {o.paperType ? ` · ${o.paperType}` : ""}
                          {o.sizeLabel ? ` · ${o.sizeLabel}` : ""}
                          {o.finishing ? ` · ${o.finishing}` : ""}
                          {" · "}
                          {inr(o.totalAmountInr)}
                          {o.vendorName ? ` · ${o.vendorName}` : ""}
                          {o.trackingCode ? ` · ${o.trackingCode}` : ""}
                          {o.deliveryDate ? ` · due ${o.deliveryDate}` : ""}
                        </p>
                      </div>
                      {!["delivered", "cancelled"].includes(o.orderStatus) ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onAdvance(o.id)}
                          className="h-7 rounded-lg bg-[#f04420] px-2 text-[10px] font-semibold text-white"
                        >
                          Advance
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CrmPanel>
        </>
      ) : (
        <div className="grid gap-3 lg:grid-cols-[1fr_1.05fr]">
          <div className="space-y-3">
            {tab === "invitations" ? (
              <CrmPanel tint="dark" className="p-4">
                <h3 className="text-sm font-semibold">Digital invitation</h3>
                <p className="mt-1 break-all text-[12px] text-[color:var(--app-muted)]">{inviteLink}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void navigator.clipboard?.writeText(inviteLink)}
                    className="h-8 rounded-lg border border-[color:var(--app-border)] px-3 text-[11px] font-medium"
                  >
                    Copy link
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`You're invited — RSVP: ${inviteLink}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center rounded-lg bg-[#25D366]/20 px-3 text-[11px] font-medium text-[#128C7E]"
                  >
                    WhatsApp share
                  </a>
                </div>
              </CrmPanel>
            ) : null}

            <CrmPanel tint="glass" className="overflow-hidden p-0">
              {designs.length === 0 ? (
                <p className="px-4 py-8 text-center text-[12px] text-[color:var(--app-muted)]">
                  No {DESIGN_TYPE_LABELS[tab] || "design"} projects yet.
                </p>
              ) : (
                <ul className="divide-y divide-[color:var(--app-border)]">
                  {designs.map((d) => (
                    <li key={d.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(d.id)}
                        className={cn(
                          "w-full px-4 py-3 text-left hover:bg-[var(--app-soft)]",
                          selectedId === d.id && "bg-[var(--app-soft)]",
                        )}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[13px] font-semibold">{d.title}</p>
                          <span className={cn("rounded-md px-1.5 py-0.5 text-[10px] font-medium", statusTone(d.approvalStatus))}>
                            {String(d.approvalStatus).replace(/_/g, " ")}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[color:var(--app-muted)]">
                          {d.brandName || "—"} · v{d.currentVersion}
                          {d.assignedDesigner ? ` · ${d.assignedDesigner}` : ""}
                          {` · ${d.printOrderCount || 0} print order(s)`}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CrmPanel>
          </div>

          {selected ? (
            <div className="space-y-3">
              <CrmPanel tint="dark" className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold">{selected.title}</h3>
                    <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
                      {DESIGN_TYPE_LABELS[selected.designType] || selected.designType} ·{" "}
                      {selected.brandName || "—"} · v{selected.currentVersion}
                    </p>
                    <p className="mt-1 text-[10px] text-[color:var(--app-faint)]">
                      Design ID {selected.id.slice(0, 8)}… · {selected.clientName || "no client"} ·{" "}
                      {selected.assignedDesigner || "unassigned"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {selected.approvalStatus === "requested" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onApprove("in_design")}
                        className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                      >
                        Start design
                      </button>
                    ) : null}
                    {["in_design", "changes_requested"].includes(selected.approvalStatus) ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onApprove("pending_approval")}
                        className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                      >
                        Submit
                      </button>
                    ) : null}
                    {selected.approvalStatus === "pending_approval" ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onApprove("approved")}
                          className="h-7 rounded-lg bg-[#2f9e6b] px-2 text-[10px] font-semibold text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onApprove("changes_requested")}
                          className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                        >
                          Request changes
                        </button>
                      </>
                    ) : null}
                    {selected.approvalStatus === "approved" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setOrderForm((f) => ({ ...f, designId: selected.id }))
                          setShowOrderForm(true)
                          setTab("print_orders")
                        }}
                        className="h-7 rounded-lg bg-[#f04420] px-2 text-[10px] font-semibold text-white"
                      >
                        Create print order
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  <p className="text-[11px] font-medium">New version (keeps prior artwork)</p>
                  <input
                    value={reviseUrl}
                    onChange={(e) => setReviseUrl(e.target.value)}
                    placeholder="Artwork URL"
                    className={fieldClass}
                  />
                  <textarea
                    value={reviseNotes}
                    onChange={(e) => setReviseNotes(e.target.value)}
                    rows={2}
                    placeholder="Revision notes / client feedback"
                    className={cn(fieldClass, "resize-y")}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onRevise()}
                    className="h-8 rounded-lg border border-[color:var(--app-border)] px-3 text-[11px] font-medium"
                  >
                    Save as new version
                  </button>
                </div>
              </CrmPanel>

              <CrmPanel tint="glass" className="overflow-hidden p-0">
                <div className="border-b border-[color:var(--app-border)] px-4 py-2.5 text-[12px] font-semibold">
                  Versions
                </div>
                <ul className="divide-y divide-[color:var(--app-border)]">
                  {versions.map((v) => (
                    <li key={v.id} className="px-4 py-2.5 text-[12px]">
                      <p className="font-medium">Version {v.versionNumber}</p>
                      <p className="text-[11px] text-[color:var(--app-muted)]">
                        {v.previewNotes || "—"}
                        {v.artworkUrl ? (
                          <>
                            {" · "}
                            <a href={v.artworkUrl} target="_blank" rel="noreferrer" className="text-[#f04420]">
                              Artwork
                            </a>
                          </>
                        ) : null}
                      </p>
                    </li>
                  ))}
                </ul>
              </CrmPanel>

              {designOrders.length > 0 ? (
                <CrmPanel tint="glass" className="overflow-hidden p-0">
                  <div className="border-b border-[color:var(--app-border)] px-4 py-2.5 text-[12px] font-semibold">
                    Print orders for this design
                  </div>
                  <ul className="divide-y divide-[color:var(--app-border)]">
                    {designOrders.map((o) => (
                      <li key={o.id} className="px-4 py-2.5 text-[12px]">
                        <p className="font-medium">
                          Qty {o.quantity} · {inr(o.totalAmountInr)} ·{" "}
                          {ORDER_STATUS_LABELS[o.orderStatus] || o.orderStatus}
                        </p>
                        <p className="text-[11px] text-[color:var(--app-muted)]">
                          {[o.paperType, o.sizeLabel, o.finishing, o.trackingCode].filter(Boolean).join(" · ")}
                        </p>
                      </li>
                    ))}
                  </ul>
                </CrmPanel>
              ) : null}
            </div>
          ) : (
            <CrmPanel tint="dark" className="flex min-h-[180px] items-center justify-center p-6">
              <p className="text-center text-[12px] text-[color:var(--app-muted)]">
                Select a design project to manage versions, approvals, and print orders.
              </p>
            </CrmPanel>
          )}
        </div>
      )}
    </div>
  )
}
