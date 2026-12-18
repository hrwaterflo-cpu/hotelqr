"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  Gift,
  Phone,
  Search,
  Ticket,
  Users,
} from "lucide-react";

interface RewardRow {
  id: string;
  orderId: string;
  customerPhone: string;
  customerName: string;
  rewardTitle: string;
  couponCode: string;
  discountValue: number;
  isRedeemed: boolean;
  redeemedAt: string | null;
  createdAt: string;
}

export function CustomersCrmClient() {
  const [rewards, setRewards] = useState<RewardRow[]>([]);
  const [stats, setStats] = useState({
    totalLeads: 0,
    totalSpins: 0,
    activeCoupons: 0,
    redeemedCoupons: 0,
  });
  const [loading, setLoading] = useState(true);
  const [couponInput, setCouponInput] = useState("");
  const [redeemMsg, setRedeemMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [search, setSearch] = useState("");

  const fetchCustomers = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard/customers", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setRewards(data.rewards || []);
      if (data.stats) setStats(data.stats);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  async function handleVerifyCoupon(e: React.FormEvent) {
    e.preventDefault();
    setRedeemMsg(null);
    const res = await fetch("/api/dashboard/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ couponCode: couponInput }),
    });
    const data = await res.json();
    if (!res.ok) {
      setRedeemMsg({
        type: "err",
        text: data.error || "Invalid coupon code.",
      });
      return;
    }
    setRedeemMsg({
      type: "ok",
      text: `Redeemed "${data.reward.couponCode}" — ${data.reward.rewardTitle} for ${data.reward.customerName}!`,
    });
    setCouponInput("");
    await fetchCustomers();
  }

  async function redeemRow(id: string) {
    await fetch(`/api/dashboard/customers/${id}`, { method: "PATCH" });
    await fetchCustomers();
  }

  function exportGuestsCsv() {
    const header = [
      "CustomerName",
      "WhatsAppPhone",
      "RewardTitle",
      "CouponCode",
      "Status",
      "WonAt",
    ];
    const rows = rewards.map((r) => [
      r.customerName,
      r.customerPhone,
      r.rewardTitle,
      r.couponCode,
      r.isRedeemed ? "Redeemed" : "Active",
      new Date(r.createdAt).toISOString(),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `restroqr-guests-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filtered = rewards.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.customerName.toLowerCase().includes(q) ||
      r.customerPhone.toLowerCase().includes(q) ||
      r.couponCode.toLowerCase().includes(q) ||
      r.rewardTitle.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">
            Guest Loyalty CRM &amp; Spin Coupons
          </h2>
          <p className="text-sm text-stone-500">
            Every diner who spins the post-payment reward wheel leaves their
            WhatsApp number — your own zero-commission customer database!
          </p>
        </div>

        <button
          onClick={exportGuestsCsv}
          disabled={rewards.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-50"
        >
          <Download className="h-4 w-4 text-amber-300" />
          Export WhatsApp List (CSV)
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-900 to-emerald-950 p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Captured Guest Phones
          </p>
          <p className="mt-2 flex items-center gap-2 text-3xl font-extrabold">
            <Users className="h-6 w-6 text-amber-400" />
            {stats.totalLeads}
          </p>
          <p className="mt-1 text-xs text-emerald-200">
            Direct repeat marketing list
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Active Unredeemed Coupons
          </p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">
            {stats.activeCoupons}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Waiting for guest&apos;s next visit
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
            Repeat Visits Redeemed
          </p>
          <p className="mt-2 text-3xl font-extrabold text-amber-700">
            {stats.redeemedCoupons}
          </p>
          <p className="mt-1 text-xs text-stone-600">
            Out of {stats.totalSpins} total spins
          </p>
        </div>
      </div>

      {/* Instant Coupon Verifier */}
      <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-2xs">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
          <Ticket className="h-4 w-4 text-emerald-700" />
          Verify &amp; Redeem Guest Coupon at Counter
        </h3>
        <form
          onSubmit={handleVerifyCoupon}
          className="mt-3 flex flex-wrap gap-2"
        >
          <input
            type="text"
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            placeholder="Enter coupon code (e.g. ROYAL-4K8P)"
            className="min-w-[220px] flex-1 rounded-xl border border-stone-300 px-3.5 py-2 font-mono text-sm uppercase outline-none focus:border-emerald-700"
          />
          <button
            type="submit"
            className="rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
          >
            Redeem Coupon
          </button>
        </form>
        {redeemMsg && (
          <p
            className={`mt-2.5 text-xs font-bold ${
              redeemMsg.type === "ok" ? "text-emerald-700" : "text-red-600"
            }`}
          >
            {redeemMsg.text}
          </p>
        )}
      </div>

      {/* Guests & Coupons Table */}
      <div className="rounded-2xl border border-stone-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <Gift className="h-4 w-4 text-amber-600" />
            <h3 className="text-sm font-extrabold text-stone-900">
              Spin &amp; Win Guest Directory ({filtered.length})
            </h3>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search phone, name, code..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50 py-1.5 pl-9 pr-3 text-xs outline-none focus:border-emerald-700"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-stone-500">
            Loading guest CRM...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-stone-500">
            No spins yet! Once a guest pays a bill and spins the reward wheel,
            their WhatsApp number &amp; coupon code appear here.
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {filtered.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-stone-900">
                      {r.customerName}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 font-mono font-semibold text-stone-700">
                      <Phone className="h-3 w-3 text-emerald-700" />
                      {r.customerPhone}
                    </span>
                  </div>
                  <p className="mt-1 text-stone-500">
                    Won:{" "}
                    <strong className="text-amber-700">{r.rewardTitle}</strong>{" "}
                    · Code:{" "}
                    <span className="font-mono font-bold text-stone-800">
                      {r.couponCode}
                    </span>
                  </p>
                </div>

                <div>
                  {r.isRedeemed ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 font-bold text-stone-600">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Redeemed
                    </span>
                  ) : (
                    <button
                      onClick={() => redeemRow(r.id)}
                      className="rounded-xl bg-emerald-800 px-3 py-1.5 font-bold text-white hover:bg-emerald-900"
                    >
                      Mark Redeemed
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
