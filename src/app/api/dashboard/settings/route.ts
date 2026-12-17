import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantSession } from "@/lib/auth";

export async function GET() {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
  });

  return NextResponse.json({ restaurant });
}

export async function PATCH(request: Request) {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;
  const body = await request.json();

  const data: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
  if (typeof body.tagline === "string") data.tagline = body.tagline.trim();
  if (typeof body.address === "string") data.address = body.address.trim();
  if (typeof body.phone === "string") data.phone = body.phone.trim();
  if (typeof body.ownerName === "string") data.ownerName = body.ownerName.trim();
  if (typeof body.accentColor === "string" && /^#[0-9a-fA-F]{6}$/.test(body.accentColor)) {
    data.accentColor = body.accentColor;
  }
  if (typeof body.gstPercent === "number" && body.gstPercent >= 0 && body.gstPercent <= 28) {
    data.gstPercent = body.gstPercent;
  }
  if (typeof body.upiId === "string") data.upiId = body.upiId.trim();
  if (typeof body.upiPayeeName === "string") data.upiPayeeName = body.upiPayeeName.trim();
  if (["BOTH", "UPI_ID", "CUSTOM_QR", "CASH_ONLY"].includes(body.paymentMode)) {
    data.paymentMode = body.paymentMode;
  }
  if (typeof body.cashEnabled === "boolean") data.cashEnabled = body.cashEnabled;
  if (typeof body.logoDataUrl === "string" || body.logoDataUrl === null) {
    data.logoDataUrl = body.logoDataUrl || null;
  }
  if (typeof body.customQrDataUrl === "string" || body.customQrDataUrl === null) {
    data.customQrDataUrl = body.customQrDataUrl || null;
  }

  const restaurant = await prisma.restaurant.update({
    where: { id: restaurantId },
    data,
  });

  return NextResponse.json({ restaurant });
}
