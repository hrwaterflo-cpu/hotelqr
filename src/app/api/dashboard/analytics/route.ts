import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantSession } from "@/lib/auth";

export async function GET() {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;

  const orders = await prisma.order.findMany({
    where: { restaurantId, status: { not: "CANCELLED" } },
    orderBy: { createdAt: "desc" },
    include: {
      table: { select: { name: true, code: true } },
      items: true,
    },
  });

  const paidOrders = orders.filter((o) => o.paymentStatus === "PAID");
  const totalRevenue = paidOrders.reduce((s, o) => s + o.totalAmount, 0);
  const upiRevenue = paidOrders
    .filter((o) => o.paymentMethod === "UPI")
    .reduce((s, o) => s + o.totalAmount, 0);
  const cashRevenue = paidOrders
    .filter((o) => o.paymentMethod === "CASH")
    .reduce((s, o) => s + o.totalAmount, 0);
  const avgOrderValue =
    paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;

  // Top Selling Dishes
  const dishMap = new Map<
    string,
    { name: string; quantity: number; revenue: number }
  >();
  for (const order of orders) {
    for (const item of order.items) {
      const prev = dishMap.get(item.name) || {
        name: item.name,
        quantity: 0,
        revenue: 0,
      };
      prev.quantity += item.quantity;
      prev.revenue += item.price * item.quantity;
      dishMap.set(item.name, prev);
    }
  }
  const topDishes = Array.from(dishMap.values())
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 8);

  // Table Performance
  const tableMap = new Map<
    string,
    { tableName: string; ordersCount: number; revenue: number }
  >();
  for (const order of orders) {
    const tName = order.table?.name || "Table";
    const prev = tableMap.get(tName) || {
      tableName: tName,
      ordersCount: 0,
      revenue: 0,
    };
    prev.ordersCount += 1;
    if (order.paymentStatus === "PAID") prev.revenue += order.totalAmount;
    tableMap.set(tName, prev);
  }
  const topTables = Array.from(tableMap.values())
    .sort((a, b) => b.ordersCount - a.ordersCount)
    .slice(0, 8);

  // Rating breakdown
  const rated = orders.filter((o) => o.rating !== null);
  const ratingCounts = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: rated.filter((o) => o.rating === stars).length,
  }));

  return NextResponse.json({
    summary: {
      totalOrders: orders.length,
      paidOrdersCount: paidOrders.length,
      totalRevenue,
      upiRevenue,
      cashRevenue,
      avgOrderValue,
      ratingsCount: rated.length,
      avgRating:
        rated.length > 0
          ? Math.round(
              (rated.reduce((s, o) => s + (o.rating || 0), 0) / rated.length) *
                10
            ) / 10
          : null,
    },
    topDishes,
    topTables,
    ratingCounts,
    recentOrdersForCsv: orders.slice(0, 100).map((o) => ({
      orderNumber: o.orderNumber,
      table: o.table?.name || "",
      status: o.status,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      totalAmount: o.totalAmount,
      rating: o.rating ?? "",
      createdAt: o.createdAt,
    })),
  });
}
