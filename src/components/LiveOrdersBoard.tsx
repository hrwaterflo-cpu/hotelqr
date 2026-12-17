"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Banknote,
  Bell,
  BellRing,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  IndianRupee,
  LayoutGrid,
  Printer,
  QrCode,
  RefreshCw,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import { formatINR } from "@/lib/format";
import { playKitchenBell } from "@/lib/sound";

interface OrderItemRow {
  id: string;
  name: string;
  price: number;
  quantity: number;
  dietType: string;
}

interface OrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  notes: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  upiRef: string;
  rating: number | null;
  subtotal: number;
  gstAmount: number;
  totalAmount: number;
  createdAt: string;
  table: { id: string; name: string; code: string };
  items: OrderItemRow[];
}

interface AlertRow {
  id: string;
  type: string;
  message: string;
  orderId: string | null;
  createdAt: string;
  table: { id: string; name: string; code: string };
}

interface FloorTableRow {
  id: string;
  name: string;
  code: string;
  seats: number;
  floorState: "FREE" | "OCCUPIED" | "PAYMENT_DUE" | "ALERT";
  activeOrderCount: number;
  activeTotal: number;
}

interface FeedbackRow {
  id: string;
  orderNumber: string;
  rating: number;
  feedbackTags: string;
  feedbackNote: string;
  table: { name: string };
}

interface DashboardStats {
  todayOrdersCount: number;
  todayRevenue: number;
  upiRevenue: number;
  cashRevenue: number;
  pendingOrdersCount: number;
  openAlertsCount: number;
  avgRating: number | null;
  ratingsCount: number;
}

function getMinutesAgo(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

export function LiveOrdersBoard() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [floorTables, setFloorTables] = useState<FloorTableRow[]>([]);
  const [recentFeedback, setRecentFeedback] = useState<FeedbackRow[]>([]);
  const [restaurantSlug, setRestaurantSlug] = useState<string>("");
  const [flashDealActive, setFlashDealActive] = useState(false);
  const [flashDealText, setFlashDealText] = useState("");
  const [stats, setStats] = useState<DashboardStats>({
    todayOrdersCount: 0,
    todayRevenue: 0,
    upiRevenue: 0,
    cashRevenue: 0,
    pendingOrdersCount: 0,
    openAlertsCount: 0,
    avgRating: null,
    ratingsCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ACTIVE" | "COMPLETED" | "ALL">("ACTIVE");
  const [viewMode, setViewMode] = useState<"COUNTER" | "KDS">("COUNTER");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [savingDeal, setSavingDeal] = useState(false);
  const [isAcceptingOrders, setIsAcceptingOrders] = useState(true);

  const knownOrderIdsRef = useRef<Set<string> | null>(null);
  const knownAlertIdsRef = useRef<Set<string> | null>(null);

  const fetchLive = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard/live", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();

      const incomingOrders: OrderRow[] = data.orders || [];
      const incomingAlerts: AlertRow[] = data.alerts || [];

      if (knownOrderIdsRef.current !== null && knownAlertIdsRef.current !== null) {
        const hasNewOrder = incomingOrders.some(
          (o) => !knownOrderIdsRef.current!.has(o.id)
        );
        const hasNewAlert = incomingAlerts.some(
          (a) => !knownAlertIdsRef.current!.has(a.id)
        );
        if ((hasNewOrder || hasNewAlert) && soundEnabled) {
          playKitchenBell();
        }
      }

      knownOrderIdsRef.current = new Set(incomingOrders.map((o) => o.id));
      knownAlertIdsRef.current = new Set(incomingAlerts.map((a) => a.id));

      setOrders(incomingOrders);
      setAlerts(incomingAlerts);
      setFloorTables(data.floorTables || []);
      setRecentFeedback(data.recentFeedback || []);
      if (data.restaurant) {
        setIsAcceptingOrders(Boolean(data.restaurant.isAcceptingOrders));
        setRestaurantSlug(data.restaurant.slug || "");
        setFlashDealActive((prev) =>
          loading ? Boolean(data.restaurant.flashDealActive) : prev
        );
        setFlashDealText((prev) =>
          loading ? data.restaurant.flashDealText || "" : prev
        );
      }
      if (data.stats) setStats(data.stats);
      setLastUpdated(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    } finally {
      setLoading(false);
    }
  }, [soundEnabled, loading]);

  useEffect(() => {
    fetchLive();
    const timer = setInterval(fetchLive, 2500);
    return () => clearInterval(timer);
  }, [fetchLive]);

  async function updateOrder(
    orderId: string,
    payload: Record<string, string>
  ) {
    await fetch(`/api/dashboard/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    await fetchLive();
  }

  async function resolveAlert(alertId: string) {
    await fetch(`/api/dashboard/alerts/${alertId}`, {
      method: "PATCH",
    });
    await fetchLive();
  }

  async function toggleKitchenOpen() {
    const next = !isAcceptingOrders;
    setIsAcceptingOrders(next);
    await fetch("/api/dashboard/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAcceptingOrders: next }),
    });
  }

  async function saveFlashDeal(nextActive?: boolean) {
    setSavingDeal(true);
    const activeVal =
      typeof nextActive === "boolean" ? nextActive : flashDealActive;
    try {
      await fetch("/api/dashboard/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          flashDealActive: activeVal,
          flashDealText,
        }),
      });
      setFlashDealActive(activeVal);
    } finally {
      setSavingDeal(false);
    }
  }

  function printReceipt(order: OrderRow) {
    const win = window.open("", "_blank", "width=360,height=600");
    if (!win) return;
    const rowsHtml = order.items
      .map(
        (i) =>
          `<tr><td style="padding:4px 0">${i.quantity}x ${i.name}</td><td style="text-align:right">₹${(i.price * i.quantity).toFixed(0)}</td></tr>`
      )
      .join("");

    win.document.write(`
      <html><body style="font-family:monospace;padding:16px;max-width:300px;margin:auto">
        <h2 style="text-align:center;margin:0">${order.orderNumber}</h2>
        <p style="text-align:center;margin:4px 0">Table: <strong>${order.table.name}</strong></p>
        <hr/>
        <table style="width:100%;font-size:13px">${rowsHtml}</table>
        <hr/>
        <div style="display:flex;justify-content:space-between;font-size:13px"><span>Subtotal</span><span>₹${order.subtotal.toFixed(2)}</span></div>
        <div style="display:flex;justify-content:space-between;font-size:13px"><span>GST</span><span>₹${order.gstAmount.toFixed(2)}</span></div>
        <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:15px;margin-top:6px"><span>Total</span><span>₹${order.totalAmount.toFixed(2)}</span></div>
        <p style="margin-top:10px;font-size:12px">Payment: ${order.paymentStatus} (${order.paymentMethod})</p>
        <script>window.print();</script>
      </body></html>
    `);
    win.document.close();
  }

  const visibleOrders = orders.filter((o) => {
    if (viewMode === "KDS") {
      return (
        o.status === "PENDING" ||
        o.status === "PREPARING" ||
        o.status === "READY"
      );
    }
    if (filter === "ACTIVE") {
      return (
        o.status !== "CANCELLED" &&
        (o.status !== "SERVED" || o.paymentStatus !== "PAID")
      );
    }
    if (filter === "COMPLETED") {
      return o.status === "SERVED" && o.paymentStatus === "PAID";
    }
    return true;
  });

  const kdsSortedOrders =
    viewMode === "KDS" ? [...visibleOrders].reverse() : visibleOrders;

  const upiPercent =
    stats.todayRevenue > 0
      ? Math.round((stats.upiRevenue / stats.todayRevenue) * 100)
      : 0;

  const statusBadgeClass = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "PREPARING":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "READY":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "SERVED":
        return "bg-stone-100 text-stone-700 border-stone-200";
      default:
        return "bg-red-100 text-red-700 border-red-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">
            Live Counter &amp; Kitchen Command
          </h2>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-stone-500">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            Real-time sync every 2.5s{" "}
            {lastUpdated && (
              <span className="font-mono text-stone-400">({lastUpdated})</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={toggleKitchenOpen}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              isAcceptingOrders
                ? "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                : "border-red-300 bg-red-50 text-red-800 hover:bg-red-100"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${isAcceptingOrders ? "bg-emerald-600" : "bg-red-600"}`} />
            {isAcceptingOrders ? "Kitchen OPEN" : "Kitchen PAUSED"}
          </button>

          {/* Counter vs KDS Mode Switch */}
          <div className="flex rounded-xl border border-stone-200 bg-white p-1">
            <button
              onClick={() => setViewMode("COUNTER")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                viewMode === "COUNTER"
                  ? "bg-emerald-900 text-white"
                  : "text-stone-600"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Counter
            </button>
            <button
              onClick={() => setViewMode("KDS")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                viewMode === "KDS"
                  ? "bg-amber-500 text-emerald-950"
                  : "text-stone-600"
              }`}
            >
              <ChefHat className="h-3.5 w-3.5" />
              Kitchen KDS
            </button>
          </div>

          <button
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playKitchenBell();
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              soundEnabled
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-stone-200 bg-white text-stone-600"
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            Bell {soundEnabled ? "ON" : "OFF"}
          </button>
          <button
            onClick={fetchLive}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync
          </button>
        </div>
      </div>

      {/* Live Waiter / Cash / UPI Verification / Low Rating Alerts */}
      {alerts.length > 0 && (
        <div className="rounded-2xl border-2 border-red-400 bg-gradient-to-r from-red-50 to-amber-50 p-4 shadow-md">
          <div className="flex items-center gap-2 text-sm font-extrabold text-red-900">
            <BellRing className="h-5 w-5 animate-bounce text-red-600" />
            Action Required: Table Alerts ({alerts.length})
          </div>
          <div className="mt-3 grid gap-2.5 lg:grid-cols-2">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-white p-3.5 shadow-2xs"
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`mt-0.5 rounded-xl p-2.5 ${
                      alert.type === "CASH_PAYMENT"
                        ? "bg-amber-100 text-amber-700"
                        : alert.type === "UPI_VERIFICATION"
                        ? "bg-emerald-100 text-emerald-700"
                        : alert.type === "LOW_RATING"
                        ? "bg-purple-100 text-purple-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {alert.type === "CASH_PAYMENT" ? (
                      <Banknote className="h-4 w-4" />
                    ) : alert.type === "UPI_VERIFICATION" ? (
                      <QrCode className="h-4 w-4" />
                    ) : alert.type === "LOW_RATING" ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <Bell className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-stone-900">
                      {alert.message}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-500">
                      {new Date(alert.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {alert.orderId &&
                    (alert.type === "CASH_PAYMENT" ||
                      alert.type === "UPI_VERIFICATION") && (
                      <button
                        onClick={() =>
                          updateOrder(alert.orderId!, {
                            paymentStatus: "PAID",
                            paymentMethod:
                              alert.type === "CASH_PAYMENT" ? "CASH" : "UPI",
                          })
                        }
                        className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        {alert.type === "CASH_PAYMENT"
                          ? "Cash Collected"
                          : "Confirm UPI"}
                      </button>
                    )}
                  <button
                    onClick={() => resolveAlert(alert.id)}
                    className="rounded-xl border border-stone-200 px-2.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === "COUNTER" && (
        <>
          {/* Live Flash Deal Broadcaster */}
          <div className="rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 via-orange-50/60 to-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-white">
                  <Flame className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                    Live Table Flash Deal Broadcast
                  </p>
                  <p className="text-[11px] text-stone-600">
                    Push an instant offer banner to every diner&apos;s QR menu
                  </p>
                </div>
              </div>

              <div className="flex flex-1 flex-wrap items-center gap-2 sm:max-w-xl">
                <input
                  type="text"
                  value={flashDealText}
                  onChange={(e) => setFlashDealText(e.target.value)}
                  placeholder="e.g. Happy Hour: Free Gulab Jamun on ₹599+!"
                  className="min-w-[200px] flex-1 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-orange-500"
                />
                <button
                  type="button"
                  disabled={savingDeal}
                  onClick={() => saveFlashDeal(!flashDealActive)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-2xs ${
                    flashDealActive
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-zinc-900 hover:bg-zinc-800"
                  }`}
                >
                  {flashDealActive ? "Deal LIVE (Click to Pause)" : "Launch Deal"}
                </button>
              </div>
            </div>
          </div>

          {/* Business KPI Strip */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:col-span-2">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Today&apos;s Settled Revenue
                  </p>
                  <p className="mt-1 text-3xl font-extrabold text-stone-900">
                    {formatINR(stats.todayRevenue)}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-semibold text-emerald-700">
                    UPI: {formatINR(stats.upiRevenue)}
                  </p>
                  <p className="font-semibold text-amber-700">
                    Cash: {formatINR(stats.cashRevenue)}
                  </p>
                </div>
              </div>

              <div className="mt-3">
                <div className="h-2 w-full overflow-hidden rounded-full bg-amber-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${upiPercent}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-stone-500">
                  {stats.todayRevenue > 0
                    ? `${upiPercent}% UPI · ${100 - upiPercent}% Cash`
                    : "No paid bills yet today"}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-900 to-emerald-950 text-white p-4 shadow-2xs">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Kitchen Queue
              </p>
              <p className="mt-1.5 text-3xl font-extrabold text-white">
                {stats.pendingOrdersCount}
              </p>
              <p className="mt-1 text-xs text-emerald-200">
                {stats.todayOrdersCount} orders today
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
              <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Guest Experience
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 text-3xl font-extrabold text-stone-900">
                {stats.avgRating !== null ? (
                  <>
                    {stats.avgRating}
                    <Star className="h-6 w-6 fill-amber-400 text-amber-400" />
                  </>
                ) : (
                  <span className="text-lg text-stone-400">No ratings yet</span>
                )}
              </p>
              <p className="mt-1 text-xs text-stone-500">
                {stats.ratingsCount} diner reviews collected
              </p>
            </div>
          </div>

          {/* Live Table Floor Map */}
          {floorTables.length > 0 && (
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-600">
                  Live Table Floor Map ({floorTables.length} Tables)
                </h3>
                <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-stone-500">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    Free
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                    Dining
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                    Pay Due
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                    Alert
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6 lg:grid-cols-8">
                {floorTables.map((t) => {
                  const styleMap = {
                    FREE: "border-emerald-200 bg-emerald-50/70 text-emerald-900",
                    OCCUPIED: "border-blue-300 bg-blue-50 text-blue-950",
                    PAYMENT_DUE:
                      "border-amber-400 bg-amber-50 text-amber-950 ring-2 ring-amber-400/20",
                    ALERT:
                      "border-red-400 bg-red-50 text-red-950 ring-2 ring-red-400/30",
                  }[t.floorState];

                  return (
                    <Link
                      key={t.id}
                      href={
                        restaurantSlug
                          ? `/r/${restaurantSlug}/table/${t.code}`
                          : "/dashboard/tables"
                      }
                      target="_blank"
                      className={`rounded-xl border p-2.5 text-center transition hover:scale-[1.02] ${styleMap}`}
                    >
                      <p className="text-xs font-extrabold">{t.name}</p>
                      <p className="mt-0.5 text-[10px] font-semibold opacity-80">
                        {t.floorState === "FREE"
                          ? `${t.seats} seats`
                          : formatINR(t.activeTotal)}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Filter Tabs */}
          <div className="flex items-center gap-2">
            {(
              [
                { key: "ACTIVE", label: "Active & Unpaid" },
                { key: "COMPLETED", label: "Settled & Served" },
                { key: "ALL", label: "All Recent" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  filter === tab.key
                    ? "bg-emerald-900 text-white shadow-xs"
                    : "border border-stone-200 bg-white text-stone-600 hover:bg-stone-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Orders Grid */}
      {loading ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          Loading live orders...
        </div>
      ) : kdsSortedOrders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <p className="text-base font-bold text-stone-700">
            {viewMode === "KDS"
              ? "Kitchen queue is clear!"
              : "No orders in this queue right now"}
          </p>
          <p className="mt-1 text-sm text-stone-500">
            Scan any table QR code and place an order — it appears here
            immediately with a bell chime.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {kdsSortedOrders.map((order) => {
            const minsAgo = getMinutesAgo(order.createdAt);
            return (
              <div
                key={order.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs ${
                  order.paymentStatus === "CASH_REQUESTED"
                    ? "border-amber-400 ring-2 ring-amber-400/25"
                    : order.paymentStatus === "UPI_CLAIMED"
                    ? "border-emerald-400 ring-2 ring-emerald-400/25"
                    : "border-stone-200"
                }`}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2 border-b border-stone-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-extrabold text-white">
                          {order.table.name}
                        </span>
                        <span className="font-mono text-xs font-bold text-stone-500">
                          {order.orderNumber}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2 text-xs text-stone-500">
                        <Clock className="h-3.5 w-3.5" />
                        <span
                          className={
                            minsAgo >= 15 && order.status !== "SERVED"
                              ? "font-bold text-red-600"
                              : ""
                          }
                        >
                          {minsAgo === 0 ? "Just now" : `${minsAgo}m ago`}
                        </span>
                        {order.customerName && (
                          <span>· {order.customerName}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusBadgeClass(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
                      <button
                        onClick={() => printReceipt(order)}
                        className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                        title="Print Thermal Bill"
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Items */}
                  <ul className="mt-3 space-y-2 text-sm">
                    {order.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-block h-2.5 w-2.5 rounded-full ${
                              item.dietType === "NON_VEG"
                                ? "bg-red-600"
                                : item.dietType === "EGG"
                                ? "bg-amber-500"
                                : "bg-emerald-600"
                            }`}
                          />
                          <span className="font-semibold text-stone-800">
                            {item.quantity}x {item.name}
                          </span>
                        </div>
                        {viewMode === "COUNTER" && (
                          <span className="font-mono text-xs text-stone-600">
                            {formatINR(item.price * item.quantity)}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>

                  {order.notes && (
                    <div className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                      Chef Note: {order.notes}
                    </div>
                  )}

                  {/* Totals + Payment Status */}
                  {viewMode === "COUNTER" && (
                    <div className="mt-4 rounded-xl bg-stone-50 p-3">
                      <div className="flex items-center justify-between text-xs text-stone-500">
                        <span>
                          Sub {formatINR(order.subtotal)} + GST{" "}
                          {formatINR(order.gstAmount)}
                        </span>
                        <span className="text-base font-extrabold text-stone-900">
                          {formatINR(order.totalAmount)}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/80 pt-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            order.paymentStatus === "PAID"
                              ? "bg-emerald-100 text-emerald-800"
                              : order.paymentStatus === "CASH_REQUESTED"
                              ? "bg-amber-100 text-amber-900"
                              : order.paymentStatus === "UPI_CLAIMED"
                              ? "bg-blue-100 text-blue-900"
                              : "bg-stone-200 text-stone-700"
                          }`}
                        >
                          <IndianRupee className="h-3 w-3" />
                          {order.paymentStatus === "PAID"
                            ? `PAID (${order.paymentMethod})`
                            : order.paymentStatus === "CASH_REQUESTED"
                            ? "CASH REQUESTED"
                            : order.paymentStatus === "UPI_CLAIMED"
                            ? `UPI CLAIMED${order.upiRef ? ` (${order.upiRef})` : ""}`
                            : "UNPAID"}
                        </span>

                        {order.paymentStatus !== "PAID" && (
                          <div className="flex gap-1.5">
                            <button
                              onClick={() =>
                                updateOrder(order.id, {
                                  paymentStatus: "PAID",
                                  paymentMethod: "CASH",
                                })
                              }
                              className="rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-zinc-800"
                            >
                              Paid Cash
                            </button>
                            <button
                              onClick={() =>
                                updateOrder(order.id, {
                                  paymentStatus: "PAID",
                                  paymentMethod: "UPI",
                                })
                              }
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                            >
                              Paid UPI
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Kitchen Stage Actions */}
                {order.status !== "CANCELLED" && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {order.status === "PENDING" && (
                      <button
                        onClick={() =>
                          updateOrder(order.id, { status: "PREPARING" })
                        }
                        className="flex-1 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
                      >
                        Accept &amp; Cook
                      </button>
                    )}
                    {order.status === "PREPARING" && (
                      <button
                        onClick={() =>
                          updateOrder(order.id, { status: "READY" })
                        }
                        className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        Mark Ready
                      </button>
                    )}
                    {order.status === "READY" && (
                      <button
                        onClick={() =>
                          updateOrder(order.id, { status: "SERVED" })
                        }
                        className="flex-1 rounded-xl bg-zinc-900 py-2.5 text-xs font-bold text-white hover:bg-zinc-800"
                      >
                        <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                        Mark Served
                      </button>
                    )}
                    {order.status === "PENDING" && (
                      <button
                        onClick={() =>
                          updateOrder(order.id, { status: "CANCELLED" })
                        }
                        className="rounded-xl border border-red-200 px-3 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Recent Guest Ratings & Private Feedback */}
      {viewMode === "COUNTER" && recentFeedback.length > 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-500">
            Recent Guest Table Reviews
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recentFeedback.map((fb) => (
              <div
                key={fb.id}
                className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">
                    {fb.table.name} · {fb.orderNumber}
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-extrabold text-amber-600">
                    {fb.rating}{" "}
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  </span>
                </div>
                {fb.feedbackTags && (
                  <p className="mt-1 font-medium text-emerald-700">
                    {fb.feedbackTags.split(",").join(" · ")}
                  </p>
                )}
                {fb.feedbackNote && (
                  <p className="mt-1 text-stone-600">&ldquo;{fb.feedbackNote}&rdquo;</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
