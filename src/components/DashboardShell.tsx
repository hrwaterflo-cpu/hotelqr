"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChefHat,
  ExternalLink,
  LogOut,
  QrCode,
  Settings,
  UtensilsCrossed,
} from "lucide-react";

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
    { href: "/dashboard", label: "Live Orders", icon: ChefHat },
    { href: "/dashboard/menu", label: "Menu", icon: UtensilsCrossed },
    { href: "/dashboard/tables", label: "Tables & QRs", icon: QrCode },
    { href: "/dashboard/settings", label: "Settings & UPI", icon: Settings },
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header */}
      <header className="no-print sticky top-0 z-30 border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            {logoDataUrl ? (
              <img
                src={logoDataUrl}
                alt={restaurantName}
                className="h-10 w-10 rounded-xl border border-stone-200 object-cover"
              />
            ) : (
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl text-base font-bold text-white shadow-xs"
                style={{ backgroundColor: accentColor || "#ea580c" }}
              >
                {restaurantName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-stone-900 sm:text-lg">
                  {restaurantName}
                </h1>
                <span className="hidden rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 sm:inline">
                  Live
                </span>
              </div>
              <p className="text-xs text-stone-500">
                User ID: <span className="font-mono">{username}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/r/${restaurantSlug}/table/T1`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              <ExternalLink className="h-3.5 w-3.5 text-orange-600" />
              <span className="hidden sm:inline">Customer Menu Preview</span>
              <span className="sm:hidden">Menu</span>
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto border-t border-stone-100 px-4 sm:px-6">
          {navItems.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "border-orange-600 text-orange-600"
                    : "border-transparent text-stone-600 hover:text-stone-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
