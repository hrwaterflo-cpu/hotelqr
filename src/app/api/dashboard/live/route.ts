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

  const [restaurant, orders, alerts, tables, todayOrders, ratedOrders] =
    await Promise.all([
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
          isAcceptingOrders: true,
          kitchenPin: true,
          tablePinEnabled: true,
          tablePin: true,
          flashDealActive: true,
          flashDealText: true,
          googleReviewUrl: true,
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
      prisma.restaurantTable.findMany({
        where: { restaurantId, isActive: true },
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, code: true, seats: true },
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
      prisma.order.findMany({
        where: {
          restaurantId,
          rating: { not: null },
        },
        orderBy: { updatedAt: "desc" },
        take: 20,
        select: {
          id: true,
          orderNumber: true,
          rating: true,
          feedbackTags: true,
          feedbackNote: true,
          table: { select: { name: true } },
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

  const avgRating =
    ratedOrders.length > 0
      ? Math.round(
          (ratedOrders.reduce((s, r) => s + (r.rating || 0), 0) /
            ratedOrders.length) *
            10
        ) / 10
      : null;

  // Build live table floor map status
  const floorTables = tables.map((t) => {
    const activeOrders = orders.filter(
      (o) =>
        o.tableId === t.id &&
        o.status !== "CANCELLED" &&
        (o.status !== "SERVED" || o.paymentStatus !== "PAID")
    );
    const openAlerts = alerts.filter((a) => a.tableId === t.id);
    let floorState: "FREE" | "OCCUPIED" | "PAYMENT_DUE" | "ALERT" = "FREE";
    if (openAlerts.some((a) => a.type === "CALL_WAITER" || a.type === "LOW_RATING")) {
      floorState = "ALERT";
    } else if (
      activeOrders.some(
        (o) =>
          o.paymentStatus === "CASH_REQUESTED" ||
          o.paymentStatus === "UPI_CLAIMED"
      )
    ) {
      floorState = "PAYMENT_DUE";
    } else if (activeOrders.length > 0) {
      floorState = "OCCUPIED";
    }
    const activeTotal = activeOrders.reduce((s, o) => s + o.totalAmount, 0);
    return {
      ...t,
      floorState,
      activeOrderCount: activeOrders.length,
      activeTotal,
    };
  });

  return NextResponse.json({
    restaurant,
    orders,
    alerts,
    floorTables,
    recentFeedback: ratedOrders.slice(0, 6),
    stats: {
      todayOrdersCount: todayOrders.length,
      todayRevenue,
      upiRevenue,
      cashRevenue,
      pendingOrdersCount,
      openAlertsCount: alerts.length,
      avgRating,
      ratingsCount: ratedOrders.length,
    },
  });
}
