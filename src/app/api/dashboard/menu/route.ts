import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantSession } from "@/lib/auth";
import { isValidImageInput } from "@/lib/validation";

export async function GET() {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;

  const [categories, items] = await Promise.all([
    prisma.category.findMany({
      where: { restaurantId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    prisma.menuItem.findMany({
      where: { restaurantId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { category: { select: { id: true, name: true } } },
    }),
  ]);

  return NextResponse.json({ categories, items });
}

export async function POST(request: Request) {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;
  const body = await request.json();

  if (body.kind === "category") {
    const name = String(body.name || "").trim().slice(0, 100);
    if (!name) {
      return NextResponse.json(
        { error: "Category name is required." },
        { status: 400 }
      );
    }
    const category = await prisma.category.create({
      data: { restaurantId, name, sortOrder: Number(body.sortOrder) || 0 },
    });
    return NextResponse.json({ category }, { status: 201 });
  }

  const name = String(body.name || "").trim().slice(0, 120);
  const description = String(body.description || "").trim().slice(0, 300);
  const price = Number(body.price);
  let categoryId = String(body.categoryId || "");
  const newCategoryName = String(body.newCategoryName || "").trim().slice(0, 100);
  const dietType = ["VEG", "NON_VEG", "EGG"].includes(body.dietType)
    ? body.dietType
    : "VEG";
  const spiceLevel = ["NONE", "MILD", "MEDIUM", "SPICY"].includes(
    body.spiceLevel
  )
    ? body.spiceLevel
    : "MEDIUM";
  const prepMinutes = Math.min(90, Math.max(1, Number(body.prepMinutes) || 15));
  const isBestseller = Boolean(body.isBestseller);
  const imageDataUrl =
    typeof body.imageDataUrl === "string" && body.imageDataUrl.trim()
      ? body.imageDataUrl.trim()
      : null;

  if (imageDataUrl && !isValidImageInput(imageDataUrl)) {
    return NextResponse.json(
      { error: "Image must be PNG, JPEG or WebP and under 1.5 MB." },
      { status: 400 }
    );
  }

  if (newCategoryName) {
    const existingCats = await prisma.category.findMany({
      where: { restaurantId },
      select: { id: true, name: true },
    });
    const match = existingCats.find(
      (c) => c.name.toLowerCase() === newCategoryName.toLowerCase()
    );
    if (match) {
      categoryId = match.id;
    } else {
      const createdCat = await prisma.category.create({
        data: { restaurantId, name: newCategoryName },
      });
      categoryId = createdCat.id;
    }
  }

  if (!name || !categoryId || Number.isNaN(price) || price < 0) {
    return NextResponse.json(
      { error: "Dish name, category, and valid price are required." },
      { status: 400 }
    );
  }

  const category = await prisma.category.findFirst({
    where: { id: categoryId, restaurantId },
  });
  if (!category) {
    return NextResponse.json({ error: "Category not found." }, { status: 404 });
  }

  const item = await prisma.menuItem.create({
    data: {
      restaurantId,
      categoryId,
      name,
      description,
      price,
      dietType,
      spiceLevel,
      prepMinutes,
      isBestseller,
      imageDataUrl,
      isAvailable: true,
    },
    include: { category: { select: { id: true, name: true } } },
  });

  return NextResponse.json({ item }, { status: 201 });
}
