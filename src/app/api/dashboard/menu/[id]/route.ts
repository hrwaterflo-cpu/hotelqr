import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantSession } from "@/lib/auth";
import { isValidImageInput } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;
  const { id } = await context.params;
  const body = await request.json();

  if (body.kind === "category") {
    const existingCat = await prisma.category.findFirst({
      where: { id, restaurantId },
    });
    if (!existingCat) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }
    await prisma.category.updateMany({
      where: { id, restaurantId },
      data: {
        name:
          typeof body.name === "string" && body.name.trim()
            ? body.name.trim().slice(0, 100)
            : existingCat.name,
        isActive:
          typeof body.isActive === "boolean"
            ? body.isActive
            : existingCat.isActive,
      },
    });
    const category = await prisma.category.findFirst({
      where: { id, restaurantId },
    });
    return NextResponse.json({ category });
  }

  const existing = await prisma.menuItem.findFirst({
    where: { id, restaurantId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  const data: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim()) {
    data.name = body.name.trim().slice(0, 120);
  }
  if (typeof body.description === "string") {
    data.description = body.description.trim().slice(0, 300);
  }
  if (typeof body.price === "number" && body.price >= 0) data.price = body.price;
  if (typeof body.isAvailable === "boolean") data.isAvailable = body.isAvailable;
  if (typeof body.isBestseller === "boolean")
    data.isBestseller = body.isBestseller;
  if (["VEG", "NON_VEG", "EGG"].includes(body.dietType)) {
    data.dietType = body.dietType;
  }
  if (["NONE", "MILD", "MEDIUM", "SPICY"].includes(body.spiceLevel)) {
    data.spiceLevel = body.spiceLevel;
  }
  if (typeof body.prepMinutes === "number") {
    data.prepMinutes = Math.min(90, Math.max(1, Math.round(body.prepMinutes)));
  }

  if (typeof body.imageDataUrl === "string" && body.imageDataUrl.trim()) {
    if (!isValidImageInput(body.imageDataUrl)) {
      return NextResponse.json(
        { error: "Image must be PNG, JPEG or WebP and under 1.5 MB." },
        { status: 400 }
      );
    }
    data.imageDataUrl = body.imageDataUrl;
  } else if (body.imageDataUrl === null || body.imageDataUrl === "") {
    data.imageDataUrl = null;
  }

  const newCategoryName = String(body.newCategoryName || "").trim().slice(0, 100);
  if (newCategoryName) {
    const existingCats = await prisma.category.findMany({
      where: { restaurantId },
      select: { id: true, name: true },
    });
    const match = existingCats.find(
      (c) => c.name.toLowerCase() === newCategoryName.toLowerCase()
    );
    if (match) {
      data.categoryId = match.id;
    } else {
      const createdCat = await prisma.category.create({
        data: { restaurantId, name: newCategoryName },
      });
      data.categoryId = createdCat.id;
    }
  } else if (typeof body.categoryId === "string" && body.categoryId) {
    const cat = await prisma.category.findFirst({
      where: { id: body.categoryId, restaurantId },
    });
    if (cat) data.categoryId = cat.id;
  }

  await prisma.menuItem.updateMany({ where: { id, restaurantId }, data });
  const item = await prisma.menuItem.findFirst({
    where: { id, restaurantId },
    include: { category: { select: { id: true, name: true } } },
  });

  return NextResponse.json({ item });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind");

  if (kind === "category") {
    await prisma.category.deleteMany({ where: { id, restaurantId } });
    return NextResponse.json({ ok: true });
  }

  await prisma.menuItem.deleteMany({ where: { id, restaurantId } });
  return NextResponse.json({ ok: true });
}
