import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCustomerOrderToken } from "@/lib/customer-order-access";

const REWARD_POOL = [
  { title: "₹50 OFF Next Visit", discountValue: 50 },
  { title: "Free Masala Chaas", discountValue: 60 },
  { title: "10% OFF Next Order", discountValue: 100 },
  { title: "Free Gulab Jamun (2 pcs)", discountValue: 80 },
  { title: "₹100 Royal Feast Voucher", discountValue: 100 },
  { title: "Free Chef's Starter", discountValue: 150 },
];

function makeCouponCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "ROYAL-";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderId = String(searchParams.get("orderId") || "");
  const token = request.headers.get("x-order-token") || "";
  if (!orderId || !token) {
    return NextResponse.json({ reward: null }, { status: 401 });
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, customerTokenHash: true },
  });
  if (!order || !verifyCustomerOrderToken(token, order.customerTokenHash)) {
    return NextResponse.json({ reward: null }, { status: 401 });
  }

  const reward = await prisma.loyaltyReward.findUnique({
    where: { orderId },
  });
  return NextResponse.json({ reward });
}

export async function POST(request: Request) {
  const body = await request.json();
  const orderId = String(body?.orderId || "");
  const customerPhone = String(body?.customerPhone || "")
    .replace(/[^0-9+]/g, "")
    .slice(0, 15);
  const customerName = String(body?.customerName || "").trim().slice(0, 80);
  const token = request.headers.get("x-order-token") || "";

  if (!orderId || !token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (customerPhone.replace(/\D/g, "").length < 10) {
    return NextResponse.json(
      { error: "Please enter a valid 10-digit WhatsApp / Mobile number." },
      { status: 400 }
    );
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      restaurantId: true,
      paymentStatus: true,
      customerTokenHash: true,
      customerName: true,
    },
  });

  if (!order || !verifyCustomerOrderToken(token, order.customerTokenHash)) {
    return NextResponse.json({ error: "Unauthorized order" }, { status: 401 });
  }
  if (order.paymentStatus !== "PAID") {
    return NextResponse.json(
      { error: "Complete bill payment first to unlock your Spin & Win!" },
      { status: 409 }
    );
  }

  const existing = await prisma.loyaltyReward.findUnique({
    where: { orderId },
  });
  if (existing) {
    return NextResponse.json({ reward: existing });
  }

  const picked = REWARD_POOL[Math.floor(Math.random() * REWARD_POOL.length)];
  let couponCode = makeCouponCode();
  for (let i = 0; i < 5; i++) {
    const taken = await prisma.loyaltyReward.findUnique({
      where: { couponCode },
    });
    if (!taken) break;
    couponCode = makeCouponCode();
  }

  const reward = await prisma.loyaltyReward.create({
    data: {
      restaurantId: order.restaurantId,
      orderId: order.id,
      customerPhone,
      customerName: customerName || order.customerName || "Valued Guest",
      rewardTitle: picked.title,
      couponCode,
      discountValue: picked.discountValue,
    },
  });

  return NextResponse.json({ reward }, { status: 201 });
}
