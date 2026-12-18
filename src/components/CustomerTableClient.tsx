"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Banknote,
  Bell,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Copy,
  ExternalLink,
  Flame,
  Gift,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  User,
  Users,
  Utensils,
  Wand2,
  X,
} from "lucide-react";
import { buildUpiUri, formatINR } from "@/lib/format";
import { QrImage } from "./QrImage";

interface RestaurantData {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  address: string;
  phone: string;
  logoDataUrl: string | null;
  accentColor: string;
  gstPercent: number;
  upiId: string;
  upiPayeeName: string;
  customQrDataUrl: string | null;
  paymentMode: "BOTH" | "UPI_ID" | "CUSTOM_QR" | "CASH_ONLY";
  cashEnabled: boolean;
  isAcceptingOrders: boolean;
  tablePinEnabled?: boolean;
  flashDealActive: boolean;
  flashDealText: string;
  googleReviewUrl: string;
}

interface TableData {
  id: string;
  name: string;
  code: string;
  seats: number;
}

interface CategoryData {
  id: string;
  name: string;
}

interface MenuItemData {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  dietType: string;
  imageDataUrl: string | null;
  isAvailable: boolean;
  isBestseller: boolean;
  spiceLevel?: string;
  prepMinutes?: number;
}

interface SharedCartRow {
  id: string;
  menuItemId: string;
  guestId: string;
  guestName: string;
  quantity: number;
  menuItem: {
    id: string;
    name: string;
    price: number;
    dietType: string;
    isAvailable: boolean;
    imageDataUrl: string | null;
  };
}

interface ActiveOrderData {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  upiRef: string;
  rating: number | null;
  feedbackTags: string;
  feedbackNote: string;
  discountAmount?: number;
  discountNote?: string;
  subtotal: number;
  gstAmount: number;
  totalAmount: number;
  createdAt: string;
  table: { name: string; code: string };
  items: {
    id: string;
    name: string;
    price: number;
    quantity: number;
    dietType: string;
  }[];
}

interface LoyaltyRewardData {
  id: string;
  rewardTitle: string;
  couponCode: string;
  customerPhone: string;
}

const FEEDBACK_TAGS = [
  "Delicious Food",
  "Fast Service",
  "Great Value",
  "Friendly Staff",
];

function getOrCreateGuestIdentity(): { guestId: string; guestName: string } {
  if (typeof window === "undefined") return { guestId: "guest", guestName: "Guest" };
  let gid = localStorage.getItem("restroqr_guest_id");
  if (!gid) {
    gid = `g_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem("restroqr_guest_id", gid);
  }
  const gname = localStorage.getItem("restroqr_guest_name") || "Guest";
  return { guestId: gid, guestName: gname };
}

export function CustomerTableClient({
  slug,
  tableCode,
}: {
  slug: string;
  tableCode: string;
}) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [restaurant, setRestaurant] = useState<RestaurantData | null>(null);
  const [table, setTable] = useState<TableData | null>(null);
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [items, setItems] = useState<MenuItemData[]>([]);

  // Multiplayer Guest Identity
  const [guestId, setGuestId] = useState("guest");
  const [guestName, setGuestName] = useState("Guest");
  const [editingGuestName, setEditingGuestName] = useState(false);

  // Browsing state
  const [search, setSearch] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  // Unique Feature 1: Chef Stories Modal
  const [activeStoryItem, setActiveStoryItem] = useState<MenuItemData | null>(null);

  // Unique Feature 2: Budget & Mood Combo Finder
  const [showComboWizard, setShowComboWizard] = useState(false);
  const [comboPeople, setComboPeople] = useState(2);
  const [comboBudget, setComboBudget] = useState(700);
  const [comboVegOnly, setComboVegOnly] = useState(false);
  const [comboSpicy, setComboSpicy] = useState<"ANY" | "MILD" | "SPICY">("ANY");

  // Unique Feature 3: Live Multiplayer Shared Table Cart
  const [sharedCart, setSharedCart] = useState<SharedCartRow[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [notes, setNotes] = useState("");
  const [tablePin, setTablePin] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);

  // Active order + security token + payment state
  const [activeOrder, setActiveOrder] = useState<ActiveOrderData | null>(null);
  const [orderToken, setOrderToken] = useState<string>("");
  const [showOrderTracker, setShowOrderTracker] = useState(false);
  const [upiTab, setUpiTab] = useState<"DYNAMIC" | "UPLOADED">("DYNAMIC");
  const [splitCount, setSplitCount] = useState<number>(1);
  const [upiRef, setUpiRef] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Post-payment feedback state
  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [feedbackNote, setFeedbackNote] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // Unique Feature 4: Post-Payment Spin & Win CRM
  const [loyaltyReward, setLoyaltyReward] = useState<LoyaltyRewardData | null>(null);
  const [spinPhone, setSpinPhone] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinError, setSpinError] = useState("");

  // Service & Toast
  const [toastMsg, setToastMsg] = useState("");
  const [showServiceMenu, setShowServiceMenu] = useState(false);

  const storageKey = `restroqr_order_v2_${slug}_${tableCode.toUpperCase()}`;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3500);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      const id = getOrCreateGuestIdentity();
      setGuestId(id.guestId);
      setGuestName(id.guestName);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    fetch(`/api/public/restaurant/${slug}/table/${tableCode}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setLoadError(data.error || "Unable to load menu.");
          return;
        }
        setRestaurant(data.restaurant);
        setTable(data.table);
        setCategories(data.categories || []);
        setItems(data.items || []);

        const r: RestaurantData = data.restaurant;
        if (r.paymentMode === "CUSTOM_QR" || (!r.upiId && r.customQrDataUrl)) {
          setUpiTab("UPLOADED");
        } else {
          setUpiTab("DYNAMIC");
        }
      })
      .catch(() => setLoadError("Network error loading menu."))
      .finally(() => setLoading(false));
  }, [slug, tableCode]);

  const fetchSharedCart = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/public/table-cart?slug=${encodeURIComponent(slug)}&tableCode=${encodeURIComponent(tableCode)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = await res.json();
      setSharedCart(data.items || []);
    } catch {
      // ignore transient error
    }
  }, [slug, tableCode]);

  useEffect(() => {
    const init = setTimeout(() => void fetchSharedCart(), 0);
    const timer = setInterval(() => void fetchSharedCart(), 2500);
    return () => {
      clearTimeout(init);
      clearInterval(timer);
    };
  }, [fetchSharedCart]);

  const pollOrder = useCallback(async (orderId: string, token: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/public/orders/${orderId}`, {
        cache: "no-store",
        headers: { "x-order-token": token },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.order) {
        setActiveOrder(data.order);
      }
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = localStorage.getItem(storageKey);
    if (!raw) return;
    let parsed: { id?: string; token?: string } | null = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      localStorage.removeItem(storageKey);
      return;
    }
    if (!parsed?.id || !parsed?.token) return;

    let active = true;
    const token = parsed.token;
    fetch(`/api/public/orders/${parsed.id}`, {
      cache: "no-store",
      headers: { "x-order-token": token },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.order) return;
        setOrderToken(token);
        setActiveOrder(data.order);
        setShowOrderTracker(true);
      })
      .catch(() => {});

    fetch(`/api/public/loyalty/spin?orderId=${encodeURIComponent(parsed.id)}`, {
      headers: { "x-order-token": token },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (active && d?.reward) setLoyaltyReward(d.reward);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [storageKey]);

  useEffect(() => {
    if (!activeOrder || !orderToken) return;
    if (
      activeOrder.status === "SERVED" &&
      activeOrder.paymentStatus === "PAID" &&
      activeOrder.rating !== null &&
      loyaltyReward !== null
    ) {
      return;
    }
    const timer = setInterval(
      () => pollOrder(activeOrder.id, orderToken),
      2500
    );
    return () => clearInterval(timer);
  }, [activeOrder, orderToken, loyaltyReward, pollOrder]);

  function saveGuestName(name: string) {
    const clean = name.trim().slice(0, 24) || "Guest";
    setGuestName(clean);
    if (typeof window !== "undefined") {
      localStorage.setItem("restroqr_guest_name", clean);
    }
    setEditingGuestName(false);
  }

  async function updateSharedQty(menuItemId: string, delta: number) {
    const res = await fetch("/api/public/table-cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        tableCode,
        guestId,
        guestName,
        menuItemId,
        delta,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setSharedCart(data.items || []);
    } else {
      const d = await res.json().catch(() => null);
      showToast(d?.error || "Could not update table cart.");
    }
  }

  async function addComboToSharedCart(comboItems: MenuItemData[]) {
    const res = await fetch("/api/public/table-cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        tableCode,
        guestId,
        guestName,
        bulkItems: comboItems.map((m) => ({ menuItemId: m.id, quantity: 1 })),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setSharedCart(data.items || []);
      setShowComboWizard(false);
      setShowCart(true);
      showToast("Smart combo added to shared table cart!");
    }
  }

  // Group cart totals & my own qty per item
  const myQtyByItem = useMemo(() => {
    const map: Record<string, number> = {};
    for (const row of sharedCart) {
      if (row.guestId === guestId) {
        map[row.menuItemId] = (map[row.menuItemId] || 0) + row.quantity;
      }
    }
    return map;
  }, [sharedCart, guestId]);

  const tableQtyByItem = useMemo(() => {
    const map: Record<string, number> = {};
    for (const row of sharedCart) {
      map[row.menuItemId] = (map[row.menuItemId] || 0) + row.quantity;
    }
    return map;
  }, [sharedCart]);

  const aggregatedCartItems = useMemo(() => {
    const map = new Map<
      string,
      { menuItemId: string; name: string; price: number; quantity: number }
    >();
    for (const row of sharedCart) {
      const prev = map.get(row.menuItemId) || {
        menuItemId: row.menuItemId,
        name: row.menuItem.name,
        price: row.menuItem.price,
        quantity: 0,
      };
      prev.quantity += row.quantity;
      map.set(row.menuItemId, prev);
    }
    return Array.from(map.values());
  }, [sharedCart]);

  const totalItemsCount = sharedCart.reduce((s, r) => s + r.quantity, 0);
  const subtotal = sharedCart.reduce(
    (s, r) => s + r.menuItem.price * r.quantity,
    0
  );
  const gstAmount = restaurant
    ? Math.round(subtotal * (restaurant.gstPercent / 100) * 100) / 100
    : 0;
  const grandTotal = Math.round((subtotal + gstAmount) * 100) / 100;

  const uniqueGuestsCount = new Set(sharedCart.map((r) => r.guestId)).size;

  const storyItems = useMemo(() => {
    return items
      .filter((i) => i.isAvailable && (i.isBestseller || i.imageDataUrl))
      .slice(0, 8);
  }, [items]);

  const upsellSuggestions = useMemo(() => {
    return items
      .filter((i) => i.isAvailable && !tableQtyByItem[i.id] && i.isBestseller)
      .slice(0, 3);
  }, [items, tableQtyByItem]);

  // Smart Budget & Mood Combo Generator
  const generatedCombos = useMemo(() => {
    const pool = items.filter((i) => {
      if (!i.isAvailable) return false;
      if (comboVegOnly && i.dietType !== "VEG") return false;
      if (comboSpicy === "SPICY" && i.spiceLevel === "NONE") return false;
      if (comboSpicy === "MILD" && i.spiceLevel === "SPICY") return false;
      return true;
    });
    if (pool.length === 0) return [];

    const sortedByPrice = [...pool].sort((a, b) => b.price - a.price);
    const buildPack = (seedOffset: number) => {
      const picked: MenuItemData[] = [];
      let sum = 0;
      const target = comboBudget;
      const rotated = [
        ...sortedByPrice.slice(seedOffset),
        ...sortedByPrice.slice(0, seedOffset),
      ];
      for (const dish of rotated) {
        if (picked.length >= Math.max(2, comboPeople + 1)) break;
        if (sum + dish.price <= target) {
          picked.push(dish);
          sum += dish.price;
        }
      }
      if (picked.length === 0 && pool.length > 0) {
        const cheapest = [...pool].sort((a, b) => a.price - b.price)[0];
        picked.push(cheapest);
        sum = cheapest.price;
      }
      return { items: picked, total: sum };
    };

    const c1 = buildPack(0);
    const c2 = buildPack(Math.min(2, Math.max(0, sortedByPrice.length - 1)));
    const combos = [
      { title: "Chef's Balanced Feast", ...c1 },
      { title: "Value Crowd-Pleaser", ...c2 },
    ].filter((c) => c.items.length > 0);
    return combos;
  }, [items, comboBudget, comboPeople, comboVegOnly, comboSpicy]);

  const canAddToRunning = Boolean(
    activeOrder &&
      orderToken &&
      activeOrder.paymentStatus === "UNPAID" &&
      activeOrder.status !== "CANCELLED"
  );

  async function handlePlaceOrder(forceSeparate = false) {
    if (!restaurant || !table || aggregatedCartItems.length === 0) return;
    setPlacingOrder(true);
    try {
      if (canAddToRunning && !forceSeparate && activeOrder) {
        const res = await fetch(`/api/public/orders/${activeOrder.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-order-token": orderToken,
          },
          body: JSON.stringify({
            action: "ADD_ITEMS",
            notes,
            fromTableCart: true,
            items: aggregatedCartItems.map((e) => ({
              menuItemId: e.menuItemId,
              quantity: e.quantity,
            })),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || "Could not add items.");
          return;
        }
        setActiveOrder(data.order);
        setSharedCart([]);
        setNotes("");
        setShowCart(false);
        setShowOrderTracker(true);
        showToast(`Added to running order ${data.order.orderNumber}!`);
        return;
      }

      const res = await fetch("/api/public/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: restaurant.slug,
          tableCode: table.code,
          customerName: guestName !== "Guest" ? guestName : "",
          notes,
          tablePin,
          fromTableCart: true,
          items: aggregatedCartItems.map((e) => ({
            menuItemId: e.menuItemId,
            quantity: e.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not place order.");
        return;
      }
      setActiveOrder(data.order);
      setOrderToken(data.customerToken || "");
      setLoyaltyReward(null);
      localStorage.setItem(
        storageKey,
        JSON.stringify({ id: data.order.id, token: data.customerToken })
      );
      setSharedCart([]);
      setNotes("");
      setSplitCount(1);
      setShowCart(false);
      setShowOrderTracker(true);
      showToast("Group order sent to kitchen!");
    } finally {
      setPlacingOrder(false);
    }
  }

  async function handleCallWaiter(
    type: "CALL_WAITER" | "ASK_BILL" | "WATER" | "PLATES" | "CLEAN_TABLE" = "CALL_WAITER"
  ) {
    setShowServiceMenu(false);
    const res = await fetch("/api/public/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, tableCode, type }),
    });
    if (res.ok) {
      const msgMap: Record<string, string> = {
        ASK_BILL: "Paper bill requested! Waiter is coming to your table.",
        WATER: "Water & glasses requested! Waiter notified.",
        PLATES: "Extra plates/cutlery requested! Waiter notified.",
        CLEAN_TABLE: "Table cleaning requested! Staff notified.",
        CALL_WAITER: "Waiter notified! Someone will be at your table shortly.",
      };
      showToast(msgMap[type] || "Request sent to staff!");
    } else {
      const errData = await res.json().catch(() => null);
      showToast(errData?.error || "Request already sent! Wait a few seconds.");
    }
  }

  async function handleCashPay() {
    if (!activeOrder || !orderToken) return;
    setPaymentError("");
    setPaymentLoading(true);
    try {
      const res = await fetch(`/api/public/orders/${activeOrder.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-order-token": orderToken,
        },
        body: JSON.stringify({ action: "PAY_CASH" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPaymentError(data.error || "Could not request cash payment.");
        return;
      }
      if (data.order) {
        setActiveOrder(data.order);
        showToast("Cash payment requested! Waiter is coming to collect.");
      }
    } finally {
      setPaymentLoading(false);
    }
  }

  async function handleUpiClaim() {
    if (!activeOrder || !orderToken) return;
    setPaymentError("");
    if (!upiRef.trim()) {
      setPaymentError(
        "Please enter last 4 digits of your UPI Ref / UTR so the counter can verify."
      );
      return;
    }
    setPaymentLoading(true);
    try {
      const res = await fetch(`/api/public/orders/${activeOrder.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-order-token": orderToken,
        },
        body: JSON.stringify({
          action: "PAY_UPI_CLAIM",
          upiRef: upiRef.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPaymentError(data.error || "Could not submit UPI confirmation.");
        return;
      }
      if (data.order) {
        setActiveOrder(data.order);
        showToast("UPI payment submitted for instant counter confirmation!");
      }
    } finally {
      setPaymentLoading(false);
    }
  }

  async function handleSubmitFeedback() {
    if (!activeOrder || !orderToken || selectedRating < 1) return;
    setSubmittingFeedback(true);
    try {
      const res = await fetch(`/api/public/orders/${activeOrder.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-order-token": orderToken,
        },
        body: JSON.stringify({
          action: "SUBMIT_FEEDBACK",
          rating: selectedRating,
          tags: selectedTags,
          note: feedbackNote,
        }),
      });
      const data = await res.json();
      if (res.ok && data.order) {
        setActiveOrder(data.order);
        showToast("Thank you for your feedback!");
      }
    } finally {
      setSubmittingFeedback(false);
    }
  }

  async function handleSpinWheel(e: React.FormEvent) {
    e.preventDefault();
    if (!activeOrder || !orderToken) return;
    setSpinError("");
    setSpinning(true);
    setWheelAngle((a) => a + 1080 + Math.floor(Math.random() * 360));
    try {
      const res = await fetch("/api/public/loyalty/spin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-order-token": orderToken,
        },
        body: JSON.stringify({
          orderId: activeOrder.id,
          customerPhone: spinPhone,
          customerName: guestName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSpinError(data.error || "Could not spin wheel.");
        setSpinning(false);
        return;
      }
      setTimeout(() => {
        setLoyaltyReward(data.reward);
        setSpinning(false);
      }, 900);
    } catch {
      setSpinError("Network error. Try again.");
      setSpinning(false);
    }
  }

  function startNewOrder() {
    localStorage.removeItem(storageKey);
    setActiveOrder(null);
    setOrderToken("");
    setLoyaltyReward(null);
    setSelectedRating(0);
    setSelectedTags([]);
    setFeedbackNote("");
    setShowOrderTracker(false);
  }

  const filteredItems = items.filter((item) => {
    if (selectedCategory !== "ALL" && item.categoryId !== selectedCategory) {
      return false;
    }
    if (vegOnly && item.dietType !== "VEG") return false;
    if (
      search.trim() &&
      !item.name.toLowerCase().includes(search.toLowerCase()) &&
      !item.description.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-emerald-950 p-6 text-sm font-medium text-emerald-200">
        Loading royal table menu...
      </div>
    );
  }

  if (loadError || !restaurant || !table) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-emerald-950 p-6 text-center">
        <div className="max-w-sm rounded-2xl border border-emerald-800 bg-emerald-900/60 p-6 text-white shadow-xl">
          <QrCode className="mx-auto h-10 w-10 text-amber-400" />
          <h1 className="mt-3 text-lg font-bold">Menu Unavailable</h1>
          <p className="mt-1 text-sm text-emerald-200">
            {loadError || "Invalid QR code."}
          </p>
        </div>
      </div>
    );
  }

  const accent = restaurant.accentColor || "#065f46";
  const canShowDynamicUpi =
    Boolean(restaurant.upiId) &&
    (restaurant.paymentMode === "BOTH" || restaurant.paymentMode === "UPI_ID");
  const canShowCustomQr =
    Boolean(restaurant.customQrDataUrl) &&
    (restaurant.paymentMode === "BOTH" ||
      restaurant.paymentMode === "CUSTOM_QR");
  const anyUpiEnabled = canShowDynamicUpi || canShowCustomQr;

  const perPersonAmount = activeOrder
    ? Math.round((activeOrder.totalAmount / Math.max(1, splitCount)) * 100) /
      100
    : 0;

  const upiUri =
    activeOrder && restaurant.upiId
      ? buildUpiUri({
          upiId: restaurant.upiId,
          payeeName: restaurant.upiPayeeName || restaurant.name,
          amount: perPersonAmount,
          note:
            splitCount > 1
              ? `${activeOrder.orderNumber} Split 1/${splitCount} ${table.name}`
              : `${activeOrder.orderNumber} ${table.name}`,
        })
      : "";

  const orderSteps = ["PENDING", "PREPARING", "READY", "SERVED"];
  const currentStepIdx = activeOrder
    ? orderSteps.indexOf(activeOrder.status)
    : -1;

  return (
    <div className="min-h-screen bg-emerald-950 sm:px-4 sm:py-6">
      <div className="mx-auto min-h-screen max-w-lg bg-stone-50 pb-28 shadow-2xl sm:min-h-[calc(100vh-3rem)] sm:overflow-hidden sm:rounded-3xl sm:border sm:border-amber-400/30">
        {toastMsg && (
          <div className="fixed left-1/2 top-4 z-50 w-[90%] max-w-sm -translate-x-1/2 rounded-xl bg-emerald-950 px-4 py-3 text-center text-xs font-bold text-amber-300 shadow-xl ring-1 ring-amber-400/40">
            {toastMsg}
          </div>
        )}

        {/* Restaurant Sticky Header */}
        <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
          <div className="h-1.5 w-full" style={{ backgroundColor: accent }} />
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              {restaurant.logoDataUrl ? (
                <img
                  src={restaurant.logoDataUrl}
                  alt={restaurant.name}
                  className="h-11 w-11 shrink-0 rounded-xl border border-stone-200 object-cover"
                />
              ) : (
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-amber-300"
                  style={{ backgroundColor: accent }}
                >
                  {restaurant.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h1 className="truncate text-base font-extrabold text-stone-900">
                  {restaurant.name}
                </h1>
                <p className="truncate text-[11px] text-stone-500">
                  {restaurant.tagline}
                </p>
              </div>
            </div>

            <span
              className="shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold text-white shadow-2xs"
              style={{ backgroundColor: accent }}
            >
              {table.name}
            </span>
          </div>

          {restaurant.flashDealActive && restaurant.flashDealText && (
            <div className="flex items-center gap-2 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 px-4 py-1.5 text-xs font-extrabold text-emerald-950">
              <Flame className="h-3.5 w-3.5 shrink-0 animate-pulse" />
              <span className="truncate">{restaurant.flashDealText}</span>
            </div>
          )}

          {/* Quick Actions & Multiplayer Guest Tag */}
          <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 bg-stone-50/90 px-4 py-2">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowServiceMenu((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-900 active:scale-95"
              >
                <Bell className="h-3.5 w-3.5 text-amber-600" />
                Service ▾
              </button>

              {editingGuestName ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveGuestName(guestName);
                  }}
                  className="flex items-center gap-1"
                >
                  <input
                    type="text"
                    autoFocus
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    onBlur={() => saveGuestName(guestName)}
                    className="w-24 rounded-lg border border-emerald-400 bg-white px-2 py-1 text-xs font-bold outline-none"
                  />
                </form>
              ) : (
                <button
                  onClick={() => setEditingGuestName(true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700"
                  title="Your name for shared group table cart"
                >
                  <User className="h-3 w-3 text-emerald-700" />
                  {guestName}
                </button>
              )}

              {!restaurant.isAcceptingOrders && (
                <span className="rounded-lg bg-red-100 px-2 py-1 text-[10px] font-bold text-red-700">
                  Paused
                </span>
              )}
            </div>

            {showServiceMenu && (
              <div className="absolute left-4 top-12 z-30 w-56 rounded-2xl border border-stone-200 bg-white p-2 shadow-xl">
                {[
                  { type: "WATER" as const, label: "💧 Drinking Water" },
                  { type: "PLATES" as const, label: "🍽️ Extra Plates / Cutlery" },
                  { type: "CLEAN_TABLE" as const, label: "🧻 Tissues / Clean Table" },
                  { type: "ASK_BILL" as const, label: "🧾 Bring Paper Bill" },
                  { type: "CALL_WAITER" as const, label: "👋 Call Waiter" },
                ].map((opt) => (
                  <button
                    key={opt.type}
                    onClick={() => handleCallWaiter(opt.type)}
                    className="flex w-full items-center rounded-xl px-3 py-2 text-left text-xs font-bold text-stone-800 hover:bg-emerald-50 hover:text-emerald-900"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {activeOrder && (
              <button
                onClick={() => setShowOrderTracker((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-3 py-1.5 text-xs font-bold text-white"
              >
                <ChefHat className="h-3.5 w-3.5 text-amber-400" />
                {showOrderTracker
                  ? "Menu"
                  : `${activeOrder.orderNumber} (${activeOrder.status})`}
              </button>
            )}
          </div>
        </header>

        {/* ACTIVE ORDER + PAYMENT + ROYAL SPIN & WIN */}
        {activeOrder && showOrderTracker ? (
          <div className="space-y-4 p-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-stone-500">
                    {activeOrder.orderNumber} · {activeOrder.table.name}
                  </span>
                  <h2 className="mt-0.5 text-lg font-extrabold text-stone-900">
                    {activeOrder.status === "CANCELLED"
                      ? "Order Cancelled"
                      : activeOrder.status === "SERVED"
                      ? "Enjoy Your Meal!"
                      : activeOrder.status === "READY"
                      ? "Food is Ready!"
                      : activeOrder.status === "PREPARING"
                      ? "Chef is Preparing Your Order"
                      : "Order Received by Kitchen"}
                  </h2>
                </div>
                <Clock className="h-6 w-6 text-emerald-700" />
              </div>

              {activeOrder.status !== "CANCELLED" && (
                <div className="mt-5 grid grid-cols-4 gap-1.5 text-center">
                  {[
                    { key: "PENDING", label: "Received" },
                    { key: "PREPARING", label: "Cooking" },
                    { key: "READY", label: "Ready" },
                    { key: "SERVED", label: "Served" },
                  ].map((step, idx) => {
                    const done = idx <= currentStepIdx;
                    return (
                      <div key={step.key} className="flex flex-col items-center">
                        <div
                          className={`h-2 w-full rounded-full ${
                            done ? "bg-emerald-600" : "bg-stone-200"
                          }`}
                        />
                        <span
                          className={`mt-1.5 text-[11px] font-bold ${
                            done ? "text-emerald-800" : "text-stone-400"
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-5 border-t border-stone-100 pt-3">
                <ul className="space-y-1.5 text-sm">
                  {activeOrder.items.map((it) => (
                    <li key={it.id} className="flex justify-between">
                      <span className="text-stone-700">
                        {it.quantity}x {it.name}
                      </span>
                      <span className="font-mono font-medium text-stone-900">
                        {formatINR(it.price * it.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 space-y-1 border-t border-stone-100 pt-2.5 text-xs text-stone-500">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatINR(activeOrder.subtotal)}</span>
                  </div>
                  {activeOrder.gstAmount > 0 && (
                    <div className="flex justify-between">
                      <span>GST ({restaurant.gstPercent}%)</span>
                      <span>{formatINR(activeOrder.gstAmount)}</span>
                    </div>
                  )}
                  {(activeOrder.discountAmount || 0) > 0 && (
                    <div className="flex justify-between font-bold text-emerald-700">
                      <span>
                        Discount
                        {activeOrder.discountNote
                          ? ` (${activeOrder.discountNote})`
                          : ""}
                      </span>
                      <span>-{formatINR(activeOrder.discountAmount || 0)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-extrabold text-stone-900">
                    <span>Total Bill</span>
                    <span>{formatINR(activeOrder.totalAmount)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* PAYMENT & POST-PAID LOYALTY */}
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
              <h3 className="text-base font-extrabold text-stone-900">
                Pay Your Bill — {formatINR(activeOrder.totalAmount)}
              </h3>

              {paymentError && (
                <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {paymentError}
                </div>
              )}

              {activeOrder.paymentStatus === "PAID" ? (
                <div className="mt-4 space-y-4">
                  <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
                    <CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-600" />
                    <div>
                      <p className="text-sm font-bold">Payment Confirmed!</p>
                      <p className="text-xs">
                        Received via {activeOrder.paymentMethod}. Thank you for
                        dining with {restaurant.name}!
                      </p>
                    </div>
                  </div>

                  {/* UNIQUE FEATURE 4: ROYAL SPIN & WIN REWARD WHEEL */}
                  {loyaltyReward ? (
                    <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-emerald-950 to-emerald-900 p-5 text-center text-white shadow-lg">
                      <Gift className="mx-auto h-8 w-8 text-amber-400" />
                      <p className="mt-2 text-xs font-bold uppercase tracking-widest text-amber-300">
                        You Unlocked a Royal Reward!
                      </p>
                      <p className="mt-1 text-xl font-extrabold text-white">
                        {loyaltyReward.rewardTitle}
                      </p>
                      <div className="mt-3 inline-block rounded-xl border border-amber-400/60 bg-emerald-950 px-4 py-2 font-mono text-base font-extrabold tracking-wider text-amber-300">
                        {loyaltyReward.couponCode}
                      </div>
                      <p className="mt-2 text-[11px] text-emerald-200">
                        Show this code on your next visit ({loyaltyReward.customerPhone})!
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-amber-300 bg-gradient-to-br from-emerald-950 to-emerald-900 p-5 text-white shadow-lg">
                      <div className="flex items-center gap-4">
                        <div
                          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-amber-400 bg-gradient-to-tr from-amber-500 to-emerald-700 text-2xl shadow-lg transition-transform duration-1000 ease-out"
                          style={{ transform: `rotate(${wheelAngle}deg)` }}
                        >
                          🎁
                        </div>
                        <div>
                          <span className="rounded bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-emerald-950">
                            MYSTERY GIFT
                          </span>
                          <h4 className="mt-1 text-sm font-extrabold">
                            Spin &amp; Win Free Dessert or ₹100 OFF!
                          </h4>
                          <p className="text-[11px] text-emerald-200">
                            Enter your WhatsApp number to unlock your table spin.
                          </p>
                        </div>
                      </div>

                      {spinError && (
                        <p className="mt-2 text-xs font-semibold text-red-300">
                          {spinError}
                        </p>
                      )}

                      <form onSubmit={handleSpinWheel} className="mt-3 flex gap-2">
                        <input
                          type="tel"
                          required
                          value={spinPhone}
                          onChange={(e) => setSpinPhone(e.target.value)}
                          placeholder="10-digit WhatsApp Number"
                          className="min-w-0 flex-1 rounded-xl border border-emerald-700 bg-emerald-950 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                        />
                        <button
                          type="submit"
                          disabled={spinning}
                          className="shrink-0 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-emerald-950 hover:bg-amber-300 disabled:opacity-60"
                        >
                          {spinning ? "Spinning..." : "Spin Now!"}
                        </button>
                      </form>
                    </div>
                  )}

                  {/* 5-Second Review & Google Review Booster */}
                  {activeOrder.rating !== null ? (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-center">
                      <p className="text-sm font-extrabold text-stone-900">
                        You rated {activeOrder.rating}/5 Stars!
                      </p>
                      {activeOrder.rating >= 4 && restaurant.googleReviewUrl ? (
                        <div className="mt-2">
                          <p className="text-xs text-stone-600">
                            Loved your experience? Share a quick Google Review!
                          </p>
                          <a
                            href={restaurant.googleReviewUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-4 py-2 text-xs font-bold text-white"
                          >
                            Post on Google Reviews
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-stone-600">
                          Thank you! Your feedback has been shared with our
                          manager.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
                      <p className="text-sm font-extrabold text-stone-900">
                        How was your meal &amp; service?
                      </p>
                      <div className="mt-3 flex justify-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setSelectedRating(star)}
                            className="rounded-xl p-1.5 transition hover:scale-110"
                          >
                            <Star
                              className={`h-8 w-8 ${
                                star <= selectedRating
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-stone-300"
                              }`}
                            />
                          </button>
                        ))}
                      </div>

                      {selectedRating > 0 && (
                        <div className="mt-3 space-y-3">
                          <div className="flex flex-wrap justify-center gap-1.5">
                            {FEEDBACK_TAGS.map((tag) => {
                              const picked = selectedTags.includes(tag);
                              return (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() =>
                                    setSelectedTags((prev) =>
                                      picked
                                        ? prev.filter((t) => t !== tag)
                                        : [...prev, tag]
                                    )
                                  }
                                  className={`rounded-full border px-3 py-1 text-[11px] font-bold ${
                                    picked
                                      ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                                      : "border-stone-200 bg-white text-stone-600"
                                  }`}
                                >
                                  {tag}
                                </button>
                              );
                            })}
                          </div>

                          <input
                            type="text"
                            value={feedbackNote}
                            onChange={(e) => setFeedbackNote(e.target.value)}
                            placeholder="Optional quick comment..."
                            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-700"
                          />

                          <button
                            type="button"
                            disabled={submittingFeedback}
                            onClick={handleSubmitFeedback}
                            className="w-full rounded-xl bg-emerald-900 py-2.5 text-xs font-bold text-white hover:bg-emerald-950 disabled:opacity-60"
                          >
                            {submittingFeedback
                              ? "Submitting..."
                              : "Submit Rating"}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : activeOrder.paymentStatus === "CASH_REQUESTED" ? (
                <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
                  <div className="flex items-center gap-2 font-bold">
                    <Banknote className="h-5 w-5 text-amber-700" />
                    Waiter Notified for Cash Payment
                  </div>
                  <p className="mt-1 text-xs">
                    Our waiter is coming to <strong>{table.name}</strong> to
                    collect {formatINR(activeOrder.totalAmount)} in cash.
                  </p>
                </div>
              ) : activeOrder.paymentStatus === "UPI_CLAIMED" ? (
                <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-blue-950">
                  <p className="text-sm font-bold">
                    UPI Payment Verification Sent!
                  </p>
                  <p className="mt-1 text-xs">
                    The restaurant counter is confirming your{" "}
                    {formatINR(activeOrder.totalAmount)} UPI payment
                    {activeOrder.upiRef ? ` (Ref: ${activeOrder.upiRef})` : ""}.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {anyUpiEnabled && (
                    <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-stone-900">
                          Option 1: Pay Directly via UPI
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          0% Fee
                        </span>
                      </div>

                      {/* Group Split Bill Selector */}
                      <div className="mt-3 rounded-xl border border-stone-200 bg-white p-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-bold text-stone-700">
                            <Users className="h-3.5 w-3.5 text-emerald-700" />
                            Split Bill With Friends?
                          </span>
                          <span className="font-mono font-extrabold text-stone-900">
                            {splitCount > 1
                              ? `${formatINR(perPersonAmount)} / person`
                              : "Full Bill"}
                          </span>
                        </div>
                        <div className="mt-2 flex gap-1.5">
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setSplitCount(n)}
                              className={`flex-1 rounded-lg py-1 text-xs font-bold transition ${
                                splitCount === n
                                  ? "bg-emerald-900 text-white"
                                  : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                              }`}
                            >
                              {n === 1 ? "Full" : `${n}x`}
                            </button>
                          ))}
                        </div>
                      </div>

                      {canShowDynamicUpi && canShowCustomQr && (
                        <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-stone-200/70 p-1">
                          <button
                            type="button"
                            onClick={() => setUpiTab("DYNAMIC")}
                            className={`rounded-lg py-1.5 text-xs font-bold ${
                              upiTab === "DYNAMIC"
                                ? "bg-white text-stone-900 shadow-2xs"
                                : "text-stone-600"
                            }`}
                          >
                            Auto Bill QR / App
                          </button>
                          <button
                            type="button"
                            onClick={() => setUpiTab("UPLOADED")}
                            className={`rounded-lg py-1.5 text-xs font-bold ${
                              upiTab === "UPLOADED"
                                ? "bg-white text-stone-900 shadow-2xs"
                                : "text-stone-600"
                            }`}
                          >
                            Hotel Counter QR
                          </button>
                        </div>
                      )}

                      {canShowDynamicUpi && upiTab === "DYNAMIC" && (
                        <div className="mt-4 flex flex-col items-center text-center">
                          <div className="rounded-2xl border border-stone-200 bg-white p-3">
                            <QrImage value={upiUri} size={180} />
                          </div>
                          <p className="mt-2 text-xs text-stone-600">
                            Scan to pay{" "}
                            <strong>{formatINR(perPersonAmount)}</strong>{" "}
                            {splitCount > 1 ? `(1 of ${splitCount} split)` : ""}
                          </p>
                          <div className="mt-2 flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-mono text-xs text-stone-800">
                            <span>{restaurant.upiId}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(restaurant.upiId);
                                setCopiedUpi(true);
                                setTimeout(() => setCopiedUpi(false), 2000);
                              }}
                              className="text-emerald-700"
                            >
                              {copiedUpi ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>

                          <a
                            href={upiUri}
                            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 py-2.5 text-xs font-bold text-white hover:bg-emerald-950"
                          >
                            Open UPI App to Pay {formatINR(perPersonAmount)}
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      )}

                      {canShowCustomQr && upiTab === "UPLOADED" && (
                        <div className="mt-4 flex flex-col items-center text-center">
                          <div className="rounded-2xl border border-stone-200 bg-white p-3">
                            <img
                              src={restaurant.customQrDataUrl!}
                              alt="Restaurant Payment QR"
                              className="h-52 w-52 object-contain"
                            />
                          </div>
                          <p className="mt-2 text-xs font-medium text-stone-600">
                            Scan this QR and pay{" "}
                            <strong>{formatINR(perPersonAmount)}</strong>
                          </p>
                        </div>
                      )}

                      <div className="mt-4 border-t border-stone-200 pt-3">
                        <input
                          type="text"
                          value={upiRef}
                          onChange={(e) => setUpiRef(e.target.value)}
                          placeholder="Enter last 4 digits of UPI Ref / UTR *"
                          className="mb-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-700"
                        />
                        <button
                          type="button"
                          disabled={paymentLoading}
                          onClick={handleUpiClaim}
                          className="w-full rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                        >
                          I Have Paid {formatINR(activeOrder.totalAmount)} via UPI
                        </button>
                      </div>
                    </div>
                  )}

                  {restaurant.cashEnabled && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                      <p className="text-sm font-bold text-stone-900">
                        {anyUpiEnabled
                          ? "Option 2: Pay with Cash"
                          : "Pay with Cash at Table"}
                      </p>
                      <p className="text-xs text-stone-600">
                        Tap below and a waiter will come straight to{" "}
                        {table.name} to collect cash.
                      </p>
                      <button
                        type="button"
                        disabled={paymentLoading}
                        onClick={handleCashPay}
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-amber-700 disabled:opacity-60"
                      >
                        <Banknote className="h-4 w-4" />
                        Pay with Cash (Call Waiter to Table)
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowOrderTracker(false)}
                className="flex-1 rounded-xl border border-stone-300 bg-white py-3 text-xs font-bold text-stone-800"
              >
                Add More Items / Menu
              </button>
              {activeOrder.paymentStatus === "PAID" && (
                <button
                  onClick={startNewOrder}
                  className="flex-1 rounded-xl py-3 text-xs font-bold text-white"
                  style={{ backgroundColor: accent }}
                >
                  Place Another Order
                </button>
              )}
            </div>
          </div>
        ) : (
          /* MENU BROWSING */
          <div className="space-y-4 p-4">
            {/* UNIQUE FEATURE 1: INSTAGRAM-STYLE CHEF STORIES */}
            {storyItems.length > 0 && (
              <div>
                <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-emerald-900">
                  Chef&apos;s Live Stories
                </p>
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {storyItems.map((story) => (
                    <button
                      key={story.id}
                      type="button"
                      onClick={() => setActiveStoryItem(story)}
                      className="flex w-16 shrink-0 flex-col items-center text-center"
                    >
                      <div className="rounded-full bg-gradient-to-tr from-amber-500 via-amber-300 to-emerald-700 p-0.5 shadow-sm">
                        <div className="h-14 w-14 overflow-hidden rounded-full border-2 border-white bg-stone-100">
                          {story.imageDataUrl ? (
                            <img
                              src={story.imageDataUrl}
                              alt={story.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <Utensils className="h-5 w-5 text-emerald-700" />
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="mt-1 line-clamp-1 text-[10px] font-bold text-stone-700">
                        {story.name.split(" ")[0]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* UNIQUE FEATURE 2: BUDGET & MOOD COMBO FINDER BANNER */}
            <button
              type="button"
              onClick={() => setShowComboWizard(true)}
              className="flex w-full items-center justify-between rounded-2xl border border-amber-300/70 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 px-4 py-3 text-left text-white shadow-sm transition hover:brightness-110"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-emerald-950">
                  <Wand2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-amber-300">
                    Confused What to Order?
                  </p>
                  <p className="text-xs text-emerald-100">
                    Tap for Smart Budget &amp; Mood Table Combos &rarr;
                  </p>
                </div>
              </div>
            </button>

            {/* Search & Veg Filter */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search paneer, biryani, lassi..."
                  className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-700"
                />
              </div>
              <button
                onClick={() => setVegOnly((v) => !v)}
                className={`shrink-0 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                  vegOnly
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                    : "border-stone-200 bg-white text-stone-600"
                }`}
              >
                <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-600" />
                Veg
              </button>
            </div>

            {/* Categories Strip */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setSelectedCategory("ALL")}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                  selectedCategory === "ALL"
                    ? "text-white"
                    : "border border-stone-200 bg-white text-stone-700"
                }`}
                style={
                  selectedCategory === "ALL"
                    ? { backgroundColor: accent }
                    : undefined
                }
              >
                All Items
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    selectedCategory === cat.id
                      ? "text-white"
                      : "border border-stone-200 bg-white text-stone-700"
                  }`}
                  style={
                    selectedCategory === cat.id
                      ? { backgroundColor: accent }
                      : undefined
                  }
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Dishes List */}
            {filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
                No dishes match your filter.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredItems.map((item) => {
                  const myQty = myQtyByItem[item.id] || 0;
                  const tableQty = tableQtyByItem[item.id] || 0;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-2xs ${
                        !item.isAvailable ? "opacity-60" : ""
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-xs border ${
                              item.dietType === "NON_VEG"
                                ? "border-red-600"
                                : item.dietType === "EGG"
                                ? "border-amber-600"
                                : "border-emerald-600"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                item.dietType === "NON_VEG"
                                  ? "bg-red-600"
                                  : item.dietType === "EGG"
                                  ? "bg-amber-500"
                                  : "bg-emerald-600"
                              }`}
                            />
                          </span>
                          {item.isBestseller && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                              <Sparkles className="h-2.5 w-2.5" /> Bestseller
                            </span>
                          )}
                          {tableQty > myQty && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              {tableQty} at table
                            </span>
                          )}
                        </div>

                        <h3 className="mt-1 text-sm font-bold text-stone-900">
                          {item.name}
                        </h3>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] font-semibold text-stone-500">
                          {item.prepMinutes && <span>⏱ {item.prepMinutes}m</span>}
                          {item.spiceLevel && item.spiceLevel !== "NONE" && (
                            <span className="text-amber-700">
                              🌶 {item.spiceLevel}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="mt-0.5 line-clamp-2 text-xs text-stone-500">
                            {item.description}
                          </p>
                        )}
                        <p className="mt-1.5 text-sm font-extrabold text-stone-900">
                          {formatINR(item.price)}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-col items-center gap-2">
                        {item.imageDataUrl ? (
                          <img
                            src={item.imageDataUrl}
                            alt={item.name}
                            onClick={() => setActiveStoryItem(item)}
                            className="h-20 w-20 cursor-pointer rounded-xl border border-stone-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-16 w-20 items-center justify-center rounded-xl bg-stone-100 text-stone-300">
                            <Utensils className="h-5 w-5" />
                          </div>
                        )}

                        {!item.isAvailable || !restaurant.isAcceptingOrders ? (
                          <span className="rounded-lg bg-stone-200 px-2.5 py-1 text-[11px] font-bold text-stone-600">
                            {!item.isAvailable ? "Sold Out" : "Closed"}
                          </span>
                        ) : myQty === 0 ? (
                          <button
                            onClick={() => updateSharedQty(item.id, 1)}
                            className="w-20 rounded-xl border bg-white py-1.5 text-xs font-extrabold shadow-2xs active:scale-95"
                            style={{ borderColor: accent, color: accent }}
                          >
                            + ADD
                          </button>
                        ) : (
                          <div
                            className="flex w-20 items-center justify-between rounded-xl px-1.5 py-1 text-white shadow-xs"
                            style={{ backgroundColor: accent }}
                          >
                            <button
                              onClick={() => updateSharedQty(item.id, -1)}
                              className="p-0.5"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="text-xs font-bold">{myQty}</span>
                            <button
                              onClick={() => updateSharedQty(item.id, 1)}
                              className="p-0.5"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Floating Live Multiplayer Table Cart Bar */}
        {totalItemsCount > 0 && !showCart && !showOrderTracker && (
          <div className="fixed bottom-4 left-1/2 z-30 w-[92%] max-w-md -translate-x-1/2">
            <button
              onClick={() => setShowCart(true)}
              className="flex w-full items-center justify-between rounded-2xl px-5 py-3.5 text-white shadow-xl ring-2 ring-amber-400/50"
              style={{ backgroundColor: accent }}
            >
              <div className="flex items-center gap-2.5 text-left">
                <ShoppingBag className="h-5 w-5 text-amber-300" />
                <div>
                  <p className="text-xs font-bold uppercase opacity-95">
                    {totalItemsCount}{" "}
                    {totalItemsCount === 1 ? "Item" : "Items"}
                    {uniqueGuestsCount > 1
                      ? ` · ${uniqueGuestsCount} Friends Synced`
                      : " · Shared Table Cart"}
                  </p>
                  <p className="text-sm font-extrabold">
                    {formatINR(grandTotal)}{" "}
                    <span className="text-[11px] font-normal opacity-90">
                      (incl. taxes)
                    </span>
                  </p>
                </div>
              </div>
              <span className="text-sm font-extrabold text-amber-300">
                View Cart &rarr;
              </span>
            </button>
          </div>
        )}

        {/* Story Spotlight Modal */}
        {activeStoryItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
            <div className="w-full max-w-sm overflow-hidden rounded-3xl border border-amber-400/40 bg-emerald-950 text-white shadow-2xl">
              <div className="relative h-64 w-full bg-emerald-900">
                {activeStoryItem.imageDataUrl && (
                  <img
                    src={activeStoryItem.imageDataUrl}
                    alt={activeStoryItem.name}
                    className="h-full w-full object-cover"
                  />
                )}
                <button
                  onClick={() => setActiveStoryItem(null)}
                  className="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white"
                >
                  <X className="h-4 w-4" />
                </button>
                {activeStoryItem.isBestseller && (
                  <span className="absolute left-3 top-3 rounded-full bg-amber-400 px-3 py-1 text-[10px] font-extrabold text-emerald-950">
                    CHEF&apos;S PICK
                  </span>
                )}
              </div>
              <div className="p-5">
                <h3 className="text-lg font-extrabold">{activeStoryItem.name}</h3>
                <p className="mt-1 text-xs text-emerald-200">
                  {activeStoryItem.description || "Prepared fresh to order."}
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xl font-extrabold text-amber-300">
                    {formatINR(activeStoryItem.price)}
                  </span>
                  <button
                    disabled={!activeStoryItem.isAvailable || !restaurant.isAcceptingOrders}
                    onClick={async () => {
                      await updateSharedQty(activeStoryItem.id, 1);
                      setActiveStoryItem(null);
                      showToast(`Added ${activeStoryItem.name} to table cart!`);
                    }}
                    className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-emerald-950 hover:bg-amber-300 disabled:opacity-50"
                  >
                    + Add to Table Cart
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Smart Budget & Mood Combo Wizard */}
        {showComboWizard && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2">
                  <Wand2 className="h-5 w-5 text-emerald-700" />
                  <h3 className="text-base font-extrabold text-stone-900">
                    Smart Budget &amp; Mood Combo Finder
                  </h3>
                </div>
                <button
                  onClick={() => setShowComboWizard(false)}
                  className="rounded-full bg-stone-100 p-2 text-stone-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="text-xs font-bold text-stone-600">
                    How many people at the table?
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    {[1, 2, 4, 6].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setComboPeople(p)}
                        className={`flex-1 rounded-xl py-2 text-xs font-bold ${
                          comboPeople === p
                            ? "bg-emerald-900 text-white"
                            : "border border-stone-200 bg-stone-50 text-stone-700"
                        }`}
                      >
                        {p} {p === 1 ? "Person" : "People"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-stone-600">
                    <span>Target Budget</span>
                    <span className="font-mono text-emerald-800">
                      {formatINR(comboBudget)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={250}
                    max={2500}
                    step={50}
                    value={comboBudget}
                    onChange={(e) => setComboBudget(Number(e.target.value))}
                    className="mt-2 h-2 w-full cursor-pointer accent-emerald-700"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setComboVegOnly((v) => !v)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                      comboVegOnly
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                        : "border-stone-200 text-stone-600"
                    }`}
                  >
                    Pure Veg Only
                  </button>
                  {(["ANY", "MILD", "SPICY"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setComboSpicy(m)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                        comboSpicy === m
                          ? "border-amber-500 bg-amber-50 text-amber-900"
                          : "border-stone-200 text-stone-600"
                      }`}
                    >
                      {m === "ANY" ? "Any Spice" : m}
                    </button>
                  ))}
                </div>

                <div className="space-y-3 border-t border-stone-100 pt-3">
                  {generatedCombos.length === 0 ? (
                    <p className="text-center text-xs text-stone-500">
                      No matching dishes for this filter. Try raising budget or
                      changing spice filter.
                    </p>
                  ) : (
                    generatedCombos.map((combo) => (
                      <div
                        key={combo.title}
                        className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-extrabold text-emerald-950">
                            {combo.title}
                          </p>
                          <span className="font-mono text-sm font-extrabold text-emerald-800">
                            {formatINR(combo.total)}
                          </span>
                        </div>
                        <ul className="mt-2 space-y-1 text-xs text-stone-700">
                          {combo.items.map((ci) => (
                            <li key={ci.id} className="flex justify-between">
                              <span>1x {ci.name}</span>
                              <span>{formatINR(ci.price)}</span>
                            </li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          onClick={() => addComboToSharedCart(combo.items)}
                          className="mt-3 w-full rounded-xl bg-emerald-800 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                        >
                          Add Full Combo to Table Cart
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Multiplayer Shared Cart Drawer */}
        {showCart && (
          <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 sm:items-center">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div>
                  <h2 className="text-lg font-extrabold text-stone-900">
                    Live Table Cart ({table.name})
                  </h2>
                  <p className="text-xs text-emerald-700 font-semibold">
                    {uniqueGuestsCount > 1
                      ? `${uniqueGuestsCount} phones synced live at this table`
                      : restaurant.name}
                  </p>
                </div>
                <button
                  onClick={() => setShowCart(false)}
                  className="rounded-full bg-stone-100 p-2 text-stone-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {sharedCart.map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-stone-50 px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-stone-900">
                        {row.menuItem.name}
                      </p>
                      <p className="text-[11px] font-semibold text-emerald-800">
                        Added by {row.guestName}
                        {row.guestId === guestId ? " (You)" : ""} ·{" "}
                        {formatINR(row.menuItem.price)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {row.guestId === guestId ? (
                        <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-2 py-1">
                          <button
                            onClick={() => updateSharedQty(row.menuItemId, -1)}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="text-xs font-bold">
                            {row.quantity}
                          </span>
                          <button
                            onClick={() => updateSharedQty(row.menuItemId, 1)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="rounded-lg bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-900">
                          x{row.quantity}
                        </span>
                      )}
                      <span className="w-16 text-right font-mono text-xs font-bold">
                        {formatINR(row.menuItem.price * row.quantity)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Smart Pair-With Upsells */}
              {upsellSuggestions.length > 0 && (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-3">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
                    Chef Recommends With Your Order
                  </p>
                  <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                    {upsellSuggestions.map((s) => (
                      <div
                        key={s.id}
                        className="flex shrink-0 items-center gap-2 rounded-xl border border-amber-200 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <div>
                          <p className="font-bold text-stone-900">{s.name}</p>
                          <p className="text-[11px] text-stone-500">
                            {formatINR(s.price)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => updateSharedQty(s.id, 1)}
                          className="rounded-lg bg-emerald-800 px-2 py-1 text-[11px] font-bold text-white"
                        >
                          + Add
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4 space-y-3 border-t border-stone-100 pt-4">
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Cooking instructions (e.g. less spicy, no garlic)"
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
                />
              </div>

              <div className="mt-4 space-y-1.5 rounded-xl bg-stone-50 p-3.5 text-xs text-stone-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                {gstAmount > 0 && (
                  <div className="flex justify-between">
                    <span>GST ({restaurant.gstPercent}%)</span>
                    <span>{formatINR(gstAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-extrabold text-stone-900">
                  <span>Grand Total</span>
                  <span>{formatINR(grandTotal)}</span>
                </div>
              </div>

              {restaurant.tablePinEnabled && !canAddToRunning && (
                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <label className="mb-1 block text-xs font-bold text-amber-950">
                    Enter Dine-In Table PIN *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={tablePin}
                    onChange={(e) => setTablePin(e.target.value)}
                    placeholder="Ask waiter for 4-digit table code"
                    className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-emerald-700"
                  />
                </div>
              )}

              <button
                onClick={() => handlePlaceOrder(false)}
                disabled={placingOrder}
                className="mt-4 w-full rounded-2xl py-3.5 text-sm font-extrabold text-white shadow-md disabled:opacity-60"
                style={{ backgroundColor: accent }}
              >
                {placingOrder
                  ? "Sending Order to Kitchen..."
                  : canAddToRunning && activeOrder
                  ? `Add to Running Order (${activeOrder.orderNumber}) · +${formatINR(grandTotal)}`
                  : `Place Group Order (${formatINR(grandTotal)})`}
              </button>

              {canAddToRunning && (
                <button
                  type="button"
                  disabled={placingOrder}
                  onClick={() => handlePlaceOrder(true)}
                  className="mt-2 w-full rounded-xl border border-stone-200 py-2 text-xs font-bold text-stone-600 hover:bg-stone-100"
                >
                  Or Start a Separate New Bill
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
