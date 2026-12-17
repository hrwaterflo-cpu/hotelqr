import Link from "next/link";
import {
  BellRing,
  Building2,
  CheckCircle2,
  ChefHat,
  IndianRupee,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureSeeded();

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600 text-white shadow-sm">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-stone-900">
                RestroQR
              </span>
              <span className="ml-2 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-semibold text-orange-700">
                SaaS
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/r/spice-garden/table/T1"
              className="hidden rounded-lg border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 sm:inline-flex"
            >
              Customer QR Demo
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800"
            >
              <Lock className="h-4 w-4" />
              Partner / Admin Login
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-6 sm:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1 text-xs font-semibold text-orange-700">
              <Sparkles className="h-3.5 w-3.5" />
              Multi-Hotel QR Ordering &amp; Direct UPI/Cash SaaS
            </div>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-stone-900 sm:text-5xl">
              One Platform.
              <span className="block text-orange-600">
                Every Restaurant&apos;s Own Live Dashboard.
              </span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-stone-600 sm:text-lg">
              Issue a unique <strong>User ID &amp; Password</strong> to each
              restaurant after subscription payment. Owners log in to customize
              their menu, upload their own UPI ID or QR photo, print table QR
              codes, and receive instant live table orders &amp; cash alerts.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-orange-600/20 transition hover:bg-orange-700"
              >
                <ShieldCheck className="h-4 w-4" />
                Open Admin / Hotel Dashboard
              </Link>
              <Link
                href="/r/spice-garden/table/T1"
                className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-100"
              >
                <Smartphone className="h-4 w-4 text-orange-600" />
                Scan Demo: Spice Garden (Table 1)
              </Link>
              <Link
                href="/r/royal-tadka/table/T1"
                className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-100"
              >
                <Building2 className="h-4 w-4 text-teal-700" />
                Demo Hotel 2: Royal Tadka
              </Link>
            </div>
          </div>

          {/* Demo Credentials Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-stone-500">
                  Live Test Credentials
                </h2>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  Ready to Test
                </span>
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900">
                      1. Super Admin (Platform Owner)
                    </span>
                    <span className="rounded bg-stone-900 px-2 py-0.5 text-[11px] font-medium text-white">
                      /admin
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-stone-500">
                    Create new restaurants, assign User ID/Password &amp; manage plans.
                  </p>
                  <div className="mt-2 font-mono text-xs text-stone-700">
                    ID: <strong>superadmin</strong> &nbsp;|&nbsp; Pass:{" "}
                    <strong>admin123</strong>
                  </div>
                </div>

                <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900">
                      2. Hotel 1: Spice Garden Bistro
                    </span>
                    <span className="rounded bg-orange-600 px-2 py-0.5 text-[11px] font-medium text-white">
                      /dashboard
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-stone-600">
                    Sees only Spice Garden&apos;s orders, menu, UPI &amp; table QRs.
                  </p>
                  <div className="mt-2 font-mono text-xs text-stone-800">
                    ID: <strong>spicegarden</strong> &nbsp;|&nbsp; Pass:{" "}
                    <strong>hotel123</strong>
                  </div>
                </div>

                <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900">
                      3. Hotel 2: Royal Tadka House
                    </span>
                    <span className="rounded bg-teal-700 px-2 py-0.5 text-[11px] font-medium text-white">
                      /dashboard
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-stone-600">
                    Completely isolated 2nd hotel account on the same software.
                  </p>
                  <div className="mt-2 font-mono text-xs text-stone-800">
                    ID: <strong>royaltadka</strong> &nbsp;|&nbsp; Pass:{" "}
                    <strong>hotel123</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section className="border-t border-stone-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-bold text-stone-900">
            Built for Indian Restaurants &amp; Multi-Tenant SaaS Owners
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-bold text-stone-900">
                Admin-Controlled Accounts
              </h3>
              <p className="mt-1.5 text-sm text-stone-600">
                No free public signup. Collect payment, create a hotel&apos;s User
                ID &amp; password, and pause/activate anytime.
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <IndianRupee className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-bold text-stone-900">
                Zero-Fee Direct UPI + QR
              </h3>
              <p className="mt-1.5 text-sm text-stone-600">
                Hotels can enter their UPI ID (auto bill-amount QR) OR upload
                their own GPay/PhonePe QR photo. Money goes straight to them!
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <BellRing className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-bold text-stone-900">
                Instant Cash &amp; Waiter Alerts
              </h3>
              <p className="mt-1.5 text-sm text-stone-600">
                When a customer taps &ldquo;Pay with Cash&rdquo; or &ldquo;Call
                Waiter&rdquo;, the dashboard rings with the exact Table number.
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                <ChefHat className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-bold text-stone-900">
                Print-Ready Table QRs
              </h3>
              <p className="mt-1.5 text-sm text-stone-600">
                Generate all table QR cards in 1 click, toggle dishes out of
                stock instantly, and track live kitchen status.
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-stone-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Strict
              Per-Hotel Data Isolation
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Zero App
              Download for Diners
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Live Kitchen
              Bell Alerts
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
