"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Html5QrcodeScanner } from "html5-qrcode";
import {
  updateProductClearance,
  updateStock,
  scanBarcode,
  addStaff,
  removeStaff,
} from "@/lib/actions";
import type { products } from "@/db/schema";

type Product = typeof products.$inferSelect;
type SeriesPoint = { day: string; revenue: number; orders: number; units: number };
type TopProduct = {
  productId: string | null;
  name: string;
  category: string;
  brand: string;
  units: number;
  revenue: number;
};
type Prediction = {
  id: string;
  productId: string | null;
  forecastQty: number;
  confidence: string | number;
  reason: string;
  productName: string | null;
  category: string | null;
  brand: string | null;
  currentStock: number | null;
  reorderThreshold: number | null;
  expiryDate: Date | null;
};
type Staff = {
  id: string;
  name: string;
  phone: string | null;
  role: string;
  accessLevel: string | null;
  passkeyEnabled: boolean;
};

type Supplier = {
  id: string;
  name: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  category: string | null;
  leadTimeDays: number | null;
  rating: string | number | null;
  notes: string | null;
};
type PO = {
  id: string;
  status: string;
  totalAmount: string | number;
  itemCount: number;
  notes: string | null;
  expectedDate: Date | null;
  createdAt: Date;
  supplierName: string | null;
};
type NotificationRule = {
  id: string;
  channel: string;
  eventType: string;
  enabled: boolean;
  threshold: number | null;
  scheduleTime: string | null;
  scheduleDays: string | null;
  recipientPhone: string | null;
  recipientEmail: string | null;
  messageTemplate: string | null;
};
type Note = {
  id: string;
  authorName: string;
  title: string;
  body: string;
  pinned: boolean;
  createdAt: Date;
};
type ReturnRow = {
  id: string;
  quantity: number;
  refundAmount: string | number;
  reason: string | null;
  createdAt: Date;
  productName: string | null;
};
type AuditEntry = {
  id: string;
  action: string;
  target: string | null;
  createdAt: Date;
};
type ActivityItem = {
  id: string;
  actorName: string;
  action: string;
  target: string | null;
  createdAt: Date;
};
type StoreSettingsRow = {
  id: string;
  openTime: string;
  closeTime: string;
  taxRatePct: string | number;
  gstNumber: string | null;
  deliveryRadiusKm: number;
  enableDelivery: boolean;
} | null;
type ApiKey = {
  id: string;
  name: string;
  last4: string;
  scopes: string;
  active: boolean;
  createdAt: Date;
};
type Announcement = {
  id: string;
  title: string;
  body: string;
  severity: string;
  createdAt: Date;
};

type Props = {
  products: Product[];
  predictions: Prediction[];
  series: SeriesPoint[];
  topProducts: TopProduct[];
  staff: Staff[];
  suppliers: Supplier[];
  purchaseOrders: PO[];
  notificationRules: NotificationRule[];
  notes: Note[];
  returns: ReturnRow[];
  auditLogs: AuditEntry[];
  activityFeed: ActivityItem[];
  storeSettings: StoreSettingsRow;
  apiKeys: ApiKey[];
  announcements: Announcement[];
  isOwner: boolean;
  merchantType: "KIRANA" | "MEDICAL";
  sessionName: string;
};

const TABS = [
  { id: "overview", label: "Overview", icon: "📈", ownerOnly: false },
  { id: "inventory", label: "Inventory & Scanner", icon: "📦", ownerOnly: false },
  { id: "pos", label: "Quick POS", icon: "💳", ownerOnly: false },
  { id: "clearance", label: "Clearance Control", icon: "🏷️", ownerOnly: true },
  { id: "predict", label: "What to Order Next", icon: "🔮", ownerOnly: true },
  { id: "suppliers", label: "Suppliers & POs", icon: "🚚", ownerOnly: true },
  { id: "notifications", label: "Notifications", icon: "🔔", ownerOnly: true },
  { id: "reports", label: "Reports & Returns", icon: "📑", ownerOnly: true },
  { id: "notes", label: "Team Notes", icon: "📝", ownerOnly: false },
  { id: "staff", label: "Staff & RBAC", icon: "👥", ownerOnly: true },
  { id: "settings", label: "Store Settings", icon: "⚙️", ownerOnly: true },
] as const;

export function VendorTabs(props: Props) {
  const { isOwner } = props;
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("overview");

  const visibleTabs = TABS.filter((t) => !t.ownerOnly || isOwner);

  return (
    <div className="mt-8">
      <div className="mb-4 flex flex-wrap gap-1 overflow-auto rounded-2xl border border-slate-200 bg-white p-1.5">
        {visibleTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex flex-shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === t.id ? "bg-slate-900 text-white shadow" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span>{t.icon}</span>
            {t.label}
            {t.ownerOnly && isOwner && (
              <span className="ml-1 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-200">
                Owner
              </span>
            )}
          </button>
        ))}
      </div>

      <div>
        {tab === "overview" && (
          <OverviewTab
            series={props.series}
            topProducts={props.topProducts}
            isOwner={isOwner}
            announcements={props.announcements}
            activityFeed={props.activityFeed}
          />
        )}
        {tab === "inventory" && (
          <InventoryTab products={props.products} merchantType={props.merchantType} />
        )}
        {tab === "pos" && <QuickPOSTab products={props.products} merchantType={props.merchantType} />}
        {tab === "clearance" && isOwner && (
          <ClearanceTab products={props.products} merchantType={props.merchantType} />
        )}
        {tab === "predict" && isOwner && (
          <PredictTab predictions={props.predictions} merchantType={props.merchantType} />
        )}
        {tab === "suppliers" && isOwner && (
          <SuppliersTab suppliers={props.suppliers} purchaseOrders={props.purchaseOrders} />
        )}
        {tab === "notifications" && isOwner && (
          <NotificationsTab rules={props.notificationRules} merchantType={props.merchantType} />
        )}
        {tab === "reports" && isOwner && (
          <ReportsTab series={props.series} returns={props.returns} auditLogs={props.auditLogs} topProducts={props.topProducts} />
        )}
        {tab === "notes" && (
          <NotesTab notes={props.notes} isOwner={isOwner} />
        )}
        {tab === "staff" && isOwner && <StaffTab staff={props.staff} apiKeys={props.apiKeys} />}
        {tab === "settings" && isOwner && (
          <SettingsTab settings={props.storeSettings} merchantType={props.merchantType} />
        )}
      </div>
    </div>
  );
}

// --------------------------------------------------
// Overview (analytics)
// --------------------------------------------------
function OverviewTab({ series, topProducts, isOwner, announcements, activityFeed }: {
  series: SeriesPoint[]; topProducts: TopProduct[]; isOwner: boolean;
  announcements: Announcement[]; activityFeed: ActivityItem[];
}) {
  const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#e11d48", "#0ea5e9", "#8b5cf6", "#ec4899", "#14b8a6"];

  return (
    <div className="space-y-6">
      {/* Announcements banner (for owners) */}
      {isOwner && announcements.length > 0 && (
        <div className="space-y-2">
          {announcements.slice(0, 2).map((a) => (
            <div
              key={a.id}
              className={`rounded-2xl border-l-4 p-3 text-sm ${
                a.severity === "critical" ? "border-rose-500 bg-rose-50 text-rose-900" :
                a.severity === "warning" ? "border-amber-500 bg-amber-50 text-amber-900" :
                "border-blue-500 bg-blue-50 text-blue-900"
              }`}
            >
              <b>{a.title}</b>
              <div className="mt-0.5 text-xs opacity-90">{a.body}</div>
            </div>
          ))}
        </div>
      )}

      {!isOwner && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          You are signed in as a <b>Billing Clerk</b>. Revenue analytics and procurement
          predictions are restricted to the Store Owner. You can scan barcodes and process
          checkout from the <b>Quick POS</b> tab.
        </div>
      )}

      {isOwner && (
        <div className="card p-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Sales velocity · last 30 days</h3>
          <p className="text-xs text-slate-500">Daily revenue & orders</p>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <defs>
                  <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis dataKey="day" stroke="#64748b" fontSize={10} />
                <YAxis yAxisId="left" stroke="#64748b" fontSize={11} tickFormatter={(v: number) => `₹${(v / 1000).toFixed(0)}k`} />
                <YAxis yAxisId="right" orientation="right" stroke="#64748b" fontSize={11} />
                <Tooltip
                  formatter={(v, name) => {
                    const n = String(name ?? "");
                    if (n === "revenue") return [`₹${Number(v).toLocaleString("en-IN")}`, "Revenue"];
                    return [v, "Orders"];
                  }}
                />
                <Area yAxisId="left" type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2} fill="url(#gRev)" />
                <Area yAxisId="right" type="monotone" dataKey="orders" stroke="#10b981" strokeWidth={2} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Top sellers (last 30d)</h3>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProducts} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis type="number" stroke="#64748b" fontSize={11} tickFormatter={(v: number) => `₹${(v / 1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="name" stroke="#64748b" fontSize={10} width={160} />
                <Tooltip formatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`} />
                <Bar dataKey="revenue" radius={[0, 8, 8, 0]}>
                  {topProducts.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent activity */}
        <div className="card p-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Recent store activity</h3>
          <div className="mt-3 space-y-2">
            {activityFeed.slice(0, 5).map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-2 text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{a.actorName}</span>
                  <span className="ml-1 text-slate-600">{a.action.toLowerCase()}</span>
                  {a.target && <span className="ml-1 text-slate-500">· {a.target}</span>}
                </div>
                <span className="text-[10px] text-slate-500">
                  {new Date(a.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
            {activityFeed.length === 0 && (
              <div className="py-4 text-center text-xs text-slate-500">No recent activity.</div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Velocity by units sold</h3>
          <div className="mt-3 space-y-2">
            {topProducts.slice(0, 6).map((p) => {
              const max = Math.max(1, ...topProducts.map((x) => x.units));
              const pct = (p.units / max) * 100;
              return (
                <div key={p.productId ?? p.name}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="truncate font-semibold text-slate-800">{p.name}</span>
                    <span className="flex-shrink-0 font-mono text-slate-600">{p.units} units</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-600" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {topProducts.length === 0 && <div className="text-sm text-slate-500">No sales recorded yet.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Inventory + Scanner
// --------------------------------------------------
function InventoryTab({ products, merchantType }: { products: Product[]; merchantType: "KIRANA" | "MEDICAL" }) {
  const [filter, setFilter] = useState("");
  const [scannedId, setScannedId] = useState<string | null>(null);
  const [scanInput, setScanInput] = useState("");
  const [scanMsg, setScanMsg] = useState<string | null>(null);
  const [scannerEnabled, setScannerEnabled] = useState(true);

  const scannerRef = useRef<HTMLDivElement | null>(null);
  const scannerInstanceRef = useRef<Html5QrcodeScanner | null>(null);
  const lastScannedRef = useRef<string | null>(null);
  const lastScannedAtRef = useRef<number>(0);

  const filtered = useMemo(
    () =>
      products.filter((p) =>
        (p.name + (p.brand ?? "") + (p.barcode ?? "") + (p.category ?? "")).toLowerCase().includes(filter.toLowerCase())
      ),
    [products, filter]
  );

  async function doLookup(barcode: string) {
    setScanMsg(null);
    const code = barcode.trim();
    if (!code) return;

    const res = await scanBarcode(code);
    if (!res.found || !("product" in res) || !res.product) {
      setScanMsg("Barcode not found in your store. Use it to add a new product.");
      setScannedId(null);
    } else {
      setScannedId(res.product.id);
      setScanMsg(`✓ Matched: ${res.product.name}`);
    }
  }

  async function handleManualScan() {
    await doLookup(scanInput);
  }

  useEffect(() => {
    if (!scannerEnabled) return;

    if (!scannerRef.current) return;

    // Prevent double-init in dev strict mode
    if (scannerInstanceRef.current) return;

    const scanner = new Html5QrcodeScanner(
      // html5-qrcode expects an element id or element
      scannerRef.current,
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        // For many barcode types you can just let it detect
        disableFlip: false,
      } as any
    );

    scannerInstanceRef.current = scanner;

    scanner.render((decodedText: string) => {
      const now = Date.now();
      const prev = lastScannedRef.current;
      const prevAt = lastScannedAtRef.current;

      // Debounce repeated scans of same code
      if (prev === decodedText && now - prevAt < 1500) return;

      lastScannedRef.current = decodedText;
      lastScannedAtRef.current = now;

      void doLookup(decodedText);
    });

    return () => {
      // html5-qrcode doesn't always expose a consistent destroy API
      // Stop scanning by disabling and clearing instance refs.
      scannerInstanceRef.current = null;
    };
  }, [scannerEnabled]);

  return (
    <div className="space-y-6">
      <div className="card overflow-hidden">
        <div className="grid gap-0 md:grid-cols-2">
          <div className="relative flex h-64 items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 md:h-72">
            <div className="absolute inset-0 bg-grid opacity-20" />
            <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2 py-1 text-[10px] font-bold uppercase text-emerald-300">
              <span className="live-dot" /> Live
            </div>

            <div className="relative flex w-full flex-col items-center px-4">
              <div className="mb-3 mt-10 w-full max-w-sm">
                <div
                  ref={scannerRef}
                  className="mx-auto"
                  aria-label="Barcode scanner"
                />
              </div>

              <div className="text-xs font-semibold uppercase tracking-widest text-white/90">
                Camera feed
              </div>
              <div className="mt-1 text-[10px] opacity-70 text-white/80">
                {merchantType === "MEDICAL" ? "Pharma barcode / batch # scanner" : "FMCG barcode scanner"}
              </div>
            </div>
          </div>

          <div className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                  {merchantType === "MEDICAL" ? "Scan medicine / batch" : "Scan barcode"}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Real camera scanning via Html5-QrCode. If camera permissions fail, use manual input.
                </p>
              </div>

              <button
                onClick={() => setScannerEnabled((v) => !v)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                type="button"
              >
                {scannerEnabled ? "Pause" : "Resume"}
              </button>
            </div>

            <div className="mt-3 flex gap-2">
              <input
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                placeholder="8901187110018"
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              <button
                onClick={handleManualScan}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                type="button"
              >
                Manual Scan
              </button>
            </div>

            {scanMsg && (
              <div
                className={`mt-2 rounded-lg border px-3 py-2 text-xs ${
                  scanMsg.startsWith("✓")
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                {scanMsg}
              </div>
            )}

            {scannedId && <ScannedProductCard productId={scannedId} products={products} />}

            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[10px]">
              {["8901187110018", "8901063018218", "8901491500018"].map((b) => (
                <button
                  key={b}
                  onClick={() => setScanInput(b)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono hover:bg-slate-100"
                  type="button"
                >
                  {b.slice(-4)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Product table */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
            Inventory ({filtered.length} of {products.length})
          </h3>
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search name, brand, barcode…"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>
        <div className="scrollbar max-h-[520px] overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2">Item</th>
                <th className="px-4 py-2">Category</th>
                <th className="px-4 py-2">Batch</th>
                <th className="px-4 py-2">Expiry</th>
                <th className="px-4 py-2 text-right">MRP</th>
                <th className="px-4 py-2 text-right">Stock</th>
                {merchantType === "MEDICAL" && <th className="px-4 py-2">Schedule</th>}
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => (
                <ProductRow key={p.id} p={p} merchantType={merchantType} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ScannedProductCard({ productId, products }: { productId: string; products: Product[] }) {
  const p = products.find((x) => x.id === productId);
  if (!p) return null;
  return (
    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
      <div className="font-bold">{p.name}</div>
      <div>Brand: {p.brand ?? "—"} · Category: {p.category}</div>
      <div>Batch: {p.batchNumber ?? "—"} · Expiry: {p.expiryDate ? new Date(p.expiryDate).toLocaleDateString() : "—"}</div>
      <div>Current stock: {p.quantity}</div>
    </div>
  );
}

function ProductRow({ p, merchantType }: { p: Product; merchantType: "KIRANA" | "MEDICAL" }) {
  const [busy, setBusy] = useState(false);
  const [qty, setQty] = useState(p.quantity);

  async function commit() {
    if (qty === p.quantity) return;
    setBusy(true);
    await updateStock(p.id, qty);
    setBusy(false);
  }

  const daysToExpiry = p.expiryDate
    ? Math.ceil((new Date(p.expiryDate).getTime() - Date.now()) / 86400000)
    : null;
  const lowStock = p.quantity < p.reorderThreshold;
  const expired = daysToExpiry !== null && daysToExpiry < 0;
  const expiring = daysToExpiry !== null && daysToExpiry >= 0 && daysToExpiry <= 30;

  return (
    <tr className="hover:bg-slate-50">
      <td className="px-4 py-3">
        <div className="font-semibold text-slate-900">{p.name}</div>
        <div className="text-[10px] text-slate-500">{p.brand ?? "—"} · {p.barcode ?? "no barcode"}</div>
      </td>
      <td className="px-4 py-3 text-slate-600">{p.category}</td>
      <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{p.batchNumber ?? "—"}</td>
      <td className="px-4 py-3 text-slate-600">
        {p.expiryDate ? (
          <span className={expired ? "font-semibold text-rose-700" : expiring ? "font-semibold text-amber-700" : ""}>
            {new Date(p.expiryDate).toLocaleDateString()}
            {daysToExpiry !== null && (
              <span className="ml-1 text-[10px]">
                ({expired ? "expired" : `${daysToExpiry}d`})
              </span>
            )}
          </span>
        ) : "—"}
      </td>
      <td className="px-4 py-3 text-right font-mono text-slate-800">₹{parseFloat(String(p.mrp)).toFixed(0)}</td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setQty(Math.max(0, qty - 1))}
            className="h-6 w-6 rounded border border-slate-200 bg-white text-xs hover:bg-slate-50"
          >−</button>
          <input
            type="number"
            value={qty}
            onChange={(e) => setQty(parseInt(e.target.value || "0", 10))}
            onBlur={commit}
            disabled={busy}
            className="h-6 w-12 rounded border border-slate-200 px-1 text-center text-xs font-mono"
          />
          <button
            onClick={() => setQty(qty + 1)}
            className="h-6 w-6 rounded border border-slate-200 bg-white text-xs hover:bg-slate-50"
          >+</button>
        </div>
      </td>
      {merchantType === "MEDICAL" && (
        <td className="px-4 py-3">
          {p.scheduleClass ? (
            <span
              className={`chip ${
                p.scheduleClass === "OTC"
                  ? "bg-emerald-100 text-emerald-700"
                  : p.scheduleClass === "SCHEDULE_H"
                  ? "bg-amber-100 text-amber-700"
                  : p.scheduleClass === "SCHEDULE_H1"
                  ? "bg-orange-100 text-orange-700"
                  : "bg-rose-100 text-rose-700"
              }`}
            >
              {p.scheduleClass}
            </span>
          ) : (
            <span className="text-[11px] text-slate-400">—</span>
          )}
        </td>
      )}
      <td className="px-4 py-3">
        {expired ? (
          <span className="chip bg-rose-100 text-rose-700">Expired</span>
        ) : expiring ? (
          <span className="chip bg-amber-100 text-amber-700">Expiring</span>
        ) : lowStock ? (
          <span className="chip bg-blue-100 text-blue-700">Low stock</span>
        ) : (
          <span className="chip bg-emerald-50 text-emerald-700">Healthy</span>
        )}
      </td>
    </tr>
  );
}

// --------------------------------------------------
// Clearance control
// --------------------------------------------------
function ClearanceTab({ products, merchantType }: { products: Product[]; merchantType: "KIRANA" | "MEDICAL" }) {
  // Default to showing expiring items first
  const sorted = [...products].sort((a, b) => {
    const ad = a.expiryDate ? new Date(a.expiryDate).getTime() : Infinity;
    const bd = b.expiryDate ? new Date(b.expiryDate).getTime() : Infinity;
    return ad - bd;
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 text-sm text-indigo-900">
        <b>Time-decay clearance engine.</b> Items expiring within 30 days get auto-suggested
        for the public B2C marketplace. Admin compliance switches may still hard-block
        specific categories (e.g. Schedule H / X drugs).
      </div>

      <div className="grid gap-3">
        {sorted.map((p) => (
          <ClearanceRow key={p.id} p={p} merchantType={merchantType} />
        ))}
      </div>
    </div>
  );
}

function ClearanceRow({ p, merchantType }: { p: Product; merchantType: "KIRANA" | "MEDICAL" }) {
  const [push, setPush] = useState(p.pushToMarketplace);
  const [discount, setDiscount] = useState(p.clearanceDiscountPct);
  const [busy, setBusy] = useState(false);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);

  const daysToExpiry = p.expiryDate
    ? Math.ceil((new Date(p.expiryDate).getTime() - Date.now()) / 86400000)
    : null;
  const shouldSuggest = daysToExpiry !== null && daysToExpiry <= 30 && daysToExpiry >= 0;

  async function save() {
    setBusy(true);
    const res = await updateProductClearance(p.id, push, discount);
    if (res.blocked) {
      setPush(false);
      setBlockedReason(res.reason ?? "Blocked by compliance.");
    } else {
      setBlockedReason(null);
    }
    setBusy(false);
  }

  return (
    <div className="card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-900">{p.name}</span>
            {p.scheduleClass && (
              <span
                className={`chip ${
                  p.scheduleClass === "OTC" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                }`}
              >
                {p.scheduleClass}
              </span>
            )}
            {shouldSuggest && (
              <span className="chip bg-amber-100 text-amber-700">⏰ Expiring in {daysToExpiry}d</span>
            )}
            {p.requiresPrescription && (
              <span className="chip bg-violet-100 text-violet-700">Rx required</span>
            )}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Batch: {p.batchNumber ?? "—"} · MRP ₹{parseFloat(String(p.mrp)).toFixed(0)} · Stock: {p.quantity}
            {daysToExpiry !== null && (
              <>
                {" "}· Expires: {new Date(p.expiryDate!).toLocaleDateString()} ({daysToExpiry}d)
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <span className="text-xs font-semibold text-slate-600">Discount</span>
            <input
              type="number"
              min={0}
              max={90}
              value={discount}
              onChange={(e) => setDiscount(parseInt(e.target.value || "0", 10))}
              className="h-8 w-16 rounded-lg border border-slate-200 px-2 text-center text-sm font-mono"
            />
            <span className="text-xs font-bold text-slate-500">%</span>
          </div>
          <button
            onClick={save}
            disabled={busy}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={push}
            onChange={(e) => setPush(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="font-semibold text-slate-800">Push to public B2C clearance marketplace</span>
        </label>
        <div className="text-xs text-slate-500">
          Final price: ₹{((parseFloat(String(p.mrp)) * (100 - discount)) / 100).toFixed(0)}
        </div>
      </div>

      {blockedReason && (
        <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          ⚠ {blockedReason}
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// Predictions — "What to order next"
// --------------------------------------------------
function PredictTab({ predictions, merchantType }: { predictions: Prediction[]; merchantType: "KIRANA" | "MEDICAL" }) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-violet-200 bg-violet-50/60 p-4 text-sm text-violet-900">
        <b>🔮 Predictive procurement engine.</b> Forecasted from 60 days of transaction data ×
        {merchantType === "MEDICAL" ? " seasonal disease wave signals + chronic-refill cycles" : " seasonal trends + basket co-purchase patterns"}.
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {predictions.map((p) => {
          const conf = Math.round(parseFloat(String(p.confidence)) * 100);
          const stock = p.currentStock ?? 0;
          const threshold = p.reorderThreshold ?? 0;
          const ratio = threshold === 0 ? 0 : Math.min(100, (stock / threshold) * 100);
          const low = stock < threshold;
          const daysToExpiry = p.expiryDate
            ? Math.ceil((new Date(p.expiryDate).getTime() - Date.now()) / 86400000)
            : null;
          return (
            <div key={p.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-900">{p.productName ?? "Unknown"}</div>
                  <div className="text-xs text-slate-500">
                    {p.brand ?? "—"} · {p.category ?? "—"}
                  </div>
                </div>
                <div className="rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                  ML · {conf}% conf
                </div>
              </div>
              <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700 italic">
                "{p.reason}"
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Forecast</div>
                  <div className="text-lg font-black text-indigo-700">{p.forecastQty} units</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Current stock</div>
                  <div className={`text-lg font-black ${low ? "text-rose-700" : "text-slate-900"}`}>{stock}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Threshold</div>
                  <div className="text-lg font-black text-slate-900">{threshold}</div>
                </div>
              </div>
              <div className="mt-2">
                <div className="mb-0.5 flex justify-between text-[10px] text-slate-500">
                  <span>Stock vs reorder threshold</span>
                  <span>{ratio.toFixed(0)}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full ${low ? "bg-rose-500" : "bg-emerald-500"}`}
                    style={{ width: `${ratio}%` }}
                  />
                </div>
              </div>
              {daysToExpiry !== null && (
                <div className="mt-2 text-[11px] text-slate-500">
                  Batch expiry in <b className={daysToExpiry < 30 ? "text-amber-700" : "text-slate-700"}>{daysToExpiry}d</b>
                </div>
              )}
              <button className="mt-3 w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800">
                Draft PO for {p.forecastQty} units →
              </button>
            </div>
          );
        })}
        {predictions.length === 0 && (
          <div className="card p-6 text-center text-sm text-slate-500">
            Not enough sales data yet to run predictions.
          </div>
        )}
      </div>
    </div>
  );
}

// --------------------------------------------------
// Staff & RBAC
// --------------------------------------------------
function StaffTab({ staff, apiKeys }: { staff: Staff[]; apiKeys: ApiKey[] }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [access, setAccess] = useState<"SCAN_ONLY" | "BILLING" | "FULL">("SCAN_ONLY");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showApi, setShowApi] = useState(false);

  async function handleAdd() {
    setErr(null);
    if (!name.trim() || !phone.trim()) {
      setErr("Name and phone are required.");
      return;
    }
    setBusy(true);
    const res = await addStaff(name.trim(), phone.trim(), access);
    setBusy(false);
    if (!res.ok) {
      setErr(res.error ?? "Failed to add staff");
      return;
    }
    setName(""); setPhone(""); setAccess("SCAN_ONLY"); setAdding(false);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 text-sm text-blue-900">
        <b>Role-based access control.</b> Owners see revenue charts and prediction panels. Clerks
        are restricted to camera scanning and billing. Each clerk gets their own WhatsApp-OTP login.
      </div>

      <div className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
            Clerks ({staff.length})
          </h3>
          <button
            onClick={() => setAdding((v) => !v)}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            {adding ? "Cancel" : "+ Add clerk"}
          </button>
        </div>

        {adding && (
          <div className="mb-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 md:grid-cols-4">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91XXXXXXXXXX"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            />
            <select
              value={access}
              onChange={(e) => setAccess(e.target.value as "SCAN_ONLY" | "BILLING" | "FULL")}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="SCAN_ONLY">Scan-only (aisle walking)</option>
              <option value="BILLING">Billing (scan + checkout)</option>
              <option value="FULL">Full (incl. stock adjustments)</option>
            </select>
            <button
              onClick={handleAdd}
              disabled={busy}
              className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {busy ? "Adding…" : "Invite clerk"}
            </button>
            {err && <div className="md:col-span-4 text-xs text-rose-700">{err}</div>}
          </div>
        )}

        <div className="space-y-2">
          {staff.length === 0 && (
            <div className="py-6 text-center text-sm text-slate-500">
              No clerks yet. Add your first team member.
            </div>
          )}
          {staff.map((s) => (
            <StaffRow key={s.id} s={s} />
          ))}
        </div>
      </div>

      {/* API keys for integrations */}
      <div className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">API Keys & Integrations</h3>
            <p className="text-xs text-slate-500">Connect POS terminals, barcode printers, accounting software</p>
          </div>
          <button
            onClick={() => setShowApi(!showApi)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {showApi ? "Hide" : "Manage"}
          </button>
        </div>
        {showApi && (
          <div className="space-y-2">
            {apiKeys.length === 0 && (
              <div className="py-4 text-center text-xs text-slate-500">
                No API keys. Create one to connect external systems.
              </div>
            )}
            {apiKeys.map((k) => (
              <div key={k.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">{k.name}</span>
                    <span className={`chip ${k.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>
                      {k.active ? "Active" : "Revoked"}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-600">
                    ••••••••••••{k.last4} · {k.scopes.split(",").length} scopes
                  </div>
                </div>
                <button className="rounded-lg border border-rose-200 bg-white px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                  Revoke
                </button>
              </div>
            ))}
            <button className="mt-2 w-full rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 py-3 text-xs font-semibold text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/40">
              + Generate new API key
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function StaffRow({ s }: { s: Staff }) {
  const [busy, setBusy] = useState(false);
  async function handleRemove() {
    if (!confirm(`Remove ${s.name}?`)) return;
    setBusy(true);
    await removeStaff(s.id);
    setBusy(false);
  }
  const accessLabel =
    s.accessLevel === "SCAN_ONLY" ? "Scan-only" : s.accessLevel === "BILLING" ? "Billing" : "Full";
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 p-3">
      <div>
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-900">{s.name}</span>
          {s.passkeyEnabled && (
            <span className="chip bg-violet-100 text-violet-700">🔑 Passkey</span>
          )}
          <span className="chip bg-slate-100 text-slate-700">{accessLabel}</span>
        </div>
        <div className="text-xs text-slate-500">{s.phone}</div>
      </div>
      <button
        onClick={handleRemove}
        disabled={busy}
        className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
      >
        Remove
      </button>
    </div>
  );
}

// --------------------------------------------------
// Quick POS
// --------------------------------------------------
type CartItem = Product & { cartQty: number };

function QuickPOSTab({ products, merchantType }: { products: Product[]; merchantType: "KIRANA" | "MEDICAL" }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [paid, setPaid] = useState(false);

  const filtered = products.filter((p) =>
    (p.name + (p.brand ?? "") + (p.barcode ?? "")).toLowerCase().includes(search.toLowerCase())
  );

  function addToCart(p: Product) {
    if (p.quantity < 1) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.id === p.id);
      if (existing) {
        return prev.map((c) => c.id === p.id ? { ...c, cartQty: Math.min(p.quantity, c.cartQty + 1) } : c);
      }
      return [...prev, { ...p, cartQty: 1 }];
    });
  }

  function updateQty(id: string, qty: number) {
    setCart((prev) => prev.map((c) => c.id === id ? { ...c, cartQty: Math.max(0, qty) } : c).filter((c) => c.cartQty > 0));
  }

  const subtotal = cart.reduce((s, c) => s + parseFloat(String(c.mrp)) * c.cartQty, 0);
  const tax = subtotal * 0.05;
  const total = subtotal + tax;

  function checkout() {
    if (cart.length === 0) return;
    setPaid(true);
    setTimeout(() => {
      setCart([]);
      setPaid(false);
    }, 2500);
  }

  if (paid) {
    return (
      <div className="card p-10 text-center">
        <div className="mb-3 text-5xl">✅</div>
        <h3 className="text-xl font-bold text-emerald-700">Payment received</h3>
        <p className="mt-2 text-sm text-slate-600">₹{total.toFixed(2)} · {cart.reduce((s, c) => s + c.cartQty, 0)} items</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <div className="card p-4 lg:col-span-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
          {merchantType === "MEDICAL" ? "Dispense medicine" : "Add items to bill"}
        </h3>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, brand, or barcode…"
          className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
        />
        <div className="mt-3 grid max-h-[500px] grid-cols-2 gap-2 overflow-auto pr-1 md:grid-cols-3">
          {filtered.slice(0, 30).map((p) => (
            <button
              key={p.id}
              onClick={() => addToCart(p)}
              disabled={p.quantity < 1}
              className="rounded-lg border border-slate-200 bg-white p-2 text-left hover:border-indigo-400 hover:bg-indigo-50/40 disabled:opacity-40"
            >
              <div className="truncate text-xs font-semibold text-slate-900">{p.name}</div>
              <div className="text-[10px] text-slate-500">{p.brand}</div>
              <div className="mt-1 flex items-center justify-between text-[11px]">
                <span className="font-bold text-emerald-700">₹{parseFloat(String(p.mrp)).toFixed(0)}</span>
                <span className={`font-mono ${p.quantity < 5 ? "text-rose-600" : "text-slate-500"}`}>
                  ×{p.quantity}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="card flex flex-col p-4 lg:col-span-2">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Current bill</h3>
        <div className="mt-2 flex-1 space-y-1 overflow-auto">
          {cart.length === 0 && <div className="py-6 text-center text-xs text-slate-500">Cart is empty</div>}
          {cart.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-2 text-xs">
              <div className="flex-1">
                <div className="font-semibold text-slate-900 truncate">{c.name}</div>
                <div className="text-[10px] text-slate-500">₹{parseFloat(String(c.mrp)).toFixed(0)} × {c.cartQty}</div>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => updateQty(c.id, c.cartQty - 1)} className="h-5 w-5 rounded bg-white text-xs">−</button>
                <span className="w-5 text-center font-mono">{c.cartQty}</span>
                <button onClick={() => updateQty(c.id, c.cartQty + 1)} className="h-5 w-5 rounded bg-white text-xs">+</button>
              </div>
              <div className="ml-2 w-14 text-right font-mono font-bold">₹{(parseFloat(String(c.mrp)) * c.cartQty).toFixed(0)}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm">
          <div className="flex justify-between text-slate-600"><span>Subtotal</span><span className="font-mono">₹{subtotal.toFixed(2)}</span></div>
          <div className="flex justify-between text-slate-600"><span>GST (5%)</span><span className="font-mono">₹{tax.toFixed(2)}</span></div>
          <div className="flex justify-between text-base font-bold text-slate-900"><span>Total</span><span className="font-mono">₹{total.toFixed(2)}</span></div>
        </div>
        <button
          onClick={checkout}
          disabled={cart.length === 0}
          className="mt-3 rounded-lg bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
        >
          💳 Charge ₹{total.toFixed(2)}
        </button>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Suppliers & POs
// --------------------------------------------------
function SuppliersTab({ suppliers, purchaseOrders }: { suppliers: Supplier[]; purchaseOrders: PO[] }) {
  const [tab, setTab] = useState<"suppliers" | "po">("suppliers");

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button
          onClick={() => setTab("suppliers")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === "suppliers" ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700"}`}
        >
          🚚 Suppliers ({suppliers.length})
        </button>
        <button
          onClick={() => setTab("po")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === "po" ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700"}`}
        >
          📋 Purchase Orders ({purchaseOrders.length})
        </button>
      </div>

      {tab === "suppliers" && (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {suppliers.map((s) => (
            <div key={s.id} className="card p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-bold text-slate-900">{s.name}</div>
                  <div className="text-xs text-slate-500">{s.category}</div>
                </div>
                <span className="chip bg-amber-100 text-amber-700">★ {parseFloat(String(s.rating ?? "0")).toFixed(1)}</span>
              </div>
              <div className="mt-2 space-y-0.5 text-xs text-slate-700">
                <div>👤 {s.contactPerson ?? "—"}</div>
                <div>📞 {s.phone ?? "—"}</div>
                <div>📧 {s.email ?? "—"}</div>
                <div>🚚 Lead time: {s.leadTimeDays ?? "?"} days</div>
              </div>
              <div className="mt-3 flex gap-2">
                <button className="flex-1 rounded-lg bg-indigo-600 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700">
                  Create PO →
                </button>
                <button className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">
                  Call
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "po" && (
        <div className="card overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2">Created</th>
                <th className="px-4 py-2">Supplier</th>
                <th className="px-4 py-2">Items</th>
                <th className="px-4 py-2 text-right">Amount</th>
                <th className="px-4 py-2">Expected</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchaseOrders.map((po) => (
                <tr key={po.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-mono text-[11px] text-slate-600">{new Date(po.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-2 font-semibold text-slate-900">{po.supplierName ?? "—"}</td>
                  <td className="px-4 py-2 text-slate-700">{po.itemCount}</td>
                  <td className="px-4 py-2 text-right font-mono text-emerald-700">₹{parseFloat(String(po.totalAmount)).toLocaleString("en-IN")}</td>
                  <td className="px-4 py-2 text-slate-600">
                    {po.expectedDate ? new Date(po.expectedDate).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-2">
                    <span className={`chip ${
                      po.status === "RECEIVED" ? "bg-emerald-100 text-emerald-700" :
                      po.status === "SENT" ? "bg-blue-100 text-blue-700" :
                      po.status === "PARTIAL" ? "bg-amber-100 text-amber-700" :
                      po.status === "DRAFT" ? "bg-slate-100 text-slate-700" :
                      "bg-rose-100 text-rose-700"
                    }`}>
                      {po.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// Notifications
// --------------------------------------------------
function NotificationsTab({ rules, merchantType }: { rules: NotificationRule[]; merchantType: "KIRANA" | "MEDICAL" }) {
  const [open, setOpen] = useState(false);
  const [channel, setChannel] = useState("WHATSAPP");
  const [eventType, setEventType] = useState("LOW_STOCK");
  const [threshold, setThreshold] = useState(15);
  const [time, setTime] = useState("20:00");
  const [days, setDays] = useState("MON,TUE,WED,THU,FRI");
  const [recipient, setRecipient] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleAdd() {
    setBusy(true);
    const { createNotificationRule } = await import("@/lib/actions");
    await createNotificationRule(
      channel,
      eventType,
      ["LOW_STOCK", "EXPIRY"].includes(eventType) ? threshold : null,
      eventType === "DAILY_SUMMARY" ? time : null,
      eventType === "DAILY_SUMMARY" ? days : null,
      recipient || (channel === "EMAIL" ? "owner@store.in" : "+9198XXXXXXXX"),
      null
    );
    setBusy(false);
    setOpen(false);
  }

  const CHANNEL_ICONS: Record<string, string> = {
    WHATSAPP: "💬",
    SMS: "📱",
    EMAIL: "📧",
    IN_APP: "🔔",
  };

  const EVENT_LABELS: Record<string, string> = {
    LOW_STOCK: "Low stock alert",
    EXPIRY: "Expiry warning",
    DAILY_SUMMARY: "Daily revenue digest",
    REORDER_DUE: "Reorder due",
    PRICE_CHANGE: "Price change",
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-violet-200 bg-violet-50/60 p-4 text-sm text-violet-900">
        <b>🔔 Notification rules.</b> Get pinged on WhatsApp, SMS, email, or in-app at the exact
        time you choose — for low stock, expiry, daily digests, reorder due dates, and price changes.
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
          Active rules ({rules.filter((r) => r.enabled).length} of {rules.length})
        </h3>
        <button
          onClick={() => setOpen(!open)}
          className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
        >
          {open ? "Cancel" : "+ New rule"}
        </button>
      </div>

      {open && (
        <div className="card space-y-3 p-4">
          <h4 className="text-sm font-bold text-slate-900">Configure new alert</h4>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Event type</span>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="LOW_STOCK">Low stock (threshold)</option>
                <option value="EXPIRY">Expiry warning (days)</option>
                <option value="DAILY_SUMMARY">Daily revenue digest</option>
                <option value="REORDER_DUE">Reorder due</option>
                <option value="PRICE_CHANGE">Price change</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Channel</span>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="WHATSAPP">💬 WhatsApp</option>
                <option value="SMS">📱 SMS</option>
                <option value="EMAIL">📧 Email</option>
                <option value="IN_APP">🔔 In-app</option>
              </select>
            </label>
            {["LOW_STOCK", "EXPIRY"].includes(eventType) && (
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Threshold ({eventType === "EXPIRY" ? "days before expiry" : "units"})</span>
                <input
                  type="number"
                  value={threshold}
                  onChange={(e) => setThreshold(parseInt(e.target.value || "0", 10))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </label>
            )}
            {eventType === "DAILY_SUMMARY" && (
              <>
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">Send time</span>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block md:col-span-2">
                  <span className="text-xs font-semibold text-slate-700">Send on</span>
                  <input
                    value={days}
                    onChange={(e) => setDays(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
                    placeholder="MON,TUE,WED,THU,FRI"
                  />
                </label>
              </>
            )}
            <label className="block md:col-span-2">
              <span className="text-xs font-semibold text-slate-700">
                Recipient ({channel === "EMAIL" ? "email" : "phone"})
              </span>
              <input
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder={channel === "EMAIL" ? "owner@store.in" : "+9198XXXXXXXXXX"}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
          </div>
          <button
            onClick={handleAdd}
            disabled={busy}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
          >
            {busy ? "Creating…" : "Create alert rule"}
          </button>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {rules.map((r) => (
          <NotificationRuleCard key={r.id} rule={r} icons={CHANNEL_ICONS} labels={EVENT_LABELS} />
        ))}
        {rules.length === 0 && (
          <div className="card p-6 text-center text-sm text-slate-500">
            No notification rules. Add your first to get timely alerts.
          </div>
        )}
      </div>
    </div>
  );
}

function NotificationRuleCard({
  rule, icons, labels,
}: {
  rule: NotificationRule;
  icons: Record<string, string>;
  labels: Record<string, string>;
}) {
  const [enabled, setEnabled] = useState(rule.enabled);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    const next = !enabled;
    setEnabled(next);
    const { toggleNotificationRule } = await import("@/lib/actions");
    await toggleNotificationRule(rule.id, next);
    setBusy(false);
  }

  const recipient = rule.recipientEmail ?? rule.recipientPhone ?? "—";
  const when = rule.eventType === "DAILY_SUMMARY"
    ? `${rule.scheduleTime ?? ""} · ${rule.scheduleDays ?? ""}`
    : rule.threshold !== null
    ? `≤ ${rule.threshold} ${rule.eventType === "EXPIRY" ? "days" : "units"}`
    : "Always";

  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">{icons[rule.channel] ?? "🔔"}</span>
            <span className="font-bold text-slate-900">{labels[rule.eventType] ?? rule.eventType}</span>
            <span className={`chip ${enabled ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
              {enabled ? "ACTIVE" : "PAUSED"}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-600">
            via <b>{rule.channel}</b> · {when} · to {recipient}
          </div>
          {rule.messageTemplate && (
            <div className="mt-2 rounded-lg bg-slate-50 p-2 font-mono text-[10px] text-slate-600 italic">
              "{rule.messageTemplate}"
            </div>
          )}
        </div>
        <button
          onClick={toggle}
          disabled={busy}
          className={`relative h-6 w-11 flex-shrink-0 rounded-full transition ${enabled ? "bg-emerald-500" : "bg-slate-300"}`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${enabled ? "left-5" : "left-0.5"}`} />
        </button>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Reports & Returns
// --------------------------------------------------
function ReportsTab({ series, returns, auditLogs, topProducts }: {
  series: SeriesPoint[];
  returns: ReturnRow[];
  auditLogs: AuditEntry[];
  topProducts: TopProduct[];
}) {
  const totalRevenue = series.reduce((s, d) => s + d.revenue, 0);
  const totalOrders = series.reduce((s, d) => s + d.orders, 0);
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const totalRefunds = returns.reduce((s, r) => s + parseFloat(String(r.refundAmount)), 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 md:grid-cols-4">
        <MiniKPI label="30d Revenue" value={`₹${Math.round(totalRevenue).toLocaleString("en-IN")}`} tone="emerald" />
        <MiniKPI label="30d Orders" value={totalOrders.toString()} tone="blue" />
        <MiniKPI label="Avg order value" value={`₹${avgOrderValue.toFixed(0)}`} tone="indigo" />
        <MiniKPI label="Refunds" value={`₹${Math.round(totalRefunds).toLocaleString("en-IN")}`} tone="rose" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card p-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Recent returns & refunds</h3>
          <div className="mt-3 space-y-2">
            {returns.slice(0, 5).map((r) => (
              <div key={r.id} className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 p-2 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">{r.productName ?? "Unknown item"}</div>
                  <div className="text-[11px] text-slate-500">{r.reason ?? "—"} · {r.quantity} units</div>
                </div>
                <div className="text-right">
                  <div className="font-mono font-bold text-rose-700">−₹{parseFloat(String(r.refundAmount)).toFixed(0)}</div>
                  <div className="text-[10px] text-slate-500">{new Date(r.createdAt).toLocaleDateString()}</div>
                </div>
              </div>
            ))}
            {returns.length === 0 && <div className="py-4 text-center text-xs text-slate-500">No returns yet.</div>}
          </div>
        </div>

        <div className="card p-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Audit trail</h3>
          <div className="mt-3 space-y-1.5">
            {auditLogs.slice(0, 6).map((l) => (
              <div key={l.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="chip bg-slate-200 text-slate-700">{l.action.replace(/_/g, " ")}</span>
                  <span className="text-slate-700">{l.target ?? "—"}</span>
                </div>
                <span className="text-[10px] text-slate-500">{new Date(l.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
            {auditLogs.length === 0 && <div className="py-4 text-center text-xs text-slate-500">No activity.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniKPI({ label, value, tone }: { label: string; value: string; tone: "emerald" | "blue" | "indigo" | "rose" }) {
  const color = { emerald: "text-emerald-700", blue: "text-blue-700", indigo: "text-indigo-700", rose: "text-rose-700" }[tone];
  return (
    <div className="card p-4">
      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-black ${color}`}>{value}</div>
    </div>
  );
}

// --------------------------------------------------
// Notes
// --------------------------------------------------
function NotesTab({ notes, isOwner }: { notes: Note[]; isOwner: boolean }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [busy, setBusy] = useState(false);

  async function add() {
    if (!title.trim() || !body.trim()) return;
    setBusy(true);
    const { createNote } = await import("@/lib/actions");
    await createNote(title, body, pinned);
    setBusy(false);
    setTitle(""); setBody(""); setPinned(false); setOpen(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
          Team notes ({notes.length})
        </h3>
        <button
          onClick={() => setOpen(!open)}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          {open ? "Cancel" : "+ New note"}
        </button>
      </div>

      {open && (
        <div className="card space-y-2 p-4">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold"
          />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            placeholder="Body…"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="rounded" />
              Pin to top
            </label>
            <button
              onClick={add}
              disabled={busy}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save note"}
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {notes.map((n) => (
          <div key={n.id} className={`card p-4 ${n.pinned ? "border-l-4 border-l-amber-500" : ""}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  {n.pinned && <span className="text-amber-500">📌</span>}
                  <span className="font-bold text-slate-900">{n.title}</span>
                </div>
                <p className="mt-1 text-sm text-slate-700">{n.body}</p>
                <div className="mt-2 text-[11px] text-slate-500">
                  by {n.authorName} · {new Date(n.createdAt).toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        ))}
        {notes.length === 0 && (
          <div className="card p-6 text-center text-sm text-slate-500 md:col-span-2">
            No notes yet. Add your first.
          </div>
        )}
      </div>
    </div>
  );
}

// --------------------------------------------------
// Store settings
// --------------------------------------------------
function SettingsTab({ settings, merchantType }: { settings: StoreSettingsRow; merchantType: "KIRANA" | "MEDICAL" }) {
  const [open, setOpen] = useState(settings?.openTime ?? "09:00");
  const [close, setClose] = useState(settings?.closeTime ?? "21:00");
  const [tax, setTax] = useState(parseFloat(String(settings?.taxRatePct ?? "5")));
  const [gst, setGst] = useState(settings?.gstNumber ?? "");
  const [radius, setRadius] = useState(settings?.deliveryRadiusKm ?? 3);
  const [delivery, setDelivery] = useState(settings?.enableDelivery ?? false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function save() {
    setBusy(true);
    const { updateStoreSettings } = await import("@/lib/actions");
    await updateStoreSettings({ openTime: open, closeTime: close, taxRatePct: tax, gstNumber: gst, deliveryRadiusKm: radius, enableDelivery: delivery });
    setBusy(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Operating hours</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Opens at</span>
            <input type="time" value={open} onChange={(e) => setOpen(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Closes at</span>
            <input type="time" value={close} onChange={(e) => setClose(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </label>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Tax & compliance</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">GST rate (%)</span>
            <input type="number" value={tax} onChange={(e) => setTax(parseFloat(e.target.value || "0"))} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">{merchantType === "MEDICAL" ? "Drug license #" : "FSSAI / GST #"}</span>
            <input value={gst} onChange={(e) => setGst(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono" />
          </label>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Delivery</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Delivery radius (km)</span>
            <input type="number" value={radius} onChange={(e) => setRadius(parseInt(e.target.value || "0", 10))} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </label>
          <label className="flex items-center gap-2 pt-5 text-sm">
            <input type="checkbox" checked={delivery} onChange={(e) => setDelivery(e.target.checked)} className="h-4 w-4 rounded" />
            <span className="font-semibold">Enable home delivery</span>
          </label>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={save}
          disabled={busy}
          className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save settings"}
        </button>
        {saved && <span className="text-sm font-semibold text-emerald-700">✓ Saved</span>}
      </div>
    </div>
  );
}
