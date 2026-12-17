import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string; tableCode: string }> }
) {
  await ensureSeeded();
  const { slug, tableCode } = await context.params;

  const restaurant = await prisma.restaurant.findUnique({
    where: { slug: slug.toLowerCase() },
    select: {
      id: true,
      name: true,
      slug: true,
      tagline: true,
      address: true,
      phone: true,
      logoDataUrl: true,
      accentColor: true,
      gstPercent: true,
      upiId: true,
      upiPayeeName: true,
      customQrDataUrl: true,
      paymentMode: true,
      cashEnabled: true,
      isAcceptingOrders: true,
      tablePinEnabled: true,
      flashDealActive: true,
      flashDealText: true,
      googleReviewUrl: true,
      isActive: true,
    },
  });

  if (!restaurant) {
    return NextResponse.json(
      { error: "Restaurant not found." },
      { status: 404 }
    );
  }

  if (!restaurant.isActive) {
    return NextResponse.json(
      { error: "This restaurant menu is currently paused." },
      { status: 403 }
    );
  }

  const normalizedCode = tableCode.trim().toUpperCase();
  const table = await prisma.restaurantTable.findFirst({
    where: {
      restaurantId: restaurant.id,
      code: normalizedCode,
    },
    select: { id: true, name: true, code: true, seats: true, isActive: true },
  });

  if (!table || !table.isActive) {
    return NextResponse.json(
      { error: "Invalid or inactive table QR code." },
      { status: 404 }
    );
  }

  const [categories, items] = await Promise.all([
    prisma.category.findMany({
      where: { restaurantId: restaurant.id, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, name: true },
    }),
    prisma.menuItem.findMany({
      where: { restaurantId: restaurant.id },
      orderBy: [
        { isBestseller: "desc" },
        { sortOrder: "asc" },
        { createdAt: "asc" },
      ],
      select: {
        id: true,
        categoryId: true,
        name: true,
        description: true,
        price: true,
        dietType: true,
        imageDataUrl: true,
        isAvailable: true,
        isBestseller: true,
        spiceLevel: true,
        prepMinutes: true,
      },
    }),
  ]);

  return NextResponse.json({
    restaurant,
    table,
    categories,
    items,
  });
}
