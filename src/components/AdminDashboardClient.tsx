"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  LogOut,
  Plus,
  Power,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { FullscreenButton } from "./FullscreenButton";

interface RestaurantRow {
  id: string;
  name: string;
  slug: string;
  ownerName: string;
  phone: string;
  address: string;
  planName: string;
  isActive: boolean;
  createdAt: string;
  users: { id: string; username: string; isActive: boolean }[];
  _count: { tables: number; menuItems: number; orders: number };
}

export function AdminDashboardClient({
  adminUsername,
}: {
  adminUsername: string;
}) {
  const router = useRouter();
  const [restaurants, setRestaurants] = useState<RestaurantRow[]>([]);
  const [stats, setStats] = useState({
    totalRestaurants: 0,
    activeRestaurants: 0,
    totalOrders: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [planName, setPlanName] = useState("PRO");
  const [initialTables, setInitialTables] = useState(6);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const [issuedCreds, setIssuedCreds] = useState<{
    hotelName: string;
    username: string;
    password: string;
    slug: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState("");

  const [resetTarget, setResetTarget] = useState<RestaurantRow | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const fetchRestaurants = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/restaurants");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      setRestaurants(data.restaurants || []);
      if (data.stats) setStats(data.stats);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchRestaurants();
  }, [fetchRestaurants]);

  function generateRandomPassword() {
    const chars = "abcdefghijkmnpqrstuvwxyz23456789";
    let pass = "";
    for (let i = 0; i < 12; i++) {
      pass += chars[Math.floor(Math.random() * chars.length)];
    }
    setPassword(pass);
  }

  function handleNameChange(val: string) {
    setName(val);
    if (!username || username === name.toLowerCase().replace(/[^a-z0-9]/g, "")) {
      setUsername(val.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 18));
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setCreating(true);
    try {
      const res = await fetch("/api/admin/restaurants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          ownerName,
          phone,
          address,
          username,
          password,
          planName,
          initialTables,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to create restaurant");
        setCreating(false);
        return;
      }

      setIssuedCreds({
        hotelName: data.restaurant.name,
        username,
        password,
        slug: data.restaurant.slug,
      });

      setName("");
      setOwnerName("");
      setPhone("");
      setAddress("");
      setUsername("");
      setPassword("");
      setShowCreate(false);
      await fetchRestaurants();
    } catch {
      setFormError("Network error while creating account.");
    } finally {
      setCreating(false);
    }
  }

  async function toggleStatus(r: RestaurantRow) {
    await fetch(`/api/admin/restaurants/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !r.isActive }),
    });
    await fetchRestaurants();
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget || newPassword.length < 4) return;
    await fetch(`/api/admin/restaurants/${resetTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPassword }),
    });
    setResetTarget(null);
    setNewPassword("");
  }

  async function handleDelete(r: RestaurantRow) {
    if (!confirm(`Delete "${r.name}" and all its orders/menu permanently?`)) {
      return;
    }
    await fetch(`/api/admin/restaurants/${r.id}`, { method: "DELETE" });
    await fetchRestaurants();
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  function copyText(key: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  const filtered = restaurants.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.name.toLowerCase().includes(q) ||
      r.slug.toLowerCase().includes(q) ||
      r.ownerName.toLowerCase().includes(q) ||
      r.users.some((u) => u.username.toLowerCase().includes(q))
    );
  });

  return (
    <div className="min-h-screen bg-stone-100/80">
      {/* Dark SaaS Top Bar */}
      <header className="sticky top-0 z-20 border-b border-emerald-800/80 bg-emerald-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-md">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold text-white">
                  RestroQR Super Admin
                </h1>
                <span className="rounded bg-orange-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  SaaS Owner
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Logged in as <span className="font-mono">@{adminUsername}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <FullscreenButton className="!border-emerald-700 !bg-emerald-900/60 !text-zinc-200 hover:!bg-zinc-800" />
            <button
              onClick={() => {
                setShowCreate(true);
                if (!password) generateRandomPassword();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:brightness-110 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              Onboard New Hotel
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 bg-emerald-900/60 px-3 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Total Client Hotels
            </p>
            <p className="mt-2 text-3xl font-extrabold text-stone-900">
              {stats.totalRestaurants}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Isolated workspaces on your platform
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-2xs">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Active Subscriptions
            </p>
            <p className="mt-2 text-3xl font-extrabold text-emerald-700">
              {stats.activeRestaurants}
            </p>
            <p className="mt-1 text-xs text-emerald-700/80">
              Live QR ordering enabled
            </p>
          </div>
          <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 to-white p-5 shadow-2xs">
            <p className="text-xs font-bold uppercase tracking-wider text-orange-700">
              Platform Orders Processed
            </p>
            <p className="mt-2 text-3xl font-extrabold text-emerald-700">
              {stats.totalOrders}
            </p>
            <p className="mt-1 text-xs text-orange-700/80">
              Across all connected restaurants
            </p>
          </div>
        </div>

        {/* Shareable newly created credentials */}
        {issuedCreds && (
          <div className="mt-6 rounded-2xl border border-emerald-300 bg-emerald-50 p-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-extrabold text-emerald-950">
                  Hotel Account Ready: {issuedCreds.hotelName}
                </h2>
                <p className="mt-1 text-sm text-emerald-800">
                  Send these login credentials to the hotel owner on WhatsApp:
                </p>
                <div className="mt-3 flex flex-wrap gap-3 font-mono text-sm">
                  <span className="rounded-xl bg-white px-3.5 py-2 text-stone-900 shadow-2xs">
                    User ID: <strong>{issuedCreds.username}</strong>
                  </span>
                  <span className="rounded-xl bg-white px-3.5 py-2 text-stone-900 shadow-2xs">
                    Password: <strong>{issuedCreds.password}</strong>
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    copyText(
                      "new-creds",
                      `RestroQR Login for ${issuedCreds.hotelName}\nLogin URL: ${window.location.origin}/login\nUser ID: ${issuedCreds.username}\nPassword: ${issuedCreds.password}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  {copiedKey === "new-creds" ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copiedKey === "new-creds"
                    ? "Copied Message!"
                    : "Copy WhatsApp Message"}
                </button>
                <button
                  onClick={() => setIssuedCreds(null)}
                  className="rounded-xl border border-emerald-300 px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Create Restaurant Form */}
        {showCreate && (
          <div className="mt-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-md">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h2 className="text-lg font-extrabold text-stone-900">
                Onboard New Hotel / Restaurant Client
              </h2>
              <button
                onClick={() => setShowCreate(false)}
                className="text-sm font-semibold text-stone-500 hover:text-stone-900"
              >
                Cancel
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {formError}
              </div>
            )}

            <form
              onSubmit={handleCreate}
              className="mt-5 grid gap-4 sm:grid-cols-2"
            >
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">
                  Hotel / Restaurant Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Kathiyawadi Kitchen"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">
                  Owner Name
                </label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Sureshbhai"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">
                  Assigned User ID *
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  placeholder="e.g. kathiyawadi"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">
                  Assigned Password *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    minLength={12}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 12 characters"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-emerald-700"
                  />
                  <button
                    type="button"
                    onClick={generateRandomPassword}
                    className="shrink-0 rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                    title="Generate random password"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98xxx xxxxx"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600">
                    Subscription Plan
                  </label>
                  <select
                    value={planName}
                    onChange={(e) => setPlanName(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-700"
                  >
                    <option value="STARTER">STARTER</option>
                    <option value="PRO">PRO</option>
                    <option value="ENTERPRISE">ENTERPRISE</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600">
                    Starter Tables
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={initialTables}
                    onChange={(e) => setInitialTables(Number(e.target.value))}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-600">
                  City / Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ring Road, Rajkot"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-700"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-60"
                >
                  {creating
                    ? "Creating..."
                    : "Create Hotel & Issue Credentials"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Restaurant List */}
        <div className="mt-6 rounded-3xl border border-stone-200 bg-white shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-emerald-700" />
              <h2 className="font-extrabold text-stone-900">
                Client Restaurants ({filtered.length})
              </h2>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search hotel, owner or User ID..."
                className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-700 focus:bg-white"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-stone-500">
              Loading hotels...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-stone-500">
              No hotel accounts found. Click &ldquo;Onboard New Hotel&rdquo; to
              add your first paying client.
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {filtered.map((r) => {
                const loginId = r.users[0]?.username || "—";
                return (
                  <div
                    key={r.id}
                    className="flex flex-col justify-between gap-4 px-5 py-4 transition hover:bg-stone-50/70 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-extrabold text-stone-900">
                          {r.name}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            r.isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {r.isActive ? "Active" : "Paused"}
                        </span>
                        <span className="rounded-md bg-emerald-900/60 px-2 py-0.5 text-[10px] font-bold text-white">
                          {r.planName}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                        <span>
                          User ID:{" "}
                          <strong className="font-mono text-stone-800">
                            {loginId}
                          </strong>
                        </span>
                        {r.ownerName && <span>Owner: {r.ownerName}</span>}
                        {r.phone && <span>Phone: {r.phone}</span>}
                        <span>
                          {r._count.tables} Tables · {r._count.menuItems} Dishes
                          · {r._count.orders} Orders
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/r/${r.slug}/table/T1`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                      >
                        <QrCode className="h-3.5 w-3.5 text-emerald-700" />
                        Menu Preview
                        <ExternalLink className="h-3 w-3" />
                      </Link>

                      <button
                        onClick={() => {
                          setResetTarget(r);
                          setNewPassword("");
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Reset Pass
                      </button>

                      <button
                        onClick={() => toggleStatus(r)}
                        className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
                          r.isActive
                            ? "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                            : "border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" />
                        {r.isActive ? "Pause" : "Activate"}
                      </button>

                      <button
                        onClick={() => handleDelete(r)}
                        className="rounded-xl border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        title="Delete hotel"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Password Reset Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-extrabold text-stone-900">
              Reset Password — {resetTarget.name}
            </h3>
            <p className="mt-1 text-xs text-stone-500">
              User ID:{" "}
              <span className="font-mono font-bold text-stone-800">
                {resetTarget.users[0]?.username}
              </span>
            </p>
            <form onSubmit={handleResetPassword} className="mt-4 space-y-4">
              <input
                type="text"
                required
                minLength={4}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password (min 4 chars)"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-emerald-700"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-semibold text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                >
                  Save Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
