"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Banknote,
  Bell,
  BellRing,
  CheckCircle2,
  Clock,
  IndianRupee,
  Printer,
  QrCode,
  RefreshCw,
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

interface DashboardStats {
  todayOrdersCount: number;
  todayRevenue: number;
  upiRevenue: number;
  cashRevenue: number;
  pendingOrdersCount: number;
  openAlertsCount: number;
}

export function LiveOrdersBoard() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    todayOrdersCount: 0,
    todayRevenue: 0,
    upiRevenue: 0,
    cashRevenue: 0,
    pendingOrdersCount: 0,
    openAlertsCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ACTIVE" | "COMPLETED" | "ALL">("ACTIVE");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");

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
  }, [soundEnabled]);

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
      {/* Top Status & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-stone-500">
          <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
          Auto-syncing every 2.5s{" "}
          {lastUpdated && <span className="font-mono">({lastUpdated})</span>}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playKitchenBell();
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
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
            Bell Sound {soundEnabled ? "ON" : "OFF"}
          </button>
          <button
            onClick={fetchLive}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Live Waiter / Cash / UPI Verification Alerts */}
      {alerts.length > 0 && (
        <div className="rounded-2xl border-2 border-red-300 bg-red-50/90 p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold text-red-900">
            <BellRing className="h-5 w-5 animate-bounce text-red-600" />
            Urgent Table Alerts ({alerts.length})
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-white p-3.5 shadow-2xs"
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`mt-0.5 rounded-lg p-2 ${
                      alert.type === "CASH_PAYMENT"
                        ? "bg-amber-100 text-amber-700"
                        : alert.type === "UPI_VERIFICATION"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {alert.type === "CASH_PAYMENT" ? (
                      <Banknote className="h-4 w-4" />
                    ) : alert.type === "UPI_VERIFICATION" ? (
                      <QrCode className="h-4 w-4" />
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
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        {alert.type === "CASH_PAYMENT"
                          ? "Cash Collected"
                          : "Confirm UPI"}
                      </button>
                    )}
                  <button
                    onClick={() => resolveAlert(alert.id)}
                    className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Today's KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Today&apos;s Paid Revenue
          </p>
          <p className="mt-1.5 text-2xl font-bold text-stone-900">
            {formatINR(stats.todayRevenue)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            UPI: {formatINR(stats.upiRevenue)} · Cash:{" "}
            {formatINR(stats.cashRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Kitchen Queue
          </p>
          <p className="mt-1.5 text-2xl font-bold text-orange-600">
            {stats.pendingOrdersCount}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Pending or preparing right now
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Today&apos;s Orders
          </p>
          <p className="mt-1.5 text-2xl font-bold text-stone-900">
            {stats.todayOrdersCount}
          </p>
          <p className="mt-1 text-xs text-stone-500">Total dine-in orders today</p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Quick Setup
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Link
              href="/dashboard/tables"
              className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-800 hover:bg-stone-200"
            >
              Print Table QRs
            </Link>
            <Link
              href="/dashboard/settings"
              className="rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-100"
            >
              UPI / QR Setup
            </Link>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        {(
          [
            { key: "ACTIVE", label: "Active & Unpaid" },
            { key: "COMPLETED", label: "Completed & Paid" },
            { key: "ALL", label: "All Recent" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              filter === tab.key
                ? "bg-stone-900 text-white"
                : "border border-stone-200 bg-white text-stone-600 hover:bg-stone-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders Grid */}
      {loading ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          Loading live orders...
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-stone-700">
            No orders in this view yet
          </p>
          <p className="mt-1 text-sm text-stone-500">
            When a customer scans a table QR code and places an order, it will
            appear here immediately with a bell alert.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleOrders.map((order) => (
            <div
              key={order.id}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs ${
                order.paymentStatus === "CASH_REQUESTED"
                  ? "border-amber-400 ring-2 ring-amber-400/20"
                  : order.paymentStatus === "UPI_CLAIMED"
                  ? "border-emerald-400 ring-2 ring-emerald-400/20"
                  : "border-stone-200"
              }`}
            >
              <div>
                {/* Card Header */}
                <div className="flex items-start justify-between gap-2 border-b border-stone-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-stone-900 px-2.5 py-1 text-xs font-bold text-white">
                        {order.table.name}
                      </span>
                      <span className="font-mono text-xs font-semibold text-stone-500">
                        {order.orderNumber}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-stone-500">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(order.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      {order.customerName && (
                        <span>· Guest: {order.customerName}</span>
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
                      className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                      title="Print Bill"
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
                        <span className="font-medium text-stone-800">
                          {item.quantity}x {item.name}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-stone-600">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                {order.notes && (
                  <div className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                    Note: {order.notes}
                  </div>
                )}

                {/* Totals + Payment Status */}
                <div className="mt-4 rounded-xl bg-stone-50 p-3">
                  <div className="flex items-center justify-between text-xs text-stone-500">
                    <span>
                      Subtotal {formatINR(order.subtotal)} + GST{" "}
                      {formatINR(order.gstAmount)}
                    </span>
                    <span className="text-base font-bold text-stone-900">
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
                        ? "CASH REQUESTED — SEND WAITER"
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
                          className="rounded-lg bg-stone-900 px-2 py-1 text-[11px] font-semibold text-white hover:bg-stone-800"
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
                          className="rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          Paid UPI
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Kitchen Stage Actions */}
              {order.status !== "CANCELLED" && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {order.status === "PENDING" && (
                    <button
                      onClick={() =>
                        updateOrder(order.id, { status: "PREPARING" })
                      }
                      className="flex-1 rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      Accept &amp; Prepare
                    </button>
                  )}
                  {order.status === "PREPARING" && (
                    <button
                      onClick={() => updateOrder(order.id, { status: "READY" })}
                      className="flex-1 rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Mark Ready
                    </button>
                  )}
                  {order.status === "READY" && (
                    <button
                      onClick={() =>
                        updateOrder(order.id, { status: "SERVED" })
                      }
                      className="flex-1 rounded-xl bg-stone-900 py-2 text-xs font-semibold text-white hover:bg-stone-800"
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
                      className="rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
