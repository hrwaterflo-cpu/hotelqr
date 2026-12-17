"use client";

import { useEffect, useState } from "react";
import { Download, Star, TrendingUp, UtensilsCrossed } from "lucide-react";
import { formatINR } from "@/lib/format";

interface AnalyticsData {
  summary: {
    totalOrders: number;
    paidOrdersCount: number;
    totalRevenue: number;
    upiRevenue: number;
    cashRevenue: number;
    avgOrderValue: number;
    ratingsCount: number;
    avgRating: number | null;
  };
  topDishes: { name: string; quantity: number; revenue: number }[];
  topTables: { tableName: string; ordersCount: number; revenue: number }[];
  ratingCounts: { stars: number; count: number }[];
  recentOrdersForCsv: {
    orderNumber: string;
    table: string;
    status: string;
    paymentMethod: string;
    paymentStatus: string;
    totalAmount: number;
    rating: string | number;
    createdAt: string;
  }[];
}

export function AnalyticsClient() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/analytics", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  function exportCsv() {
    if (!data) return;
    const header = [
      "OrderNumber",
      "Table",
      "Status",
      "PaymentMethod",
      "PaymentStatus",
      "TotalINR",
      "Rating",
      "CreatedAt",
    ];
    const rows = data.recentOrdersForCsv.map((o) => [
      o.orderNumber,
      o.table,
      o.status,
      o.paymentMethod,
      o.paymentStatus,
      o.totalAmount,
      o.rating,
      new Date(o.createdAt).toISOString(),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `restroqr-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading || !data) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
        Loading sales &amp; insights...
      </div>
    );
  }

  const maxDishQty = Math.max(1, ...data.topDishes.map((d) => d.quantity));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">
            Sales, Top Dishes &amp; Guest Insights
          </h2>
          <p className="text-sm text-stone-500">
            Track your best-selling plates, UPI vs Cash split, and export bills
            for accounting.
          </p>
        </div>

        <button
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-900"
        >
          <Download className="h-4 w-4 text-amber-300" />
          Export Sales CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-900 to-emerald-950 p-5 text-white shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Total Paid Revenue
          </p>
          <p className="mt-2 text-3xl font-extrabold">
            {formatINR(data.summary.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-emerald-200">
            {data.summary.paidOrdersCount} settled bills
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Avg Table Ticket
          </p>
          <p className="mt-2 text-3xl font-extrabold text-stone-900">
            {formatINR(data.summary.avgOrderValue)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Across {data.summary.totalOrders} total orders
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            UPI vs Cash Split
          </p>
          <p className="mt-2 text-lg font-extrabold text-emerald-700">
            UPI: {formatINR(data.summary.upiRevenue)}
          </p>
          <p className="text-sm font-bold text-amber-700">
            Cash: {formatINR(data.summary.cashRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
            Guest Rating
          </p>
          <p className="mt-2 flex items-center gap-1.5 text-3xl font-extrabold text-stone-900">
            {data.summary.avgRating ?? "—"}
            <Star className="h-6 w-6 fill-amber-400 text-amber-500" />
          </p>
          <p className="mt-1 text-xs text-stone-600">
            {data.summary.ratingsCount} verified table reviews
          </p>
        </div>
      </div>

      {/* Top Dishes & Table Performance */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
            <UtensilsCrossed className="h-4 w-4 text-emerald-700" />
            <h3 className="text-sm font-extrabold text-stone-900">
              Top Selling Plates
            </h3>
          </div>
          {data.topDishes.length === 0 ? (
            <p className="py-8 text-center text-xs text-stone-500">
              No dish sales recorded yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.topDishes.map((d) => (
                <div key={d.name}>
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-stone-800">{d.name}</span>
                    <span className="text-emerald-800">
                      {d.quantity} sold · {formatINR(d.revenue)}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-stone-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-amber-500"
                      style={{ width: `${(d.quantity / maxDishQty) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
              <TrendingUp className="h-4 w-4 text-amber-600" />
              <h3 className="text-sm font-extrabold text-stone-900">
                Busiest Tables
              </h3>
            </div>
            {data.topTables.length === 0 ? (
              <p className="py-6 text-center text-xs text-stone-500">
                No table orders yet.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-stone-100 text-xs">
                {data.topTables.map((t) => (
                  <div
                    key={t.tableName}
                    className="flex items-center justify-between py-2.5"
                  >
                    <span className="font-bold text-stone-900">
                      {t.tableName}
                    </span>
                    <span className="text-stone-500">
                      {t.ordersCount} orders
                    </span>
                    <span className="font-mono font-bold text-emerald-800">
                      {formatINR(t.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <h3 className="text-sm font-extrabold text-stone-900">
              Rating Breakdown
            </h3>
            <div className="mt-3 space-y-2 text-xs">
              {data.ratingCounts.map((r) => (
                <div key={r.stars} className="flex items-center gap-3">
                  <span className="w-10 font-bold text-stone-700">
                    {r.stars} ★
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{
                        width: `${
                          data.summary.ratingsCount > 0
                            ? (r.count / data.summary.ratingsCount) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <span className="w-6 text-right font-mono text-stone-500">
                    {r.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
