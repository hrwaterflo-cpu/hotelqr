import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantSession } from "@/lib/auth";

export async function GET() {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;

  const rewards = await prisma.loyaltyReward.findMany({
    where: { restaurantId },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const uniquePhones = new Set(rewards.map((r) => r.customerPhone)).size;
  const activeCoupons = rewards.filter((r) => !r.isRedeemed).length;
  const redeemedCoupons = rewards.filter((r) => r.isRedeemed).length;

  return NextResponse.json({
    rewards,
    stats: {
      totalLeads: uniquePhones,
      totalSpins: rewards.length,
      activeCoupons,
      redeemedCoupons,
    },
  });
}

export async function POST(request: Request) {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;
  const body = await request.json();
  const code = String(body?.couponCode || "").trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: "Enter a coupon code." }, { status: 400 });
  }

  const reward = await prisma.loyaltyReward.findFirst({
    where: { restaurantId, couponCode: code },
  });
  if (!reward) {
    return NextResponse.json(
      { error: `Coupon "${code}" not found for your restaurant.` },
      { status: 404 }
    );
  }
  if (reward.isRedeemed) {
    return NextResponse.json(
      { error: `Coupon "${code}" was already redeemed.` },
      { status: 409 }
    );
  }

  const updated = await prisma.loyaltyReward.update({
    where: { id: reward.id },
    data: { isRedeemed: true, redeemedAt: new Date() },
  });

  return NextResponse.json({ reward: updated });
}
