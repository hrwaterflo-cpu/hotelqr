"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChefHat,
  Gift,
  ExternalLink,
  LogOut,
  QrCode,
  Settings,
  UtensilsCrossed,
} from "lucide-react";
import { FullscreenButton } from "./FullscreenButton";

interface DashboardShellProps {
  restaurantName: string;
  restaurantSlug: string;
  accentColor: string;
  logoDataUrl?: string | null;
  username: string;
  children: React.ReactNode;
}

export function DashboardShell({
  restaurantName,
  restaurantSlug,
  accentColor,
  logoDataUrl,
  username,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: "/dashboard", label: "Live Orders & KDS", icon: ChefHat },
    { href: "/dashboard/menu", label: "Menu Studio", icon: UtensilsCrossed },
    { href: "/dashboard/tables", label: "Tables & QR Cards", icon: QrCode },
    { href: "/dashboard/analytics", label: "Sales & Insights", icon: BarChart3 },
    { href: "/dashboard/customers", label: "Guests & Coupons", icon: Gift },
    { href: "/dashboard/settings", label: "UPI & Brand", icon: Settings },
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <div className="flex min-h-screen bg-stone-100/90">
      {/* Desktop Royal Emerald Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 flex-col justify-between border-r border-emerald-900 bg-emerald-950 p-4 text-emerald-50 lg:flex">
        <div>
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-800/80 bg-emerald-900/50 p-3">
            {logoDataUrl ? (
              <img
                src={logoDataUrl}
                alt={restaurantName}
                className="h-10 w-10 shrink-0 rounded-xl border border-amber-400/40 object-cover"
              />
            ) : (
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 text-sm font-extrabold text-white shadow-sm"
                style={{ backgroundColor: accentColor || "#065f46" }}
              >
                {restaurantName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-white">
                {restaurantName}
              </p>
              <p className="truncate font-mono text-[11px] text-amber-300/90">
                @{username}
              </p>
            </div>
          </div>

          <p className="mt-6 px-3 text-[10px] font-bold uppercase tracking-widest text-emerald-400/80">
            Hotel Workspace
          </p>
          <nav className="mt-2 space-y-1">
            {navItems.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-gradient-to-r from-amber-500 to-amber-600 text-emerald-950 font-bold shadow-md shadow-amber-500/20"
                      : "text-emerald-200/80 hover:bg-emerald-900/60 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-emerald-900 pt-4">
          <Link
            href={`/r/${restaurantSlug}/table/T1`}
            target="_blank"
            className="flex items-center justify-between rounded-xl border border-emerald-800 bg-emerald-900/50 px-3.5 py-2.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-900"
          >
            <span>Open Customer QR</span>
            <ExternalLink className="h-3.5 w-3.5 text-amber-400" />
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-emerald-300/80 hover:bg-emerald-900/60 hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5 lg:hidden">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl text-xs font-extrabold text-white"
                style={{ backgroundColor: accentColor || "#065f46" }}
              >
                {restaurantName.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h1 className="text-sm font-extrabold text-stone-900">
                  {restaurantName}
                </h1>
                <p className="font-mono text-[11px] text-emerald-700">
                  @{username}
                </p>
              </div>
            </div>

            <div className="hidden items-center gap-2 lg:flex">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                RestroQR Royal Partner Portal
              </span>
            </div>

            <div className="flex items-center gap-2">
              <FullscreenButton />
              <Link
                href={`/r/${restaurantSlug}/table/T1`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 lg:hidden"
              >
                <ExternalLink className="h-3.5 w-3.5 text-emerald-700" />
                QR Menu
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 lg:hidden"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <nav className="flex gap-1 overflow-x-auto border-t border-stone-100 px-3 lg:hidden">
            {navItems.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-bold transition ${
                    active
                      ? "border-emerald-700 text-emerald-800"
                      : "border-transparent text-stone-600"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
