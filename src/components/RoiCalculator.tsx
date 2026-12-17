"use client";

import { useState } from "react";
import { IndianRupee, TrendingUp } from "lucide-react";
import { formatINR } from "@/lib/format";

export function RoiCalculator() {
  const [monthlyOrders, setMonthlyOrders] = useState(900);
  const [avgTicket, setAvgTicket] = useState(450);

  const monthlyGmv = monthlyOrders * avgTicket;
  const gatewayFeeSaved = Math.round(monthlyGmv * 0.02); // ~2% online PG fee saved via direct UPI/Cash
  const aggregatorSaved = Math.round(monthlyGmv * 0.18); // ~18% commission avoided on direct dine-in/repeat

  return (
    <div className="rounded-3xl border border-stone-800 bg-emerald-900/60/90 p-6 text-white shadow-2xl sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-800/80 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400">
            <TrendingUp className="h-3.5 w-3.5" />
            Business ROI Calculator
          </span>
          <h3 className="mt-2 text-xl font-bold text-white">
            0% Commission. 100% Direct Money to Your Bank.
          </h3>
        </div>
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            Payment Gateway Fees
          </p>
          <p className="text-2xl font-extrabold text-emerald-400">₹0 / order</p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="space-y-5">
          <div>
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-zinc-300">Monthly Table Orders</span>
              <span className="font-mono font-bold text-amber-400">
                {monthlyOrders} orders
              </span>
            </div>
            <input
              type="range"
              min={150}
              max={3000}
              step={50}
              value={monthlyOrders}
              onChange={(e) => setMonthlyOrders(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-zinc-800 accent-amber-500"
            />
          </div>

          <div>
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-zinc-300">Average Table Bill</span>
              <span className="font-mono font-bold text-amber-400">
                {formatINR(avgTicket)}
              </span>
            </div>
            <input
              type="range"
              min={150}
              max={2000}
              step={50}
              value={avgTicket}
              onChange={(e) => setAvgTicket(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-zinc-800 accent-amber-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-emerald-800/80 bg-emerald-950/80 p-4">
            <p className="text-xs text-zinc-400">Monthly Direct Volume</p>
            <p className="mt-1.5 flex items-center text-xl font-extrabold text-white">
              {formatINR(monthlyGmv)}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              Direct to your UPI ID / QR / Cash
            </p>
          </div>

          <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4">
            <p className="text-xs text-orange-200">2% PG Fee Saved / mo</p>
            <p className="mt-1.5 flex items-center text-xl font-extrabold text-amber-400">
              <IndianRupee className="h-4 w-4" />
              {gatewayFeeSaved.toLocaleString("en-IN")}
            </p>
            <p className="mt-1 text-[11px] text-orange-200/70">
              Vs standard online gateways
            </p>
          </div>

          <div className="col-span-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-emerald-200">
                  Estimated Margin Retained vs Aggregator Apps
                </p>
                <p className="text-[11px] text-emerald-300/80">
                  Every direct QR diner saves 15–20% commission
                </p>
              </div>
              <p className="text-2xl font-extrabold text-emerald-400">
                {formatINR(aggregatorSaved)}/mo
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
