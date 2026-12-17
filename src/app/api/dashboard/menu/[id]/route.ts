import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantSession } from "@/lib/auth";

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
    const category = await prisma.category.update({
      where: { id },
      data: {
        name: typeof body.name === "string" && body.name.trim() ? body.name.trim() : existingCat.name,
        isActive: typeof body.isActive === "boolean" ? body.isActive : existingCat.isActive,
      },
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
  if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
  if (typeof body.description === "string") data.description = body.description.trim();
  if (typeof body.price === "number" && body.price >= 0) data.price = body.price;
  if (typeof body.isAvailable === "boolean") data.isAvailable = body.isAvailable;
  if (typeof body.isBestseller === "boolean") data.isBestseller = body.isBestseller;
  if (["VEG", "NON_VEG", "EGG"].includes(body.dietType)) data.dietType = body.dietType;
  if (typeof body.imageDataUrl === "string" || body.imageDataUrl === null) {
    data.imageDataUrl = body.imageDataUrl || null;
  }
  if (typeof body.categoryId === "string" && body.categoryId) {
    const cat = await prisma.category.findFirst({
      where: { id: body.categoryId, restaurantId },
    });
    if (cat) data.categoryId = cat.id;
  }

  const item = await prisma.menuItem.update({
    where: { id },
    data,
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
