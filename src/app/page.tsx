import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Building2,
  Check,
  ChefHat,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Zap,
} from "lucide-react";
import { ensureSeeded } from "@/lib/seed";
import { HeroInteractivePreview } from "@/components/HeroInteractivePreview";
import { RoiCalculator } from "@/components/RoiCalculator";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureSeeded();

  return (
    <div className="min-h-screen bg-emerald-950 text-zinc-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-emerald-800/80 bg-emerald-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-lg shadow-orange-600/25">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-white">
                  RestroQR
                </span>
                <span className="rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  Enterprise SaaS
                </span>
              </div>
              <p className="hidden text-[11px] text-zinc-400 sm:block">
                Multi-Hotel QR Ordering &amp; Direct Settlement Platform
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm font-medium text-zinc-400 md:flex">
            <a href="#workflow" className="hover:text-white">
              How It Works
            </a>
            <a href="#roi" className="hover:text-white">
              ROI Calculator
            </a>
            <a href="#pricing" className="hover:text-white">
              SaaS Pricing
            </a>
            <a href="#demo" className="hover:text-white">
              Live Sandbox
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/r/spice-garden/table/T1"
              className="hidden rounded-xl border border-emerald-800/80 bg-emerald-900/60 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-800 sm:inline-flex"
            >
              Try Customer QR
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-orange-600/20 transition hover:brightness-110 sm:text-sm"
            >
              <Lock className="h-3.5 w-3.5" />
              Partner / Admin Login
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-emerald-800/80">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-emerald-500/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                Built to Sell to 100+ Hotels &amp; Restaurants
              </div>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:leading-[1.1]">
                Your Own Hotel QR SaaS.
                <span className="mt-1 block bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500 bg-clip-text text-transparent">
                  Zero Commission. Direct UPI &amp; Cash.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-400">
                Charge hotels a monthly or yearly subscription, issue them a{" "}
                <strong className="text-zinc-200">
                  dedicated User ID &amp; Password
                </strong>
                , and give every client their own isolated restaurant dashboard,
                print-ready table QRs, direct UPI ID / QR Photo checkout, and
                instant Cash Waiter alerts.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-zinc-950 shadow-lg transition hover:bg-zinc-200"
                >
                  Open SaaS Console
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/r/spice-garden/table/T1"
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-700 bg-emerald-900/60 px-5 py-3 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-800"
                >
                  <Smartphone className="h-4 w-4 text-amber-400" />
                  Live Customer QR Demo
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-emerald-800/90 pt-6 text-xs">
                <div>
                  <p className="text-lg font-extrabold text-white">100%</p>
                  <p className="text-zinc-400">Per-Hotel Isolation</p>
                </div>
                <div>
                  <p className="text-lg font-extrabold text-emerald-400">0%</p>
                  <p className="text-zinc-400">Gateway Fee on UPI</p>
                </div>
                <div>
                  <p className="text-lg font-extrabold text-amber-400">2.5s</p>
                  <p className="text-zinc-400">Live Kitchen Sync</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroInteractivePreview />
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Business Model */}
      <section id="workflow" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
            SaaS Operating Model
          </span>
          <h2 className="mt-2 text-3xl font-extrabold text-white">
            How Your Software Business Works
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="rounded-3xl border border-emerald-800/80 bg-emerald-900/60 p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/15 text-amber-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <p className="mt-4 font-mono text-xs font-bold text-amber-400">
              STEP 01 — YOU ONBOARD HOTEL
            </p>
            <h3 className="mt-1 text-lg font-bold text-white">
              Collect Subscription &amp; Issue ID
            </h3>
            <p className="mt-2 text-sm text-zinc-400">
              Hotel pays you directly. From your Super Admin panel, create their
              account in 10 seconds and share their User ID &amp; Password on
              WhatsApp.
            </p>
          </div>

          <div className="rounded-3xl border border-emerald-800/80 bg-emerald-900/60 p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              <QrCode className="h-5 w-5" />
            </div>
            <p className="mt-4 font-mono text-xs font-bold text-emerald-400">
              STEP 02 — HOTEL CUSTOMIZES
            </p>
            <h3 className="mt-1 text-lg font-bold text-white">
              Menu, UPI ID / QR Photo &amp; Tables
            </h3>
            <p className="mt-2 text-sm text-zinc-400">
              Owner logs in, sets their menu &amp; GST, enters their UPI ID or
              uploads their GPay/PhonePe QR image, and prints QR cards for every
              table.
            </p>
          </div>

          <div className="rounded-3xl border border-emerald-800/80 bg-emerald-900/60 p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
              <BellRing className="h-5 w-5" />
            </div>
            <p className="mt-4 font-mono text-xs font-bold text-amber-400">
              STEP 03 — LIVE TABLE ORDERS
            </p>
            <h3 className="mt-1 text-lg font-bold text-white">
              Scan, Order, UPI or Cash Waiter
            </h3>
            <p className="mt-2 text-sm text-zinc-400">
              Guests scan table QR, order without downloading any app, pay
              directly via UPI or tap &ldquo;Cash&rdquo; to summon a waiter with
              a bell alert on the dashboard.
            </p>
          </div>
        </div>
      </section>

      {/* 4 Signature Innovations */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="rounded-3xl border border-amber-400/25 bg-gradient-to-br from-emerald-900/50 to-emerald-950 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-800 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                Built To Stand Out
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-white">
                4 Signature Features Hotels Won&apos;t Find Anywhere Else
              </h2>
            </div>
            <Link
              href="/r/spice-garden/table/T1"
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-emerald-950 hover:bg-amber-300"
            >
              Experience Live Demo &rarr;
            </Link>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-emerald-800 bg-emerald-950/80 p-4">
              <p className="text-sm font-extrabold text-amber-300">
                1. Multiplayer Table Cart
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/80">
                4 friends scan the same table QR from 4 phones and add dishes to one shared live cart — synced every 2.5s!
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-800 bg-emerald-950/80 p-4">
              <p className="text-sm font-extrabold text-amber-300">
                2. Chef&apos;s Live Stories
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/80">
                Instagram-style gold story circles at the top of the menu spotlighting real dish photos with 1-tap add.
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-800 bg-emerald-950/80 p-4">
              <p className="text-sm font-extrabold text-amber-300">
                3. Budget &amp; Mood Combos
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/80">
                Diners pick people, budget (₹500–₹2000) &amp; spice mood and get 1-tap curated combos from live dishes.
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-800 bg-emerald-950/80 p-4">
              <p className="text-sm font-extrabold text-amber-300">
                4. Spin &amp; Win Guest CRM
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/80">
                After paying, guests spin a gold reward wheel with their WhatsApp number — building the hotel&apos;s own CRM!
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ROI Calculator */}
      <section id="roi" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <RoiCalculator />
      </section>

      {/* Business Pricing Plans (For pitching to Hotel Owners) */}
      <section
        id="pricing"
        className="border-t border-emerald-800/80 bg-emerald-900/40 py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
              Ready-to-Sell B2B Plans
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-white">
              Suggested Plans You Can Sell to Hotels
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Zero per-order cut — keep 100% of your SaaS subscription revenue.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {[
              {
                name: "STARTER",
                price: "₹999",
                period: "/ month",
                desc: "Ideal for cafes, dhabas & fast-food joints",
                features: [
                  "Up to 15 Tables with Print QR Cards",
                  "Custom Menu + Out-of-Stock Toggle",
                  "Direct UPI ID + Own QR Upload",
                  "Cash Payment Waiter Alerts",
                ],
                highlight: false,
              },
              {
                name: "PRO",
                price: "₹1,999",
                period: "/ month",
                desc: "Best for full-service restaurants & family dining",
                features: [
                  "Unlimited Tables & VIP Zones",
                  "Live Kitchen Bell & Order Pipeline",
                  "Thermal Bill Print & GST Breakdown",
                  "Custom Branding, Logo & Accent Color",
                ],
                highlight: true,
              },
              {
                name: "ENTERPRISE",
                price: "₹4,999",
                period: "/ month",
                desc: "For multi-branch hotel chains & food courts",
                features: [
                  "Multiple Branch Dashboards",
                  "Priority Onboarding & Setup",
                  "Dedicated Account Support",
                  "Custom Domain & White-label Option",
                ],
                highlight: false,
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col justify-between rounded-3xl border p-7 ${
                  plan.highlight
                    ? "border-amber-400/60 bg-gradient-to-b from-amber-400/15 to-emerald-950 shadow-xl shadow-orange-600/10"
                    : "border-emerald-800/80 bg-emerald-900/70"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold tracking-wider text-amber-400">
                      {plan.name}
                    </span>
                    {plan.highlight && (
                      <span className="rounded-full bg-orange-500 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        MOST POPULAR
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-white">
                      {plan.price}
                    </span>
                    <span className="text-sm text-zinc-400">{plan.period}</span>
                  </div>
                  <p className="mt-2 text-sm text-zinc-400">{plan.desc}</p>

                  <ul className="mt-6 space-y-3 text-sm text-zinc-200">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2.5">
                        <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/login"
                  className={`mt-8 block rounded-xl py-2.5 text-center text-sm font-bold transition ${
                    plan.highlight
                      ? "bg-amber-500 text-emerald-950 hover:bg-emerald-800"
                      : "border border-emerald-700 bg-zinc-800 text-white hover:bg-zinc-700"
                  }`}
                >
                  Create Account in Admin
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Sandbox Credentials */}
      <section id="demo" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-emerald-800/80 bg-emerald-900/70 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-800/80 pb-5">
            <div>
              <h2 className="text-2xl font-extrabold text-white">
                Test Multi-Tenant Isolation Live
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                Log in as Super Admin or either of the 2 demo restaurants to
                verify complete data separation.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
            >
              <Zap className="h-4 w-4" />
              Open Login Page
            </Link>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-4">
            <div className="rounded-2xl border border-emerald-800/80 bg-emerald-950 p-4">
              <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] font-bold text-zinc-300">
                SUPER ADMIN
              </span>
              <h3 className="mt-2 font-bold text-white">Platform Owner</h3>
              <p className="mt-1 font-mono text-xs text-zinc-400">
                ID: <strong className="text-white">superadmin</strong>
                <br />
                Pass: <strong className="text-white">admin123</strong>
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-700/30 bg-emerald-950 p-4">
              <span className="rounded bg-orange-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                HOTEL 1 DASHBOARD
              </span>
              <h3 className="mt-2 font-bold text-white">Spice Garden</h3>
              <p className="mt-1 font-mono text-xs text-zinc-400">
                ID: <strong className="text-white">spicegarden</strong>
                <br />
                Pass: <strong className="text-white">hotel123</strong>
              </p>
            </div>

            <div className="rounded-2xl border border-teal-500/30 bg-emerald-950 p-4">
              <span className="rounded bg-teal-500/20 px-2 py-0.5 text-[10px] font-bold text-teal-300">
                HOTEL 2 DASHBOARD
              </span>
              <h3 className="mt-2 font-bold text-white">Royal Tadka</h3>
              <p className="mt-1 font-mono text-xs text-zinc-400">
                ID: <strong className="text-white">royaltadka</strong>
                <br />
                Pass: <strong className="text-white">hotel123</strong>
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950 p-4">
              <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                CUSTOMER QR LINKS
              </span>
              <div className="mt-2 space-y-2 text-xs font-semibold">
                <Link
                  href="/r/spice-garden/table/T1"
                  className="flex items-center justify-between rounded-lg bg-emerald-900/60 px-3 py-2 text-amber-300 hover:bg-zinc-800"
                >
                  <span>Spice Garden T1</span>
                  <Building2 className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/r/royal-tadka/table/T1"
                  className="flex items-center justify-between rounded-lg bg-emerald-900/60 px-3 py-2 text-teal-300 hover:bg-zinc-800"
                >
                  <span>Royal Tadka T1</span>
                  <ChefHat className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-emerald-800/80 py-8 text-center text-xs text-zinc-500">
        RestroQR Multi-Tenant Hospitality SaaS · Direct UPI &amp; Cash Waiter
        Settlement
      </footer>
    </div>
  );
}
