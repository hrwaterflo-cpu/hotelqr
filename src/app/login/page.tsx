"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  QrCode,
  ShieldCheck,
  User,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed.");
        setLoading(false);
        return;
      }
      router.push(data.redirectTo || "/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-emerald-950 lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="hidden flex-col justify-between border-r border-emerald-800/80 bg-gradient-to-br from-emerald-950 via-emerald-900 to-amber-950/30 p-10 text-white lg:col-span-6 lg:flex">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to RestroQR
          </Link>

          <div className="mt-10 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-lg">
              <QrCode className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight">
                RestroQR
              </span>
              <p className="text-xs text-zinc-400">
                Hospitality Command Center
              </p>
            </div>
          </div>

          <h1 className="mt-10 text-3xl font-extrabold leading-tight">
            One Portal for Your{" "}
            <span className="text-amber-400">Entire Restaurant Floor.</span>
          </h1>
          <p className="mt-3 max-w-md text-sm text-zinc-400">
            Sign in with your assigned User ID &amp; Password to manage live
            table orders, instant cash/UPI verifications, menu stock, and QR
            tent cards.
          </p>

          <ul className="mt-8 space-y-3 text-sm text-zinc-300">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Strict per-hotel data isolation
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Direct UPI ID QR + Custom QR Photo support
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Real-time cash &amp; waiter table alerts
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-emerald-800/80 bg-emerald-900/60/70 p-4 text-xs text-zinc-400">
          <div className="flex items-center gap-2 font-semibold text-zinc-200">
            <ShieldCheck className="h-4 w-4 text-amber-400" />
            Admin-Provisioned Access
          </div>
          <p className="mt-1">
            Accounts are created directly by the platform administrator upon
            subscription activation.
          </p>
        </div>
      </div>

      {/* Right Login Panel */}
      <div className="flex flex-col items-center justify-center bg-stone-50 px-4 py-10 lg:col-span-6">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 lg:hidden"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>

          <div className="rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
            <h2 className="text-2xl font-extrabold text-stone-900">
              Sign In to Dashboard
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              Enter your assigned User ID and Password
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-stone-600">
                  User ID
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. spicegarden"
                    autoComplete="username"
                    required
                    className="w-full rounded-xl border border-stone-300 bg-white py-3 pl-10 pr-3 text-sm text-stone-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-stone-600">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-xl border border-stone-300 bg-white py-3 pl-10 pr-10 text-sm text-stone-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-orange-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-emerald-900/60 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-zinc-800 disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Login to Workspace"}
              </button>
            </form>

            {/* Quick Demo Fill */}
            <div className="mt-6 border-t border-stone-100 pt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                Quick Sandbox Accounts
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setUsername("superadmin");
                    setPassword("admin123");
                  }}
                  className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                >
                  Super Admin
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUsername("spicegarden");
                    setPassword("hotel123");
                  }}
                  className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100"
                >
                  Spice Garden
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUsername("royaltadka");
                    setPassword("hotel123");
                  }}
                  className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                >
                  Royal Tadka
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
