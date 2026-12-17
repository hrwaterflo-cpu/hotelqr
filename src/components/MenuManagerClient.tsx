"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Clock,
  Copy,
  Flame,
  FolderPlus,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatINR } from "@/lib/format";
import { fileToCompressedDataUrl } from "@/lib/image-upload";

interface CategoryRow {
  id: string;
  name: string;
  sortOrder: number;
}

interface MenuItemRow {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  dietType: string;
  spiceLevel: string;
  prepMinutes: number;
  imageDataUrl: string | null;
  isAvailable: boolean;
  isBestseller: boolean;
  category: { id: string; name: string };
}

const FOOD_PHOTO_GALLERY = [
  { label: "Paneer Tikka", src: "/menu/paneer-tikka.jpg" },
  { label: "Paneer Butter", src: "/menu/paneer-butter-masala.jpg" },
  { label: "Tandoori", src: "/menu/tandoori-chicken.jpg" },
  { label: "Manchurian", src: "/menu/veg-manchurian.jpg" },
  { label: "Dal Makhani", src: "/menu/dal-tadka.jpg" },
  { label: "Garlic Naan", src: "/menu/garlic-naan.jpg" },
  { label: "Jeera Rice", src: "/menu/jeera-rice.jpg" },
  { label: "Masala Dosa", src: "/menu/masala-dosa.jpg" },
  { label: "Mango Lassi", src: "/menu/mango-lassi.jpg" },
  { label: "Masala Chaas", src: "/menu/masala-chaas.jpg" },
  { label: "Filter Coffee", src: "/menu/filter-coffee.jpg" },
];

export function MenuManagerClient() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [items, setItems] = useState<MenuItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Quick category bar
  const [newCategoryName, setNewCategoryName] = useState("");

  // Item modal state
  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemName, setItemName] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemCategoryId, setItemCategoryId] = useState("");
  const [useInlineNewCategory, setUseInlineNewCategory] = useState(false);
  const [inlineCategoryName, setInlineCategoryName] = useState("");
  const [itemDiet, setItemDiet] = useState<"VEG" | "NON_VEG" | "EGG">("VEG");
  const [itemSpice, setItemSpice] = useState<
    "NONE" | "MILD" | "MEDIUM" | "SPICY"
  >("MEDIUM");
  const [itemPrepMinutes, setItemPrepMinutes] = useState(15);
  const [itemBestseller, setItemBestseller] = useState(false);
  const [itemImage, setItemImage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchMenu = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard/menu", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setCategories(data.categories || []);
      setItems(data.items || []);
      if (!itemCategoryId && data.categories?.length > 0) {
        setItemCategoryId(data.categories[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [itemCategoryId]);

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    await fetch("/api/dashboard/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "category", name: newCategoryName.trim() }),
    });
    setNewCategoryName("");
    await fetchMenu();
  }

  async function handleDeleteCategory(id: string) {
    if (
      !confirm(
        "Delete this category and all dishes inside it? This cannot be undone."
      )
    ) {
      return;
    }
    await fetch(`/api/dashboard/menu/${id}?kind=category`, {
      method: "DELETE",
    });
    if (activeCategory === id) setActiveCategory("ALL");
    await fetchMenu();
  }

  function openNewItemModal() {
    setEditingItemId(null);
    setItemName("");
    setItemDesc("");
    setItemPrice("");
    setItemCategoryId(categories[0]?.id || "");
    setUseInlineNewCategory(categories.length === 0);
    setInlineCategoryName("");
    setItemDiet("VEG");
    setItemSpice("MEDIUM");
    setItemPrepMinutes(15);
    setItemBestseller(false);
    setItemImage(null);
    setError("");
    setShowItemForm(true);
  }

  function openEditItemModal(item: MenuItemRow) {
    setEditingItemId(item.id);
    setItemName(item.name);
    setItemDesc(item.description);
    setItemPrice(String(item.price));
    setItemCategoryId(item.categoryId);
    setUseInlineNewCategory(false);
    setInlineCategoryName("");
    setItemDiet(
      item.dietType === "NON_VEG" || item.dietType === "EGG"
        ? item.dietType
        : "VEG"
    );
    setItemSpice(
      ["NONE", "MILD", "MEDIUM", "SPICY"].includes(item.spiceLevel)
        ? (item.spiceLevel as "NONE" | "MILD" | "MEDIUM" | "SPICY")
        : "MEDIUM"
    );
    setItemPrepMinutes(item.prepMinutes || 15);
    setItemBestseller(item.isBestseller);
    setItemImage(item.imageDataUrl);
    setError("");
    setShowItemForm(true);
  }

  async function duplicateItem(item: MenuItemRow) {
    await fetch("/api/dashboard/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `${item.name} (Half / Copy)`,
        description: item.description,
        price: Math.max(10, Math.round(item.price * 0.65)),
        categoryId: item.categoryId,
        dietType: item.dietType,
        spiceLevel: item.spiceLevel,
        prepMinutes: item.prepMinutes,
        isBestseller: false,
        imageDataUrl: item.imageDataUrl,
      }),
    });
    await fetchMenu();
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, {
        maxDimension: 640,
      });
      setItemImage(dataUrl);
    } catch {
      setError("Could not process image.");
    }
  }

  async function handleSaveItem(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const priceNum = Number(itemPrice);
    if (!itemName.trim() || Number.isNaN(priceNum) || priceNum < 0) {
      setError("Please fill dish name and valid price.");
      return;
    }
    if (useInlineNewCategory && !inlineCategoryName.trim()) {
      setError("Please enter the new category name.");
      return;
    }
    if (!useInlineNewCategory && !itemCategoryId) {
      setError("Please select a category or create a new one.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: itemName.trim(),
        description: itemDesc.trim(),
        price: priceNum,
        categoryId: useInlineNewCategory ? "" : itemCategoryId,
        newCategoryName: useInlineNewCategory ? inlineCategoryName.trim() : "",
        dietType: itemDiet,
        spiceLevel: itemSpice,
        prepMinutes: Number(itemPrepMinutes) || 15,
        isBestseller: itemBestseller,
        imageDataUrl: itemImage,
      };

      const res = editingItemId
        ? await fetch(`/api/dashboard/menu/${editingItemId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/dashboard/menu", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save dish.");
        setSaving(false);
        return;
      }

      setShowItemForm(false);
      await fetchMenu();
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailable(item: MenuItemRow) {
    await fetch(`/api/dashboard/menu/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: !item.isAvailable }),
    });
    await fetchMenu();
  }

  async function deleteItem(item: MenuItemRow) {
    if (!confirm(`Delete "${item.name}" from menu?`)) return;
    await fetch(`/api/dashboard/menu/${item.id}`, { method: "DELETE" });
    await fetchMenu();
  }

  const visibleItems = items.filter((i) => {
    if (activeCategory !== "ALL" && i.categoryId !== activeCategory) {
      return false;
    }
    if (
      searchQuery.trim() &&
      !i.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !i.category?.name.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">Menu Studio</h2>
          <p className="text-sm text-stone-500">
            Create categories inline while adding dishes, pick real food photos,
            set spice/prep time &amp; stock status.
          </p>
        </div>
        <button
          onClick={openNewItemModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-900"
        >
          <Plus className="h-4 w-4 text-amber-300" />
          Add Menu Dish
        </button>
      </div>

      {/* Category & Search Bar */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dish or category..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-700 focus:bg-white"
            />
          </div>

          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Quick category (e.g. Gujarati Thali)"
              className="rounded-xl border border-stone-300 px-3 py-1.5 text-sm outline-none focus:border-emerald-700"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-950"
            >
              <FolderPlus className="h-3.5 w-3.5 text-amber-300" />
              Add
            </button>
          </form>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => setActiveCategory("ALL")}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
              activeCategory === "ALL"
                ? "bg-emerald-800 text-white"
                : "border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
            }`}
          >
            All Dishes ({items.length})
          </button>
          {categories.map((cat) => (
            <div
              key={cat.id}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                activeCategory === cat.id
                  ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                  : "border-stone-200 bg-white text-stone-700"
              }`}
            >
              <button onClick={() => setActiveCategory(cat.id)}>
                {cat.name}
              </button>
              <button
                onClick={() => handleDeleteCategory(cat.id)}
                className="ml-1 text-stone-400 hover:text-red-600"
                title="Delete category"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Items List */}
      {loading ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          Loading menu...
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <p className="text-base font-bold text-stone-700">
            No dishes found in this view
          </p>
          <p className="mt-1 text-sm text-stone-500">
            Click &ldquo;Add Menu Dish&rdquo; to add dishes and create custom
            categories.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-2xs ${
                item.isAvailable
                  ? "border-stone-200"
                  : "border-stone-200 bg-stone-50/70 opacity-75"
              }`}
            >
              <div className="flex gap-3.5">
                {item.imageDataUrl ? (
                  <img
                    src={item.imageDataUrl}
                    alt={item.name}
                    className="h-20 w-20 shrink-0 rounded-xl border border-stone-200 object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-100 text-xs font-bold text-stone-400">
                    No Photo
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${
                        item.dietType === "NON_VEG"
                          ? "bg-red-600"
                          : item.dietType === "EGG"
                          ? "bg-amber-500"
                          : "bg-emerald-600"
                      }`}
                    />
                    <span className="truncate text-sm font-extrabold text-stone-900">
                      {item.name}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-emerald-800">
                    {item.category?.name}
                    {item.isBestseller && (
                      <span className="ml-2 inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                        <Sparkles className="h-2.5 w-2.5" /> Bestseller
                      </span>
                    )}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-stone-500">
                    <span className="inline-flex items-center gap-0.5">
                      <Clock className="h-3 w-3" /> {item.prepMinutes || 15}m
                    </span>
                    {item.spiceLevel && item.spiceLevel !== "NONE" && (
                      <span className="inline-flex items-center gap-0.5 text-amber-700">
                        <Flame className="h-3 w-3" /> {item.spiceLevel}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-extrabold text-stone-900">
                    {formatINR(item.price)}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                <button
                  onClick={() => toggleAvailable(item)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                    item.isAvailable
                      ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                      : "bg-red-100 text-red-700 hover:bg-red-200"
                  }`}
                >
                  {item.isAvailable ? "In Stock" : "Out of Stock"}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => duplicateItem(item)}
                    className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100"
                    title="Duplicate dish (e.g. Half plate)"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => openEditItemModal(item)}
                    className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100"
                    title="Edit dish"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => deleteItem(item)}
                    className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                    title="Delete dish"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Item Modal with INLINE CATEGORY CREATOR + REAL PHOTO GALLERY */}
      {showItemForm && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-stone-900">
              {editingItemId ? "Edit Dish" : "Add New Dish"}
            </h3>

            {error && (
              <div className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSaveItem} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">
                  Dish Name *
                </label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. Kathiyawadi Sev Tamatar"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
                />
              </div>

              {/* Category with Inline "+ New Category" */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5">
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold text-emerald-950">
                    Category *
                  </label>
                  <button
                    type="button"
                    onClick={() => setUseInlineNewCategory((v) => !v)}
                    className="text-xs font-bold text-emerald-800 hover:underline"
                  >
                    {useInlineNewCategory
                      ? "Choose Existing Category"
                      : "+ Create New Category"}
                  </button>
                </div>

                {useInlineNewCategory ? (
                  <input
                    type="text"
                    required
                    value={inlineCategoryName}
                    onChange={(e) => setInlineCategoryName(e.target.value)}
                    placeholder="Type new category name (e.g. Gujarati Thali)"
                    className="w-full rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
                  />
                ) : (
                  <select
                    value={itemCategoryId}
                    onChange={(e) => setItemCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.5"
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    placeholder="250"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600">
                    Diet Type
                  </label>
                  <select
                    value={itemDiet}
                    onChange={(e) =>
                      setItemDiet(e.target.value as "VEG" | "NON_VEG" | "EGG")
                    }
                    className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-sm outline-none focus:border-emerald-700"
                  >
                    <option value="VEG">Pure Veg</option>
                    <option value="NON_VEG">Non-Veg</option>
                    <option value="EGG">Egg</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600">
                    Spice Level
                  </label>
                  <select
                    value={itemSpice}
                    onChange={(e) =>
                      setItemSpice(
                        e.target.value as "NONE" | "MILD" | "MEDIUM" | "SPICY"
                      )
                    }
                    className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-sm outline-none focus:border-emerald-700"
                  >
                    <option value="NONE">No Spice</option>
                    <option value="MILD">Mild</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="SPICY">Spicy</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600">
                    Prep (mins)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={itemPrepMinutes}
                    onChange={(e) =>
                      setItemPrepMinutes(Number(e.target.value))
                    }
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={itemDesc}
                  onChange={(e) => setItemDesc(e.target.value)}
                  placeholder="Short description for customers..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
                />
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-stone-700">
                <input
                  type="checkbox"
                  checked={itemBestseller}
                  onChange={(e) => setItemBestseller(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-700"
                />
                Mark as Chef&apos;s Bestseller (also appears in Cart Upsells)
              </label>

              {/* Dish Photo Upload OR Curated Gallery */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-stone-600">
                  Dish Photo (Upload Own OR Pick From Real Food Gallery)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100">
                    <ImagePlus className="h-4 w-4 text-emerald-700" />
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {itemImage && (
                    <div className="flex items-center gap-2">
                      <img
                        src={itemImage}
                        alt="Preview"
                        className="h-12 w-12 rounded-lg border object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setItemImage(null)}
                        className="text-xs font-semibold text-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                  {FOOD_PHOTO_GALLERY.map((g) => (
                    <button
                      key={g.src}
                      type="button"
                      onClick={() => setItemImage(g.src)}
                      className={`shrink-0 rounded-xl border p-1 text-center transition ${
                        itemImage === g.src
                          ? "border-emerald-700 ring-2 ring-emerald-600/30"
                          : "border-stone-200 hover:border-stone-400"
                      }`}
                    >
                      <img
                        src={g.src}
                        alt={g.label}
                        className="h-12 w-14 rounded-lg object-cover"
                      />
                      <p className="mt-0.5 text-[10px] font-semibold text-stone-600">
                        {g.label}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowItemForm(false)}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-800 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Dish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
