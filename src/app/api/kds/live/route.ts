import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireKdsSession } from "@/lib/auth";

export async function GET() {
  const kds = await requireKdsSession();
  if (!kds) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [restaurant, orders, alerts] = await Promise.all([
    prisma.restaurant.findUnique({
      where: { id: kds.restaurantId },
      select: { name: true, slug: true, accentColor: true },
    }),
    prisma.order.findMany({
      where: {
        restaurantId: kds.restaurantId,
        status: { in: ["PENDING", "PREPARING", "READY"] },
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        notes: true,
        status: true,
        createdAt: true,
        table: { select: { name: true, code: true } },
        items: {
          select: { id: true, name: true, quantity: true, dietType: true },
        },
      },
    }),
    prisma.tableAlert.findMany({
      where: {
        restaurantId: kds.restaurantId,
        status: "OPEN",
        type: { in: ["CALL_WAITER", "ASK_BILL", "CASH_PAYMENT"] },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        message: true,
        createdAt: true,
      },
    }),
  ]);

  return NextResponse.json({ restaurant, orders, alerts });
}
