import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantSession } from "@/lib/auth";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;
  const { id } = await context.params;

  const existing = await prisma.loyaltyReward.findFirst({
    where: { id, restaurantId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Coupon not found" }, { status: 404 });
  }

  const updated = await prisma.loyaltyReward.update({
    where: { id },
    data: { isRedeemed: true, redeemedAt: new Date() },
  });

  return NextResponse.json({ reward: updated });
}
