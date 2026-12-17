"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  CheckCircle2,
  ChefHat,
  Clock,
  Lock,
  LogOut,
  Volume2,
  VolumeX,
} from "lucide-react";
import { FullscreenButton } from "./FullscreenButton";
import { playKitchenBell } from "@/lib/sound";

interface KdsOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  notes: string;
  status: string;
  createdAt: string;
  table: { name: string; code: string };
  items: { id: string; name: string; quantity: number; dietType: string }[];
}

interface KdsAlert {
  id: string;
  type: string;
  message: string;
  createdAt: string;
}

export function KdsStaffClient({ slug }: { slug: string }) {
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(true);
  const [pin, setPin] = useState("");
  const [loginError, setLoginError] = useState("");

  const [restaurantName, setRestaurantName] = useState("");
  const [orders, setOrders] = useState<KdsOrder[]>([]);
  const [alerts, setAlerts] = useState<KdsAlert[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [nowMs, setNowMs] = useState<number>(0);

  const knownOrderIdsRef = useRef<Set<string> | null>(null);
  const knownAlertIdsRef = useRef<Set<string> | null>(null);

  const fetchKds = useCallback(async () => {
    const res = await fetch("/api/kds/live", { cache: "no-store" });
    if (res.status === 401) {
      setUnlocked(false);
      setChecking(false);
      return;
    }
    if (!res.ok) return;
    const data = await res.json();
    setUnlocked(true);
    setChecking(false);
    setRestaurantName(data.restaurant?.name || slug);

    const incomingOrders: KdsOrder[] = data.orders || [];
    const incomingAlerts: KdsAlert[] = data.alerts || [];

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

    setNowMs(Date.now());
    setOrders(incomingOrders);
    setAlerts(incomingAlerts);
  }, [slug, soundEnabled]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchKds();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchKds]);

  useEffect(() => {
    if (!unlocked) return;
    const timer = setInterval(fetchKds, 2500);
    return () => clearInterval(timer);
  }, [unlocked, fetchKds]);

  async function handlePinLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    const res = await fetch("/api/kds/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, pin }),
    });
    const data = await res.json();
    if (!res.ok) {
      setLoginError(data.error || "Invalid PIN");
      return;
    }
    setPin("");
    await fetchKds();
  }

  async function advanceOrder(orderId: string, status: string) {
    await fetch(`/api/kds/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await fetchKds();
  }

  async function dismissAlert(alertId: string) {
    await fetch(`/api/kds/alerts/${alertId}`, { method: "PATCH" });
    await fetchKds();
  }

  async function handleLock() {
    await fetch("/api/kds/logout", { method: "POST" });
    setUnlocked(false);
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-emerald-950 text-sm text-emerald-200">
        Loading Kitchen Screen...
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-emerald-950 p-4">
        <div className="w-full max-w-sm rounded-3xl border border-emerald-800 bg-emerald-900/50 p-7 text-white shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-emerald-950">
              <ChefHat className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold">Kitchen &amp; Staff KDS</h1>
              <p className="font-mono text-xs text-amber-300">{slug}</p>
            </div>
          </div>

          <p className="mt-4 text-xs text-emerald-200">
            Enter your 4-digit Kitchen PIN to view orders &amp; table calls.
            Revenue &amp; UPI settings stay hidden.
          </p>

          {loginError && (
            <div className="mt-3 rounded-xl bg-red-500/20 px-3 py-2 text-xs font-semibold text-red-200">
              {loginError}
            </div>
          )}

          <form onSubmit={handlePinLogin} className="mt-4 space-y-3">
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-400" />
              <input
                type="password"
                inputMode="numeric"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter Kitchen PIN (demo: 1234)"
                className="w-full rounded-xl border border-emerald-700 bg-emerald-950 py-3 pl-10 pr-3 font-mono text-sm text-white outline-none focus:border-amber-400"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-amber-500 py-3 text-sm font-extrabold text-emerald-950 hover:bg-amber-400"
            >
              Unlock Kitchen Display
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-emerald-950 text-white">
      <header className="sticky top-0 z-20 border-b border-emerald-800 bg-emerald-950/95 px-4 py-3.5 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-emerald-950">
              <ChefHat className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-white">
                {restaurantName} — Kitchen Display
              </h1>
              <p className="text-xs text-emerald-300">
                Staff-only screen (Orders &amp; Waiter Alerts)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <FullscreenButton className="!border-emerald-700 !bg-emerald-900 !text-emerald-100 hover:!bg-emerald-800" />
            <button
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playKitchenBell();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 bg-emerald-900 px-3 py-2 text-xs font-bold text-emerald-100"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              Bell {soundEnabled ? "ON" : "OFF"}
            </button>
            <button
              onClick={handleLock}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 bg-emerald-900 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Lock
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
        {alerts.length > 0 && (
          <div className="rounded-2xl border border-amber-400/50 bg-amber-500/15 p-4">
            <p className="flex items-center gap-2 text-sm font-extrabold text-amber-300">
              <Bell className="h-4 w-4 animate-bounce" />
              Table Service Alerts ({alerts.length})
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {alerts.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-emerald-800 bg-emerald-900/70 p-3 text-xs"
                >
                  <span className="font-semibold text-white">{a.message}</span>
                  <button
                    onClick={() => dismissAlert(a.id)}
                    className="shrink-0 rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-emerald-950"
                  >
                    Done
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {orders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-emerald-800 bg-emerald-900/30 p-14 text-center">
            <p className="text-lg font-bold text-emerald-200">
              Kitchen Queue Clear!
            </p>
            <p className="mt-1 text-xs text-emerald-400">
              New table orders appear here automatically with a bell alert.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {orders.map((order) => {
              const mins = Math.max(
                0,
                Math.floor(
                  ((nowMs || new Date(order.createdAt).getTime()) - new Date(order.createdAt).getTime()) / 60000
                )
              );
              return (
                <div
                  key={order.id}
                  className="flex flex-col justify-between rounded-2xl border border-emerald-800 bg-emerald-900/40 p-5"
                >
                  <div>
                    <div className="flex items-center justify-between border-b border-emerald-800 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-extrabold text-emerald-950">
                          {order.table.name}
                        </span>
                        <span className="font-mono text-xs text-emerald-300">
                          {order.orderNumber}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold ${
                          mins >= 15 ? "text-red-400" : "text-emerald-300"
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {mins === 0 ? "Just now" : `${mins}m`}
                      </span>
                    </div>

                    <ul className="mt-3 space-y-2 text-sm">
                      {order.items.map((it) => (
                        <li key={it.id} className="flex items-center gap-2">
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              it.dietType === "NON_VEG"
                                ? "bg-red-500"
                                : "bg-emerald-400"
                            }`}
                          />
                          <span className="font-bold text-white">
                            {it.quantity}x {it.name}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.notes && (
                      <div className="mt-3 rounded-xl bg-amber-500/20 px-3 py-2 text-xs font-semibold text-amber-200">
                        Note: {order.notes}
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    {order.status === "PENDING" && (
                      <button
                        onClick={() => advanceOrder(order.id, "PREPARING")}
                        className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-500"
                      >
                        Start Cooking
                      </button>
                    )}
                    {order.status === "PREPARING" && (
                      <button
                        onClick={() => advanceOrder(order.id, "READY")}
                        className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-extrabold text-emerald-950 hover:bg-emerald-400"
                      >
                        Mark Ready
                      </button>
                    )}
                    {order.status === "READY" && (
                      <button
                        onClick={() => advanceOrder(order.id, "SERVED")}
                        className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-extrabold text-emerald-950 hover:bg-amber-400"
                      >
                        <CheckCircle2 className="mr-1 inline h-4 w-4" />
                        Mark Served
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
