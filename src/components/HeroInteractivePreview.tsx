"use client";

import { useState } from "react";
import {
  Banknote,
  BellRing,
  CheckCircle2,
  ChefHat,
  QrCode,
  Smartphone,
} from "lucide-react";

export function HeroInteractivePreview() {
  const [simStep, setSimStep] = useState<"ORDERED" | "CASH" | "UPI">("CASH");

  return (
    <div className="relative rounded-3xl border border-emerald-800/80 bg-emerald-900/60/90 p-5 shadow-2xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-emerald-800/80 pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          <span className="ml-2 text-xs font-semibold text-zinc-400">
            Live Dual-Screen Workflow Simulator
          </span>
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setSimStep("ORDERED")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              simStep === "ORDERED"
                ? "bg-emerald-800 text-white"
                : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            1. QR Order
          </button>
          <button
            type="button"
            onClick={() => setSimStep("UPI")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              simStep === "UPI"
                ? "bg-emerald-600 text-white"
                : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            2. Direct UPI
          </button>
          <button
            type="button"
            onClick={() => setSimStep("CASH")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              simStep === "CASH"
                ? "bg-amber-600 text-white"
                : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            3. Cash Alert
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-12">
        {/* Customer Phone Mockup */}
        <div className="rounded-2xl border border-emerald-700/80 bg-white p-4 text-stone-900 sm:col-span-5">
          <div className="flex items-center justify-between border-b border-stone-100 pb-2">
            <div className="flex items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5 text-emerald-700" />
              <span className="text-xs font-extrabold">Spice Garden</span>
            </div>
            <span className="rounded bg-emerald-800 px-2 py-0.5 text-[10px] font-bold text-white">
              Table 4
            </span>
          </div>

          <div className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <span>1x Paneer Tikka</span>
              <span className="font-mono font-bold">₹260</span>
            </div>
            <div className="flex justify-between">
              <span>2x Garlic Naan</span>
              <span className="font-mono font-bold">₹150</span>
            </div>
            <div className="flex justify-between border-t border-stone-100 pt-1.5 font-extrabold">
              <span>Total (incl. GST)</span>
              <span>₹431</span>
            </div>
          </div>

          {simStep === "ORDERED" && (
            <div className="mt-3 rounded-xl bg-blue-50 p-2.5 text-[11px] font-semibold text-blue-800">
              <ChefHat className="mb-1 h-4 w-4" />
              Order sent to kitchen! Live status: Preparing...
            </div>
          )}

          {simStep === "UPI" && (
            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-center">
              <QrCode className="mx-auto h-10 w-10 text-stone-800" />
              <p className="mt-1 text-[10px] font-bold text-emerald-900">
                spicegarden@okaxis · ₹431
              </p>
              <p className="text-[10px] text-emerald-700">
                Or Hotel&apos;s Uploaded QR Photo
              </p>
            </div>
          )}

          {simStep === "CASH" && (
            <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-[11px] font-semibold text-amber-900">
              <Banknote className="mb-1 h-4 w-4 text-amber-700" />
              Customer tapped &ldquo;Pay with Cash&rdquo; — Waiter on the way!
            </div>
          )}
        </div>

        {/* Hotel Owner Dashboard Mockup */}
        <div className="rounded-2xl border border-emerald-700/80 bg-emerald-950 p-4 text-white sm:col-span-7">
          <div className="flex items-center justify-between border-b border-emerald-800/80 pb-2">
            <span className="text-xs font-bold text-zinc-200">
              Hotel Owner Live Counter
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Live Sync
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            {simStep === "CASH" && (
              <div className="rounded-xl border border-amber-500/50 bg-amber-500/15 p-3">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <BellRing className="h-4 w-4 animate-bounce" />
                  CASH ALERT — TABLE 4
                </div>
                <p className="mt-1 text-[11px] text-amber-100">
                  Table 4 wants to pay ₹431 by Cash. Send waiter to collect.
                </p>
              </div>
            )}

            {simStep === "UPI" && (
              <div className="rounded-xl border border-emerald-500/50 bg-emerald-500/15 p-3">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  UPI VERIFICATION — TABLE 4
                </div>
                <p className="mt-1 text-[11px] text-emerald-100">
                  Customer paid ₹431 directly to your UPI. Tap to confirm!
                </p>
              </div>
            )}

            <div className="rounded-xl border border-emerald-800/80 bg-emerald-900/60 p-3">
              <div className="flex items-center justify-between">
                <span className="rounded bg-emerald-800 px-2 py-0.5 text-[10px] font-bold">
                  Table 4 · #ORD-1048
                </span>
                <span className="text-[11px] font-semibold text-blue-400">
                  PREPARING
                </span>
              </div>
              <p className="mt-2 text-xs text-zinc-300">
                1x Paneer Tikka Angara, 2x Butter Garlic Naan
              </p>
              <div className="mt-2 flex items-center justify-between border-t border-emerald-800/80 pt-2 text-xs">
                <span className="font-bold text-white">₹431</span>
                <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-300">
                  Mark Ready &rarr;
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
