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
  if (typeof body.name === "string" && body.name.trim()) {
    data.name = body.name.trim().slice(0, 120);
  }
  if (typeof body.tagline === "string") {
    data.tagline = body.tagline.trim().slice(0, 180);
  }
  if (typeof body.address === "string") {
    data.address = body.address.trim().slice(0, 240);
  }
  if (typeof body.phone === "string") {
    data.phone = body.phone.trim().slice(0, 40);
  }
  if (typeof body.ownerName === "string") {
    data.ownerName = body.ownerName.trim().slice(0, 100);
  }
  if (
    typeof body.accentColor === "string" &&
    /^#[0-9a-fA-F]{6}$/.test(body.accentColor)
  ) {
    data.accentColor = body.accentColor;
  }
  if (
    typeof body.gstPercent === "number" &&
    body.gstPercent >= 0 &&
    body.gstPercent <= 28
  ) {
    data.gstPercent = body.gstPercent;
  }
  if (typeof body.upiId === "string") {
    data.upiId = body.upiId.trim().slice(0, 100);
  }
  if (typeof body.upiPayeeName === "string") {
    data.upiPayeeName = body.upiPayeeName.trim().slice(0, 100);
  }
  if (["BOTH", "UPI_ID", "CUSTOM_QR", "CASH_ONLY"].includes(body.paymentMode)) {
    data.paymentMode = body.paymentMode;
  }
  if (typeof body.cashEnabled === "boolean") {
    data.cashEnabled = body.cashEnabled;
  }
  if (typeof body.isAcceptingOrders === "boolean") {
    data.isAcceptingOrders = body.isAcceptingOrders;
  }
  if (typeof body.kitchenPin === "string") {
    const pin = body.kitchenPin.trim();
    if (pin && !/^[0-9]{4,8}$/.test(pin)) {
      return NextResponse.json({ error: "Kitchen PIN must be 4 to 8 digits." }, { status: 400 });
    }
    data.kitchenPin = pin;
  }
  if (typeof body.tablePinEnabled === "boolean") {
    data.tablePinEnabled = body.tablePinEnabled;
  }
  if (typeof body.tablePin === "string") {
    const tpin = body.tablePin.trim();
    if (tpin && !/^[0-9]{4,6}$/.test(tpin)) {
      return NextResponse.json({ error: "Table PIN must be 4 to 6 digits." }, { status: 400 });
    }
    data.tablePin = tpin;
  }
  if (typeof body.flashDealActive === "boolean") {
    data.flashDealActive = body.flashDealActive;
  }
  if (typeof body.flashDealText === "string") {
    data.flashDealText = body.flashDealText.trim().slice(0, 160);
  }
  if (typeof body.googleReviewUrl === "string") {
    const url = body.googleReviewUrl.trim().slice(0, 300);
    if (!url || /^https?:\/\//i.test(url)) {
      data.googleReviewUrl = url;
    }
  }

  for (const key of ["logoDataUrl", "customQrDataUrl"] as const) {
    const value = body[key];
    if (typeof value === "string" && value.trim()) {
      if (!isValidImageInput(value)) {
        return NextResponse.json(
          {
            error: `${key} must be a PNG, JPEG or WebP image under 1.5 MB.`,
          },
          { status: 400 }
        );
      }
      data[key] = value;
    } else if (value === null || value === "") {
      data[key] = null;
    }
  }

  const restaurant = await prisma.restaurant.update({
    where: { id: restaurantId },
    data,
  });

  return NextResponse.json({ restaurant });
}
