"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Download,
  ExternalLink,
  Plus,
  Printer,
  QrCode,
  Trash2,
} from "lucide-react";
import { QrImage } from "./QrImage";

interface TableRow {
  id: string;
  name: string;
  code: string;
  seats: number;
  isActive: boolean;
  _count?: { orders: number };
}

interface RestaurantInfo {
  id: string;
  name: string;
  slug: string;
  logoDataUrl: string | null;
  accentColor: string;
}

export function TablesQrClient() {
  const [restaurant, setRestaurant] = useState<RestaurantInfo | null>(null);
  const [tables, setTables] = useState<TableRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [origin, setOrigin] = useState("");

  const [newTableName, setNewTableName] = useState("");
  const [newTableCode, setNewTableCode] = useState("");
  const [newTableSeats, setNewTableSeats] = useState(4);
  const [bulkCount, setBulkCount] = useState(5);
  const [error, setError] = useState("");

  const fetchTables = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard/tables", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (typeof window !== "undefined") {
        setOrigin(window.location.origin);
      }
      setRestaurant(data.restaurant || null);
      setTables(data.tables || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTables();
  }, [fetchTables]);

  async function handleAddTable(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/dashboard/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newTableName,
        code: newTableCode || newTableName,
        seats: newTableSeats,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not add table.");
      return;
    }
    setNewTableName("");
    setNewTableCode("");
    await fetchTables();
  }

  async function handleBulkAdd() {
    setError("");
    await fetch("/api/dashboard/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bulkCount, seats: 4 }),
    });
    await fetchTables();
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete ${name}? Its printed QR code will stop working.`)) {
      return;
    }
    await fetch(`/api/dashboard/tables/${id}`, { method: "DELETE" });
    await fetchTables();
  }

  async function downloadTablePng(table: TableRow) {
    if (!restaurant) return;
    const url = `${origin}/r/${restaurant.slug}/table/${table.code}`;
    const qrData = await QRCode.toDataURL(url, { width: 600, margin: 2 });

    const canvas = document.createElement("canvas");
    canvas.width = 700;
    canvas.height = 880;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = restaurant.accentColor || "#065f46";
    ctx.fillRect(0, 0, canvas.width, 130);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(restaurant.name, canvas.width / 2, 78);

    ctx.fillStyle = "#1c1917";
    ctx.font = "bold 40px sans-serif";
    ctx.fillText(table.name, canvas.width / 2, 200);

    const qrImg = new Image();
    qrImg.onload = () => {
      ctx.drawImage(qrImg, 100, 230, 500, 500);
      ctx.fillStyle = "#57534e";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(
        "Scan to View Menu, Order & Pay",
        canvas.width / 2,
        790
      );
      ctx.font = "18px monospace";
      ctx.fillStyle = "#a8a29e";
      ctx.fillText(
        `${restaurant.slug} · ${table.code}`,
        canvas.width / 2,
        835
      );

      const link = document.createElement("a");
      link.download = `${restaurant.slug}-${table.code}-QR.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    qrImg.src = qrData;
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-stone-900">
            Table Management &amp; QR Codes
          </h2>
          <p className="text-sm text-stone-500">
            Print or download QR cards for every table. When customers scan,
            orders arrive with the exact table number.
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-stone-800"
        >
          <Printer className="h-4 w-4" />
          Print All QR Cards
        </button>
      </div>

      {/* Add Table Controls */}
      <div className="no-print grid gap-4 lg:grid-cols-12">
        <form
          onSubmit={handleAddTable}
          className="rounded-2xl border border-stone-200 bg-white p-5 lg:col-span-7"
        >
          <h3 className="text-sm font-bold text-stone-900">Add Custom Table</h3>
          {error && (
            <p className="mt-2 text-xs font-medium text-red-600">{error}</p>
          )}
          <div className="mt-3 grid gap-3 sm:grid-cols-4">
            <input
              type="text"
              required
              value={newTableName}
              onChange={(e) => setNewTableName(e.target.value)}
              placeholder="Name (e.g. VIP 1)"
              className="rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-emerald-700 sm:col-span-2"
            />
            <input
              type="text"
              value={newTableCode}
              onChange={(e) => setNewTableCode(e.target.value.toUpperCase())}
              placeholder="Code (VIP1)"
              className="rounded-xl border border-stone-300 px-3 py-2 font-mono text-sm outline-none focus:border-emerald-700"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-stone-500">
            <span>Seats:</span>
            <input
              type="number"
              min={1}
              max={20}
              value={newTableSeats}
              onChange={(e) => setNewTableSeats(Number(e.target.value))}
              className="w-16 rounded-lg border border-stone-300 px-2 py-1 text-xs"
            />
          </div>
        </form>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 lg:col-span-5">
          <h3 className="text-sm font-bold text-stone-900">
            Quick Bulk Generate Tables
          </h3>
          <p className="mt-1 text-xs text-stone-500">
            Automatically creates next numbered tables (T7, T8, ...).
          </p>
          <div className="mt-3 flex items-center gap-3">
            <input
              type="number"
              min={1}
              max={30}
              value={bulkCount}
              onChange={(e) => setBulkCount(Number(e.target.value))}
              className="w-24 rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={handleBulkAdd}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800"
            >
              <QrCode className="h-4 w-4" />
              Generate {bulkCount} Tables
            </button>
          </div>
        </div>
      </div>

      {/* QR Grid */}
      {loading || !restaurant ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          Loading tables...
        </div>
      ) : (
        <div className="print-only-grid grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map((table) => {
            const targetUrl = `${origin}/r/${restaurant.slug}/table/${table.code}`;
            return (
              <div
                key={table.id}
                className="flex flex-col items-center rounded-2xl border border-stone-200 bg-white p-5 text-center shadow-xs break-inside-avoid"
              >
                <div
                  className="w-full rounded-xl px-3 py-2 text-white"
                  style={{
                    backgroundColor: restaurant.accentColor || "#065f46",
                  }}
                >
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-90">
                    {restaurant.name}
                  </p>
                  <p className="text-lg font-extrabold">{table.name}</p>
                </div>

                <div className="my-4 rounded-2xl border border-stone-200 bg-white p-3">
                  {origin && (
                    <QrImage
                      value={targetUrl}
                      size={190}
                      alt={`QR for ${table.name}`}
                    />
                  )}
                </div>

                <p className="text-xs font-bold uppercase tracking-wide text-stone-700">
                  Scan to Order &amp; Pay at Table
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-stone-400">
                  Code: {table.code} · {table.seats} Seats
                </p>

                <div className="no-print mt-4 flex w-full items-center justify-center gap-2 border-t border-stone-100 pt-3">
                  <button
                    onClick={() => downloadTablePng(table)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PNG Card
                  </button>
                  <Link
                    href={`/r/${restaurant.slug}/table/${table.code}`}
                    target="_blank"
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Test Scan
                  </Link>
                  <button
                    onClick={() => handleDelete(table.id, table.name)}
                    className="rounded-xl border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                    title="Delete table"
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
  );
}
