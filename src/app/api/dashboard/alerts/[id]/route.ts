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

  const res = await prisma.tableAlert.updateMany({
    where: { id, restaurantId },
    data: { status: "RESOLVED", resolvedAt: new Date() },
  });
  if (res.count === 0) {
    return NextResponse.json({ error: "Alert not found" }, { status: 404 });
  }

  const alert = await prisma.tableAlert.findFirst({ where: { id, restaurantId } });
  return NextResponse.json({ alert });
}
