import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { prisma } from "@/lib/prisma";
import { requireRestaurantSession } from "@/lib/auth";
import { generateOrderNumber } from "@/lib/format";

export async function POST(request: Request) {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const tableId = String(body.tableId || "");
  const customerName = String(body.customerName || "").trim().slice(0, 80);
  const notes = String(body.notes || "").trim().slice(0, 500);
  const discountRaw = Math.max(0, Number(body.discountAmount) || 0);
  const discountNote = String(body.discountNote || "").trim().slice(0, 80);
  const paymentMode = String(body.paymentStatus || "UNPAID");
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (!tableId || rawItems.length === 0) {
    return NextResponse.json(
      { error: "Select a table and at least one dish." },
      { status: 400 }
    );
  }

  const [restaurant, table] = await Promise.all([
    prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: { gstPercent: true },
    }),
    prisma.restaurantTable.findFirst({
      where: { id: tableId, restaurantId },
      select: { id: true, name: true, code: true },
    }),
  ]);

  if (!restaurant || !table) {
    return NextResponse.json({ error: "Table not found." }, { status: 404 });
  }

  const qtyById = new Map<string, number>();
  for (const entry of rawItems) {
    const id = String((entry as { menuItemId?: string })?.menuItemId || "");
    const qty = Math.min(
      50,
      Math.max(1, Math.floor(Number((entry as { quantity?: number })?.quantity) || 0))
    );
    if (id && qty > 0) qtyById.set(id, (qtyById.get(id) || 0) + qty);
  }

  const dbItems = await prisma.menuItem.findMany({
    where: {
      restaurantId,
      id: { in: Array.from(qtyById.keys()) },
    },
  });

  if (dbItems.length === 0) {
    return NextResponse.json({ error: "No valid menu items selected." }, { status: 400 });
  }

  let subtotal = 0;
  const orderItemsData = dbItems.map((item) => {
    const quantity = qtyById.get(item.id) || 1;
    subtotal += item.price * quantity;
    return {
      menuItemId: item.id,
      name: item.name,
      price: item.price,
      quantity,
      dietType: item.dietType,
    };
  });

  const gstAmount =
    Math.round(subtotal * (restaurant.gstPercent / 100) * 100) / 100;
  const gross = subtotal + gstAmount;
  const discountAmount = Math.min(gross, Math.round(discountRaw * 100) / 100);
  const totalAmount = Math.max(0, Math.round((gross - discountAmount) * 100) / 100);

  const isPaidCash = paymentMode === "PAID_CASH";
  const isPaidUpi = paymentMode === "PAID_UPI";

  const order = await prisma.order.create({
    data: {
      restaurantId,
      tableId: table.id,
      orderNumber: generateOrderNumber(),
      customerName: customerName || "Walk-in Guest",
      notes,
      status: "PENDING",
      paymentMethod: isPaidCash ? "CASH" : isPaidUpi ? "UPI" : "NONE",
      paymentStatus: isPaidCash || isPaidUpi ? "PAID" : "UNPAID",
      discountAmount,
      discountNote,
      subtotal,
      gstAmount,
      totalAmount,
      items: { create: orderItemsData },
    },
    include: {
      table: { select: { id: true, name: true, code: true } },
      items: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      restaurantId,
      actorUserId: auth.session.userId,
      action: "MANUAL_ORDER_CREATED",
      entityType: "Order",
      entityId: order.id,
      metadata: JSON.stringify({ tableCode: table.code, totalAmount }),
    },
  });

  metric("orders.created", 1, { outcome: "manual_counter" });
  return NextResponse.json({ order }, { status: 201 });
}
