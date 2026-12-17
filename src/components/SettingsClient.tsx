"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ImagePlus,
  IndianRupee,
  QrCode,
  Save,
  Sparkles,
  Star,
  Upload,
} from "lucide-react";
import { fileToCompressedDataUrl } from "@/lib/image-upload";
import { buildUpiUri } from "@/lib/format";
import { QrImage } from "./QrImage";

export function SettingsClient() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [accentColor, setAccentColor] = useState("#ea580c");
  const [gstPercent, setGstPercent] = useState(5);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);

  // Payment settings
  const [upiId, setUpiId] = useState("");
  const [upiPayeeName, setUpiPayeeName] = useState("");
  const [customQrDataUrl, setCustomQrDataUrl] = useState<string | null>(null);
  const [paymentMode, setPaymentMode] = useState<
    "BOTH" | "UPI_ID" | "CUSTOM_QR" | "CASH_ONLY"
  >("BOTH");
  const [cashEnabled, setCashEnabled] = useState(true);

  // Unique growth boosters
  const [flashDealActive, setFlashDealActive] = useState(false);
  const [flashDealText, setFlashDealText] = useState("");
  const [googleReviewUrl, setGoogleReviewUrl] = useState("");
  const [slug, setSlug] = useState("");
  const [kitchenPin, setKitchenPin] = useState("1234");
  const [tablePinEnabled, setTablePinEnabled] = useState(false);
  const [tablePin, setTablePin] = useState("");

  useEffect(() => {
    fetch("/api/dashboard/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        const r = data.restaurant;
        if (!r) return;
        setName(r.name || "");
        setTagline(r.tagline || "");
        setAddress(r.address || "");
        setPhone(r.phone || "");
        setOwnerName(r.ownerName || "");
        setAccentColor(r.accentColor || "#ea580c");
        setGstPercent(typeof r.gstPercent === "number" ? r.gstPercent : 5);
        setLogoDataUrl(r.logoDataUrl || null);
        setUpiId(r.upiId || "");
        setUpiPayeeName(r.upiPayeeName || r.name || "");
        setCustomQrDataUrl(r.customQrDataUrl || null);
        setPaymentMode(r.paymentMode || "BOTH");
        setCashEnabled(Boolean(r.cashEnabled));
        setFlashDealActive(Boolean(r.flashDealActive));
        setFlashDealText(r.flashDealText || "");
        setGoogleReviewUrl(r.googleReviewUrl || "");
        setSlug(r.slug || "");
        setKitchenPin(r.kitchenPin || "1234");
        setTablePinEnabled(Boolean(r.tablePinEnabled));
        setTablePin(r.tablePin || "");
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await fileToCompressedDataUrl(file, { maxDimension: 400 });
    setLogoDataUrl(url);
  }

  async function handleQrUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await fileToCompressedDataUrl(file, {
      maxDimension: 700,
      preserveSharpness: true,
    });
    setCustomQrDataUrl(url);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    setErrorMsg("");
    try {
      const res = await fetch("/api/dashboard/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          tagline,
          address,
          phone,
          ownerName,
          accentColor,
          gstPercent: Number(gstPercent),
          logoDataUrl,
          upiId,
          upiPayeeName,
          customQrDataUrl,
          paymentMode,
          cashEnabled,
          flashDealActive,
          flashDealText,
          googleReviewUrl,
          kitchenPin,
          tablePinEnabled,
          tablePin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not save settings.");
        return;
      }
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
        Loading restaurant settings...
      </div>
    );
  }

  const sampleUpiUri = upiId.trim()
    ? buildUpiUri({
        upiId,
        payeeName: upiPayeeName || name || "Restaurant",
        amount: 250,
        note: "Demo Bill",
      })
    : "";

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">
            Branding, Direct UPI &amp; Growth Boosters
          </h2>
          <p className="text-sm text-stone-500">
            Customize your hotel identity, UPI ID / QR Photo, live flash deals,
            and Google Review booster.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save All Settings"}
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {savedBanner && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          Settings saved! Customer QR menu &amp; checkout updated immediately.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Restaurant Profile */}
        <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
          <h3 className="text-base font-extrabold text-stone-900">
            1. Restaurant Profile &amp; Tax
          </h3>

          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">
              Hotel / Restaurant Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">
              Tagline (Shown on Customer Menu)
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-600">
                Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-600">
                GST % (0 for No GST)
              </label>
              <input
                type="number"
                min={0}
                max={28}
                step="0.5"
                value={gstPercent}
                onChange={(e) => setGstPercent(Number(e.target.value))}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">
              Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-600">
                Brand Accent Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-10 w-12 cursor-pointer rounded-lg border border-stone-300"
                />
                <span className="font-mono text-xs text-stone-600">
                  {accentColor}
                </span>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-stone-600">
                Restaurant Logo
              </label>
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100">
                  <ImagePlus className="h-4 w-4 text-emerald-700" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {logoDataUrl && (
                  <img
                    src={logoDataUrl}
                    alt="Logo"
                    className="h-10 w-10 rounded-lg border object-cover"
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Direct Payment Setup */}
        <div className="space-y-5 rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-emerald-600" />
            <h3 className="text-base font-extrabold text-stone-900">
              2. Direct UPI &amp; Cash Payment Setup
            </h3>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
            <strong>Zero Payment Gateway Fee:</strong> Enter your UPI ID
            (auto-generates bill &amp; split-bill QR) OR upload your
            GPay/PhonePe/Paytm QR photo.
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-600">
                Your UPI ID
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. myhotel@okaxis"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 font-mono text-sm outline-none focus:border-emerald-700"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-600">
                UPI Payee Name
              </label>
              <input
                type="text"
                value={upiPayeeName}
                onChange={(e) => setUpiPayeeName(e.target.value)}
                placeholder="Shown in GPay/PhonePe"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-600">
              Upload Your Payment QR Photo (GPay / PhonePe / BharatPe / Paytm)
            </label>
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-100">
                <Upload className="h-4 w-4 text-emerald-700" />
                Upload QR Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleQrUpload}
                  className="hidden"
                />
              </label>
              {customQrDataUrl && (
                <button
                  type="button"
                  onClick={() => setCustomQrDataUrl(null)}
                  className="text-xs font-semibold text-red-600 hover:underline"
                >
                  Remove Uploaded QR
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">
              Which UPI option should customers see?
            </label>
            <select
              value={paymentMode}
              onChange={(e) =>
                setPaymentMode(
                  e.target.value as "BOTH" | "UPI_ID" | "CUSTOM_QR" | "CASH_ONLY"
                )
              }
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
            >
              <option value="BOTH">
                Both (Auto UPI ID QR + My Uploaded QR Photo)
              </option>
              <option value="UPI_ID">Only Auto UPI ID QR + Open UPI App</option>
              <option value="CUSTOM_QR">Only My Uploaded QR Photo</option>
              <option value="CASH_ONLY">Cash Only (Disable UPI)</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm font-medium text-stone-800">
            <input
              type="checkbox"
              checked={cashEnabled}
              onChange={(e) => setCashEnabled(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-700"
            />
            Allow &ldquo;Pay with Cash&rdquo; (Sends instant waiter alert to
            dashboard)
          </label>

          {/* Live Previews */}
          <div className="grid gap-4 border-t border-stone-100 pt-4 sm:grid-cols-2">
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-center">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Auto Dynamic UPI Preview
              </p>
              {sampleUpiUri ? (
                <div className="flex flex-col items-center">
                  <QrImage value={sampleUpiUri} size={120} />
                  <p className="mt-1.5 font-mono text-[11px] text-stone-600">
                    {upiId}
                  </p>
                </div>
              ) : (
                <div className="flex h-28 items-center justify-center text-xs text-stone-400">
                  Enter UPI ID above to preview
                </div>
              )}
            </div>

            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-center">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Uploaded QR Photo Preview
              </p>
              {customQrDataUrl ? (
                <div className="flex flex-col items-center">
                  <img
                    src={customQrDataUrl}
                    alt="Uploaded Merchant QR"
                    className="h-28 w-28 rounded-xl border bg-white object-contain"
                  />
                </div>
              ) : (
                <div className="flex h-28 flex-col items-center justify-center gap-1 text-xs text-stone-400">
                  <QrCode className="h-6 w-6" />
                  No custom QR photo uploaded
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Unique Growth Boosters */}
        <div className="space-y-4 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/60 to-white p-6 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-600" />
            <h3 className="text-base font-extrabold text-stone-900">
              3. Unique Growth Boosters (Flash Deal &amp; Google Review Magnet)
            </h3>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
              <label className="flex cursor-pointer items-center justify-between">
                <span className="text-sm font-bold text-stone-900">
                  Live Table &ldquo;Chef&apos;s Flash Deal&rdquo; Banner
                </span>
                <input
                  type="checkbox"
                  checked={flashDealActive}
                  onChange={(e) => setFlashDealActive(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-700"
                />
              </label>
              <input
                type="text"
                value={flashDealText}
                onChange={(e) => setFlashDealText(e.target.value)}
                placeholder="e.g. Happy Hour: Free Masala Chaas on orders above ₹499!"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
              />
              <p className="text-xs text-stone-500">
                Appears as a glowing offer banner on every diner&apos;s mobile
                menu immediately!
              </p>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
                <Star className="h-4 w-4 text-amber-500" />
                Smart Google Review Magnet URL
              </div>
              <input
                type="url"
                value={googleReviewUrl}
                onChange={(e) => setGoogleReviewUrl(e.target.value)}
                placeholder="https://g.page/r/your-hotel-review-link"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
              />
              <p className="text-xs text-stone-500">
                4–5 star ratings prompt guests to post on Google Maps. 1–3 star
                ratings stay private &amp; alert your manager instead!
              </p>
            </div>
          </div>
        </div>
        {/* Section 4: Staff KDS PIN & Anti-Prank Table PIN */}
        <div className="space-y-4 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/60 to-white p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-stone-900">
                4. Staff Kitchen PIN &amp; Anti-Prank Table Protection
              </h3>
              <p className="text-xs text-stone-500">
                Give kitchen cooks &amp; waiters a separate PIN screen without sharing your revenue or UPI settings.
              </p>
            </div>
            {slug && (
              <a
                href={`/kds/${slug}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
              >
                Open Staff KDS Screen (/kds/{slug})
              </a>
            )}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-2">
              <label className="block text-sm font-bold text-stone-900">
                Kitchen Staff PIN (4–8 digits)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={kitchenPin}
                onChange={(e) => setKitchenPin(e.target.value.replace(/[^0-9]/g, "").slice(0, 8))}
                placeholder="e.g. 1234"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 font-mono text-sm outline-none focus:border-emerald-700"
              />
              <p className="text-xs text-stone-500">
                Staff visit <span className="font-mono">/kds/{slug || "your-slug"}</span> and enter this PIN to view &amp; advance orders only.
              </p>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-2">
              <label className="flex cursor-pointer items-center justify-between">
                <span className="text-sm font-bold text-stone-900">
                  Require Dine-In Table PIN (Anti-Prank)
                </span>
                <input
                  type="checkbox"
                  checked={tablePinEnabled}
                  onChange={(e) => setTablePinEnabled(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-700"
                />
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={tablePin}
                onChange={(e) => setTablePin(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                placeholder="4-digit Table PIN (e.g. 2580)"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 font-mono text-sm outline-none focus:border-emerald-700"
              />
              <p className="text-xs text-stone-500">
                When enabled, QR customers enter this PIN (printed on menu stand / told by waiter) before placing orders.
              </p>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
