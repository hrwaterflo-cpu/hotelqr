import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantSession } from "@/lib/auth";

export async function GET() {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [restaurant, orders, alerts, todayOrders] = await Promise.all([
    prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: {
        id: true,
        name: true,
        slug: true,
        tagline: true,
        logoDataUrl: true,
        accentColor: true,
        gstPercent: true,
        upiId: true,
        customQrDataUrl: true,
        paymentMode: true,
        cashEnabled: true,
        planName: true,
      },
    }),
    prisma.order.findMany({
      where: { restaurantId },
      orderBy: { createdAt: "desc" },
      take: 60,
      include: {
        table: { select: { id: true, name: true, code: true } },
        items: true,
      },
    }),
    prisma.tableAlert.findMany({
      where: { restaurantId, status: "OPEN" },
      orderBy: { createdAt: "desc" },
      include: {
        table: { select: { id: true, name: true, code: true } },
      },
    }),
    prisma.order.findMany({
      where: {
        restaurantId,
        createdAt: { gte: startOfDay },
        status: { not: "CANCELLED" },
      },
      select: {
        totalAmount: true,
        paymentStatus: true,
        paymentMethod: true,
      },
    }),
  ]);

  const todayRevenue = todayOrders
    .filter((o) => o.paymentStatus === "PAID")
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const upiRevenue = todayOrders
    .filter((o) => o.paymentStatus === "PAID" && o.paymentMethod === "UPI")
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const cashRevenue = todayOrders
    .filter((o) => o.paymentStatus === "PAID" && o.paymentMethod === "CASH")
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingOrdersCount = orders.filter(
    (o) => o.status === "PENDING" || o.status === "PREPARING"
  ).length;

  return NextResponse.json({
    restaurant,
    orders,
    alerts,
    stats: {
      todayOrdersCount: todayOrders.length,
      todayRevenue,
      upiRevenue,
      cashRevenue,
      pendingOrdersCount,
      openAlertsCount: alerts.length,
    },
  });
}
